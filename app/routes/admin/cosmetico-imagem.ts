// Envio de imagem de moldura ou emblema (POST /admin/cosmeticos/imagem). Só admin.
import type { Route } from "./+types/cosmetico-imagem";
import { requireAdmin } from "~/server/auth/viewer.server";
import { sameOrigin } from "~/server/http.server";
import { salvarImagemCosmetico } from "~/server/loja/imagem-cosmetico.server";

export async function action({ request }: Route.ActionArgs) {
  await requireAdmin(request);
  const responder = (corpo: { url?: string; erro?: string }, status = 200) => Response.json(corpo, { status, headers: { "Cache-Control": "no-store" } });
  if (!sameOrigin(request)) return responder({ erro: "Pedido recusado. Recarregue a página." }, 403);
  try {
    const form = await request.formData();
    const r = await salvarImagemCosmetico(form.get("arquivo"), form.get("pasta") === "emblemas" ? "emblemas" : "frames");
    return r.ok ? responder({ url: r.url }) : responder({ erro: r.erro }, r.status);
  } catch (e) {
    console.error(`[cosmeticos] imagem não gravada: ${String((e as Error)?.message ?? e).slice(0, 120)}`);
    return responder({ erro: "Não consegui gravar a imagem. Tente de novo." }, 500);
  }
}
