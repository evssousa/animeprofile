// Stripe Checkout, sem SDK: só fetch. Serve para cartão emitido fora do Brasil. A cobrança é em real, com o mesmo preço do Mercado
// Pago; a Stripe oferece o valor na moeda da pessoa. Aqui fica a conversa com a Stripe; a regra do pedido está em stripe-pedido.server.ts.
import { createHmac, timingSafeEqual } from "node:crypto";
import { absoluteUrl } from "~/lib/site";
import { isAdmin } from "~/server/admin/auth.server";
import { ROTA_PEDIDO, SITE_NOME } from "./config";
import { formatarReais } from "./precos";

const API = "https://api.stripe.com/v1";
const VERSAO = "2026-09-30.endive";
const env = (k: string) => process.env[k]?.trim() || "";
const chave = () => env("STRIPE_SECRET_KEY");

export const stripeConfigurada = () => Boolean(chave());
export const stripeAvisoConfigurado = () => Boolean(env("STRIPE_WEBHOOK_SECRET"));
export const stripeDeTeste = () => /^[sr]k_test_/.test(chave());
/** À venda para todo mundo: só com a chave de verdade. */
export const stripeAberta = () => stripeConfigurada() && !stripeDeTeste();
/** Com a chave de teste, só o admin vê e usa: pagamento de mentira também publica a matéria. */
export const stripePara = async (request: Request) => stripeAberta() || (stripeDeTeste() && (await isAdmin(request)));

// ---------------------------------------------------------------- API

type Resposta<T> = { ok: true; data: T } | { ok: false; status: number; erro: string };
type Campo = string | number | Campo[] | { [k: string]: Campo };

/** Objeto → formulário com colchetes, como a Stripe recebe: {a:{b:1},c:[2]} → a[b]=1&c[0]=2. */
export function formulario(o: { [k: string]: Campo }): URLSearchParams {
  const f = new URLSearchParams();
  const por = (nome: string, v: Campo) => {
    if (typeof v === "object") for (const [k, x] of Object.entries(v)) por(`${nome}[${k}]`, x);
    else f.append(nome, String(v));
  };
  for (const [k, v] of Object.entries(o)) por(k, v);
  return f;
}

async function st<T>(path: string, init: { corpo?: { [k: string]: Campo }; idem?: string } = {}): Promise<Resposta<T>> {
  try {
    const res = await fetch(`${API}${path}`, {
      method: init.corpo ? "POST" : "GET",
      body: init.corpo ? formulario(init.corpo).toString() : undefined,
      headers: {
        Authorization: `Bearer ${chave()}`,
        "Stripe-Version": VERSAO,
        ...(init.corpo ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
        ...(init.idem ? { "Idempotency-Key": init.idem } : {}),
      },
      signal: AbortSignal.timeout(20_000),
    });
    const body = (await res.json().catch(() => null)) as (T & { error?: { message?: string } }) | null;
    if (res.ok && body) return { ok: true, data: body };
    return { ok: false, status: res.status, erro: `Stripe respondeu ${res.status}${body?.error?.message ? `: ${body.error.message}` : ""}` };
  } catch (e) {
    return { ok: false, status: 0, erro: `Não foi possível falar com a Stripe (${(e as Error).message}).` };
  }
}

export interface Sessao {
  id: string;
  url?: string | null;
  status: "open" | "complete" | "expired";
  payment_status: "paid" | "unpaid" | "no_payment_required";
  amount_total: number | null;
  currency: string | null;
  client_reference_id: string | null;
  payment_intent: null | {
    id: string;
    latest_charge: null | { refunded: boolean; balance_transaction: null | { fee: number; net: number; currency: string } };
  };
}

/** Abre a página de pagamento (vale 24 h). */
export async function criarSessao(o: { ref: string; titulo: string; centavos: number; email: string; token: string }): Promise<{ id: string; url: string } | { erro: string }> {
  const volta = absoluteUrl(`${ROTA_PEDIDO}/${o.token}`);
  const r = await st<{ id: string; url?: string | null }>("/checkout/sessions", {
    idem: `${o.ref}-${Date.now()}`,
    corpo: {
      mode: "payment",
      allowed_payment_method_types: ["card"],
      line_items: [{ quantity: 1, price_data: { currency: "brl", unit_amount: o.centavos, product_data: { name: o.titulo } } }],
      client_reference_id: o.ref,
      payment_intent_data: { description: o.titulo, metadata: { ref: o.ref } },
      customer_email: o.email,
      locale: "auto",
      // A conta da Stripe é a mesma dos outros sites: sem isto, a página mostraria a marca que está no painel dela.
      branding_settings: { display_name: SITE_NOME, icon: { type: "url", url: absoluteUrl("/logo-192.png") }, button_color: "#c2352b", background_color: "#ffffff", border_style: "rounded" },
      success_url: `${volta}?stripe={CHECKOUT_SESSION_ID}`,
      cancel_url: `${volta}?stripe=cancelou`,
    },
  });
  if (!r.ok) return { erro: r.erro };
  if (!r.data.url) return { erro: "A Stripe não devolveu o endereço do pagamento." };
  return { id: r.data.id, url: r.data.url };
}

export const consultarSessao = (id: string) => st<Sessao>(`/checkout/sessions/${encodeURIComponent(id)}?expand[]=payment_intent.latest_charge.balance_transaction`);

/** Fecha a página de pagamento que ninguém pagou. Falha se ela já foi paga ou já venceu. */
export const expirarSessao = async (id: string) => (await st(`/checkout/sessions/${encodeURIComponent(id)}/expire`, { corpo: {} })).ok;

export interface Disputa {
  id: string;
  status: string; // needs_response | under_review | won | lost | warning_* ...
  payment_intent: string | null;
}
export const consultarDisputa = (id: string) => st<Disputa>(`/disputes/${encodeURIComponent(id)}`);

/** Assinatura do aviso: "t=<segundos>,v1=<hmac>[,v1=...]" sobre "<t>.<corpo como chegou>". null = sem STRIPE_WEBHOOK_SECRET. */
export function assinaturaValida(cabecalho: string | null, corpo: string, agora = Date.now()): boolean | null {
  const segredo = env("STRIPE_WEBHOOK_SECRET");
  if (!segredo) return null;
  const partes = (cabecalho ?? "").split(",").map((x) => x.trim().split("="));
  const t = partes.find(([k]) => k === "t")?.[1] ?? "";
  if (!/^\d+$/.test(t) || Math.abs(agora / 1000 - Number(t)) > 300) return false;
  const certo = createHmac("sha256", segredo).update(`${t}.${corpo}`).digest();
  return partes.some(([k, v]) => k === "v1" && /^[0-9a-f]{64}$/.test(v ?? "") && timingSafeEqual(Buffer.from(v, "hex"), certo));
}

// ---------------------------------------------------------------- valores pagos

export const PREFIXO_ST = "st:";

/** Valor pago para mostrar. `idPagamento` = mp_payment_id ou mp_order_id. */
export const textoDoPago = (idPagamento: string | null | undefined, centavos: number) =>
  `${formatarReais(centavos)}${idPagamento?.startsWith(PREFIXO_ST) ? " no cartão internacional" : ""}`;
