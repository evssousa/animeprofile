// Aviso do PayPal (webhook) das matérias patrocinadas (docs/plano-paypal-anuncie.md). O corpo só diz QUAL cobrança olhar: a situação vem
// da consulta à API. Contestação não aparece na consulta, então só vale com a assinatura conferida.
import type { Route } from "./+types/api.patrocinado-paypal";
import { acharCobranca, avisarContestacao, processarPaypal } from "~/patrocinado/paypal-pedido.server";
import { avisoValido, paypalConfigurado } from "~/patrocinado/paypal.server";
import { hasDatabase } from "~/server/db.server";

const ok = (t = "ok") => new Response(t, { headers: { "Cache-Control": "no-store" } });
export const loader = () => ok();

interface Aviso {
  event_type?: string;
  resource?: {
    id?: string;
    dispute_id?: string;
    supplementary_data?: { related_ids?: { order_id?: string; capture_id?: string } };
    links?: { rel?: string; href?: string }[];
    disputed_transactions?: { seller_transaction_id?: string }[];
  };
}

export async function action({ request }: Route.ActionArgs) {
  if (request.method !== "POST" || !hasDatabase() || !paypalConfigurado()) return ok();
  const corpo = await request.text();
  if (corpo.length > 200_000) return ok("grande demais");
  let a: Aviso;
  try {
    a = JSON.parse(corpo) as Aviso;
  } catch {
    return ok("ignorado");
  }
  const tipo = String(a?.event_type ?? "");
  const r = a?.resource ?? {};
  const id = (v: unknown) => (typeof v === "string" && /^[A-Za-z0-9-]{1,40}$/.test(v) ? v : null);
  // No estorno o recurso é a devolução; a captura vem no link "up".
  const acima = r.links?.find((l) => l.rel === "up")?.href?.match(/\/captures\/([A-Za-z0-9-]+)$/)?.[1];
  const ordem = tipo.startsWith("CHECKOUT.ORDER.") ? id(r.id) : id(r.supplementary_data?.related_ids?.order_id);
  const capturas = tipo.startsWith("CUSTOMER.DISPUTE.") ? (r.disputed_transactions ?? []).slice(0, 5).map((t) => id(t.seller_transaction_id)) : [id(acima), id(r.supplementary_data?.related_ids?.capture_id), id(r.id)];
  let c = ordem ? await acharCobranca({ ordem }) : null;
  for (const captura of capturas) if (!c && captura) c = await acharCobranca({ captura });
  if (!c) return ok("não é deste site");

  try {
    const especial = tipo === "PAYMENT.CAPTURE.REVERSED" || tipo === "CUSTOMER.DISPUTE.CREATED";
    if (especial) {
      const valido = await avisoValido(request, corpo);
      if (valido === null) throw new Error("assinatura não conferida");
      if (!valido) return ok("assinatura inválida");
      if (tipo === "CUSTOMER.DISPUTE.CREATED") {
        await avisarContestacao(c, id(r.dispute_id) ?? "sem número");
        return ok();
      }
    }
    return ok(await processarPaypal(c.id, { revertido: especial }));
  } catch (e) {
    console.error("[patrocinado] aviso do PayPal:", e);
    return new Response("erro", { status: 500 }); // o PayPal tenta de novo
  }
}
