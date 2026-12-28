// PayPal pela API Orders v2, sem SDK: só fetch. Aqui fica a conversa com o PayPal e a configuração; a regra do pedido está em
// paypal-pedido.server.ts. O dinheiro só sai na CAPTURA, feita pelo servidor quando a pessoa volta (ou quando chega o aviso).
import { absoluteUrl } from "~/lib/site";
import { ROTA_PEDIDO, SITE_NOME } from "./config";
import { exec, json, query } from "./db";
import { formatarMoeda, PAYPAL_PADRAO, type ConfigPaypal, type Moeda } from "./paypal";
import { formatarReais } from "./precos";

const env = (k: string) => process.env[k]?.trim() || "";
const api = () => (env("PAYPAL_AMBIENTE") === "sandbox" ? "https://api-m.sandbox.paypal.com" : "https://api-m.paypal.com");
export const paypalConfigurado = () => Boolean(env("PAYPAL_CLIENT_ID") && env("PAYPAL_CLIENT_SECRET"));
export const paypalAvisoConfigurado = () => Boolean(env("PAYPAL_WEBHOOK_ID"));
export const paypalDeTeste = () => env("PAYPAL_AMBIENTE") === "sandbox";

// ---------------------------------------------------------------- API

type Resposta<T> = { ok: true; data: T } | { ok: false; status: number; erro: string; codigo: string };
let acesso: { token: string; ate: number } | null = null;

async function chamar<T>(path: string, init: RequestInit): Promise<Resposta<T>> {
  try {
    const res = await fetch(`${api()}${path}`, { ...init, signal: AbortSignal.timeout(20_000) });
    const body = (await res.json().catch(() => null)) as (T & { name?: string; message?: string; error_description?: string; details?: { issue?: string; description?: string }[] }) | null;
    if (res.ok && body) return { ok: true, data: body };
    const codigo = body?.details?.[0]?.issue ?? body?.name ?? "";
    const det = body?.details?.map((d) => d.description || d.issue).join("; ") || body?.message || body?.error_description || "";
    return { ok: false, status: res.status, codigo, erro: `PayPal respondeu ${res.status}${det ? `: ${det}` : ""}` };
  } catch (e) {
    return { ok: false, status: 0, codigo: "", erro: `Não foi possível falar com o PayPal (${(e as Error).message}).` };
  }
}

async function pp<T>(path: string, init: { method?: string; body?: string; chave?: string } = {}): Promise<Resposta<T>> {
  if (!acesso || acesso.ate < Date.now()) {
    const r = await chamar<{ access_token: string; expires_in: number }>("/v1/oauth2/token", {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${env("PAYPAL_CLIENT_ID")}:${env("PAYPAL_CLIENT_SECRET")}`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: "grant_type=client_credentials",
    });
    if (!r.ok) return r;
    acesso = { token: r.data.access_token, ate: Date.now() + (r.data.expires_in - 120) * 1000 };
  }
  const r = await chamar<T>(path, {
    method: init.method ?? "GET",
    body: init.body,
    headers: {
      Authorization: `Bearer ${acesso.token}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
      ...(init.chave ? { "PayPal-Request-Id": init.chave } : {}),
    },
  });
  if (!r.ok && r.status === 401) acesso = null;
  return r;
}

type Valor = { currency_code: string; value: string };
export interface Captura {
  id: string;
  status: "COMPLETED" | "DECLINED" | "PARTIALLY_REFUNDED" | "PENDING" | "REFUNDED" | "FAILED";
  amount?: Valor;
  seller_receivable_breakdown?: { paypal_fee?: Valor; net_amount?: Valor };
}
export interface OrdemPaypal {
  id: string;
  status: string; // CREATED | PAYER_ACTION_REQUIRED | APPROVED | COMPLETED | VOIDED ...
  links?: { rel: string; href: string }[];
  purchase_units?: { custom_id?: string; amount?: Valor; payments?: { captures?: Captura[] } }[];
}

export const centavosDe = (v?: Valor) => (v ? Math.round(Number(v.value) * 100) : null);

export async function criarOrdem(o: { ref: string; titulo: string; centavos: number; moeda: Moeda; token: string }): Promise<{ id: string; url: string } | { erro: string }> {
  if (!paypalConfigurado()) return { erro: "O PayPal não está disponível agora." };
  const valor = { currency_code: o.moeda, value: (o.centavos / 100).toFixed(2) };
  const volta = absoluteUrl(`${ROTA_PEDIDO}/${o.token}`);
  const r = await pp<OrdemPaypal>("/v2/checkout/orders", {
    method: "POST",
    chave: `${o.ref}-${Date.now()}`,
    body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [
        {
          custom_id: o.ref,
          description: o.titulo.slice(0, 127),
          amount: { ...valor, breakdown: { item_total: valor } },
          items: [{ name: o.titulo.slice(0, 127), quantity: "1", unit_amount: valor }],
        },
      ],
      payment_source: {
        paypal: {
          experience_context: {
            brand_name: SITE_NOME,
            ...(o.moeda === "BRL" ? { locale: "pt-BR" } : {}),
            user_action: "PAY_NOW",
            shipping_preference: "NO_SHIPPING",
            payment_method_preference: "IMMEDIATE_PAYMENT_REQUIRED",
            return_url: `${volta}?paypal=volta`,
            cancel_url: `${volta}?paypal=cancelou`,
          },
        },
      },
    }),
  });
  if (!r.ok) return { erro: r.erro };
  const url = r.data.links?.find((l) => l.rel === "payer-action" || l.rel === "approve")?.href;
  if (!url) return { erro: "O PayPal não devolveu o endereço do pagamento." };
  return { id: r.data.id, url };
}

