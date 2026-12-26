// Retrato do boneco de um usuário pela prévia do painel (POST /admin/users/:id/avatar/rosto): o PNG tirado no navegador
// vira WebP em /media/mundo e vai para avatars.face_url. Só de recurso (devolve JSON). docs/plano-quarto-otaku.md, passo 82.
import type { Route } from "./+types/usuario-rosto";
import { requireAdmin } from "~/server/auth/viewer.server";
import { MediaError } from "~/server/content/media-import.server";
import { salvarRostoDoUsuario } from "~/server/mundo/avatares.server";
import { processarCorpo, processarRosto } from "~/server/mundo/rosto.server";
import { usuarioParaPrevia } from "~/server/mundo/usuario.server";

export async function action({ request, params }: Route.ActionArgs) {
  await requireAdmin(request);
  const json = (corpo: Record<string, unknown>, status = 200) => Response.json(corpo, { status, headers: { "Cache-Control": "no-store" } });
  const alvo = await usuarioParaPrevia(params.id);
  if (!alvo) return json({ erro: "Usuário não encontrado." }, 404);
  try {
    const form = await request.formData();
    const arquivo = form.get("arquivo");
    const parte = form.get("parte") === "corpo" ? "corpo" : "rosto";
    if (!(arquivo instanceof File)) return json({ erro: "Retrato não veio." }, 400);
    const bytes = Buffer.from(await arquivo.arrayBuffer());
    const url = await (parte === "corpo" ? processarCorpo(bytes) : processarRosto(bytes));
    if (!(await salvarRostoDoUsuario(alvo.id, url, parte))) return json({ erro: "Salve o avatar primeiro." }, 409);
    return json(parte === "corpo" ? { corpoUrl: url } : { faceUrl: url });
  } catch (e) {
    if (e instanceof MediaError) return json({ erro: e.message }, 422);
    console.error(`[mundo] retrato de ${alvo.id} falhou: ${String((e as Error)?.message ?? e).slice(0, 120)}`);
    return json({ erro: "Não consegui guardar o retrato." }, 500);
  }
}
