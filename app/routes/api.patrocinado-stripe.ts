// Aviso da Stripe (webhook) das matérias patrocinadas (docs/plano-stripe-anuncie.md). O corpo só diz QUAL cobrança olhar: a situação
// vem sempre da consulta à API, então o site funciona mesmo sem o segredo do aviso. Com ele, aviso sem assinatura é recusado.
import type { Route } from "./+types/api.patrocinado-stripe";
import { acharCobranca, processarDisputa, processarStripe } from "~/patrocinado/stripe-pedido.server";
import { assinaturaValida, stripeConfigurada } from "~/patrocinado/stripe.server";
import { hasDatabase } from "~/server/db.server";

const ok = (t = "ok", status = 200) => new Response(t, { status, headers: { "Cache-Control": "no-store" } });
export const loader = () => ok();

export async function action({ request }: Route.ActionArgs) {
  if (request.method !== "POST" || !hasDatabase() || !stripeConfigurada()) return ok();
  const corpo = await request.text();
  if (corpo.length > 200_000) return ok("grande demais", 413);
  if (assinaturaValida(request.headers.get("stripe-signature"), corpo) === false) return ok("assinatura inválida", 400);
  let a: { type?: unknown; data?: { object?: { id?: unknown; payment_intent?: unknown } } } | null;
  try {
    a = JSON.parse(corpo);
  } catch {
    return ok("ignorado");
  }
  const tipo = String(a?.type ?? "");
  const id = (v: unknown) => (typeof v === "string" && /^[A-Za-z0-9_]{1,191}$/.test(v) ? v : null);
  const alvo = id(a?.data?.object?.id);
  try {
    if (tipo.startsWith("charge.dispute.")) return ok(alvo ? await processarDisputa(alvo) : "ignorado");
    const c = tipo.startsWith("checkout.session.")
      ? await acharCobranca({ sessao: alvo })
      : tipo === "charge.refunded"
        ? await acharCobranca({ intent: id(a?.data?.object?.payment_intent) })
        : null;
    return ok(c ? await processarStripe(c.id) : "não é deste site");
  } catch (e) {
    console.error("[patrocinado] aviso da Stripe:", e);
    return ok("erro", 500); // a Stripe tenta de novo
  }
}
