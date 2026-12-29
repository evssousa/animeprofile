// Quais formas de pagamento o cliente vê (painel → Publicidade → Formas de pagamento). Desligar vale só para pagamento novo:
// avisos, conferências e estornos do que já foi aberto continuam funcionando.
import { isAdmin } from "~/server/admin/auth.server";
import { exec, json, query } from "./db";
import type { Meios } from "./meios";
import { mpConfigurado } from "./mercadopago.server";
import { stripeAberta, stripeDeTeste } from "./stripe.server";

const CHAVE = "sponsored_meios";

/** O que está marcado no painel; sem registro, os dois. */
export async function meiosMarcados(): Promise<Meios> {
  const [r] = await query<{ value: unknown }>("SELECT value FROM system_config WHERE name = ?", [CHAVE]).catch(() => []);
  const v = json<Partial<Meios> | null>(r?.value, null);
  return { mp: v?.mp !== false, stripe: v?.stripe !== false };
}

/** Grava a escolha do painel. Precisa sobrar uma forma que funcione, senão ninguém consegue pagar. */
export async function definirMeios(m: Meios): Promise<string | null> {
  if (!(m.mp && mpConfigurado()) && !(m.stripe && stripeAberta())) return "Deixe ligada pelo menos uma forma de pagamento que esteja funcionando.";
  await exec("INSERT INTO system_config (name, value) VALUES (?, ?) ON DUPLICATE KEY UPDATE value = VALUES(value)", [CHAVE, JSON.stringify({ mp: m.mp, stripe: m.stripe })]);
  return null;
}

/** Marcado e funcionando. Se a chave da Stripe sumir com só ela marcada, o Mercado Pago volta a valer. */
const valendo = (m: Meios): Meios => {
  const stripe = m.stripe && stripeAberta();
  return { stripe, mp: (m.mp || !stripe) && mpConfigurado() };
};
export const meiosAtivos = async () => valendo(await meiosMarcados());

/** O que esta pessoa vê. Com a chave de teste da Stripe, só o admin: pagamento de mentira também publica a matéria. */
export async function meiosPara(request: Request): Promise<Meios> {
  const m = await meiosMarcados();
  const v = valendo(m);
  return { ...v, stripe: v.stripe || (m.stripe && stripeDeTeste() && (await isAdmin(request))) };
}
