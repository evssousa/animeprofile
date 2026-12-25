// Envio de imagem de figurinha ou de capa de álbum (POST /admin/figurinhas/envio). Só admin. Um arquivo por pedido: o painel envia em fila.
import type { Route } from "./+types/figurinhas-envio";
import { requireAdmin } from "~/server/auth/viewer.server";
import { sameOrigin } from "~/server/http.server";
import { novaFigurinha, registrarAcaoFigurinhas, salvarImagemFigurinha, trocarCapa, trocarImagem } from "~/server/stickers/figurinhas-criar.server";

export async function action({ request }: Route.ActionArgs) {
  await requireAdmin(request);
  const responder = (corpo: { ok?: true; erro?: string }, status = 200) => Response.json(corpo, { status, headers: { "Cache-Control": "no-store" } });
  if (!sameOrigin(request)) return responder({ erro: "Pedido recusado. Recarregue a página." }, 403);
  try {
    const f = await request.formData();
    const tipo = String(f.get("tipo") ?? "");
    const alvo = String(f.get("alvo") ?? "");
    const img = await salvarImagemFigurinha(f.get("arquivo"));
    if (!img.ok) return responder({ erro: img.erro }, img.status);
    let feito = false;
    if (tipo === "nova") feito = Boolean(await novaFigurinha(alvo, { nome: String(f.get("nome") ?? ""), raridade: String(f.get("raridade") ?? ""), noSorteio: f.get("sorteio") === "1" }, img));
    else if (tipo === "trocar") feito = (await trocarImagem(alvo, img)) > 0;
    else if (tipo === "capa") feito = (await trocarCapa(alvo, img.url)) > 0;
    if (!feito) return responder({ erro: "Não encontrei o álbum ou a figurinha. Recarregue a página." }, 404);
    await registrarAcaoFigurinhas(`figurinha_${tipo}`, { alvo });
    return responder({ ok: true });
  } catch (e) {
    console.error(`[figurinhas] envio falhou: ${String((e as Error)?.message ?? e).slice(0, 160)}`);
    return responder({ erro: "Não consegui gravar. Tente de novo." }, 500);
  }
}