export const consultarOrdem = (id: string) => pp<OrdemPaypal>(`/v2/checkout/orders/${encodeURIComponent(id)}`);

/** Cobra a ordem aprovada. A mesma chave em toda tentativa: volta e aviso ao mesmo tempo não cobram duas vezes. */
export const capturarOrdem = (id: string) => pp<OrdemPaypal>(`/v2/checkout/orders/${encodeURIComponent(id)}/capture`, { method: "POST", chave: `cap-${id}`, body: "{}" });

/** Assinatura do aviso, conferida pelo próprio PayPal. null = sem PAYPAL_WEBHOOK_ID ou o PayPal não respondeu. */
export async function avisoValido(request: Request, corpo: string): Promise<boolean | null> {
  if (!paypalAvisoConfigurado()) return null;
  const h = (k: string) => JSON.stringify(request.headers.get(k) ?? "");
  // O evento vai exatamente como chegou: remontar o JSON mudaria a assinatura.
  const body = `{"auth_algo":${h("paypal-auth-algo")},"cert_url":${h("paypal-cert-url")},"transmission_id":${h("paypal-transmission-id")},"transmission_sig":${h("paypal-transmission-sig")},"transmission_time":${h("paypal-transmission-time")},"webhook_id":${JSON.stringify(env("PAYPAL_WEBHOOK_ID"))},"webhook_event":${corpo}}`;
  const r = await pp<{ verification_status: string }>("/v1/notifications/verify-webhook-signature", { method: "POST", body });
  if (!r.ok) return r.status >= 400 && r.status < 500 && r.status !== 401 && r.status !== 429 ? false : null;
  return r.data.verification_status === "SUCCESS";
}

// ---------------------------------------------------------------- configuração do painel

const CHAVE = "sponsored_paypal";
const entre = (v: unknown, min: number, max: number): v is number => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;

export async function configPaypal(): Promise<ConfigPaypal> {
  const [r] = await query<{ value: unknown }>("SELECT value FROM system_config WHERE name = ?", [CHAVE]).catch(() => []);
  const v = json<Partial<ConfigPaypal> | null>(r?.value, null);
  return {
    cotacao: entre(v?.cotacao, 1, 50) ? v.cotacao : null,
    em: typeof v?.em === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v.em) ? v.em : null,
    pct: entre(v?.pct, 0, 20) ? v.pct : PAYPAL_PADRAO.pct,
    fixo: entre(v?.fixo, 0, 500) ? v.fixo : PAYPAL_PADRAO.fixo,
    conversao: entre(v?.conversao, 0, 20) ? v.conversao : PAYPAL_PADRAO.conversao,
  };
}

export async function salvarConfigPaypal(c: ConfigPaypal): Promise<string | null> {
  if (!entre(c.cotacao, 1, 50)) return "Cotação inválida: use, por exemplo, 5,42.";
  if (!entre(c.pct, 0, 20) || !entre(c.fixo, 0, 500) || !entre(c.conversao, 0, 20)) return "Tarifa inválida: a porcentagem e a conversão vão até 20, a parte fixa até US$ 5,00.";
  await exec("INSERT INTO system_config (name, value) VALUES (?, ?) ON DUPLICATE KEY UPDATE value = VALUES(value)", [CHAVE, JSON.stringify(c)]);
  return null;
}

/** O que a tela do cliente precisa; null = PayPal desligado (sem as chaves). */
export const paypalParaTela = async () => (paypalConfigurado() ? configPaypal() : null);

// ---------------------------------------------------------------- valores pagos

export const PREFIXO_PP = "pp:";

/** Valor pago para mostrar: em dólar quando foi cobrado em dólar. `idPagamento` = mp_payment_id ou mp_order_id. */
export async function textoDoPago(idPagamento: string | null | undefined, centavos: number): Promise<string> {
  if (!idPagamento?.startsWith(PREFIXO_PP)) return formatarReais(centavos);
  const [r] = await query<{ currency: Moeda; amount_cents: number }>("SELECT currency, amount_cents FROM sponsored_paypal WHERE id = ?", [idPagamento.slice(PREFIXO_PP.length)]).catch(() => []);
  return r ? `${formatarMoeda(Number(r.amount_cents), r.currency)} pelo PayPal` : formatarReais(centavos);
}
