// Retrato do boneco do usuário logado (POST /quarto/avatar/rosto). Só de recurso. Com o login fechado, 403.
// docs/plano-quarto-otaku.md, entrega 5.
import type { Route } from "./+types/quarto-rosto";
import { exigirUsuario } from "~/server/auth/usuario.server";
import { MediaError } from "~/server/content/media-import.server";
import { salvarRostoDoUsuario } from "~/server/mundo/avatares.server";
import { processarCorpo, processarRosto } from "~/server/mundo/rosto.server";
import { exigirSistemaApi } from "~/server/sistemas/sistemas.server";

export async function action({ request }: Route.ActionArgs) {
  await exigirSistemaApi(request, "quarto");
  const u = await exigirUsuario(request);
  const json = (corpo: Record<string, unknown>, status = 200) => Response.json(corpo, { status, headers: { "Cache-Control": "no-store" } });
  try {
    const form = await request.formData();
    const arquivo = form.get("arquivo");
    const parte = form.get("parte") === "corpo" ? "corpo" : "rosto";
    if (!(arquivo instanceof File)) return json({ erro: "Retrato não veio." }, 400);
    const bytes = Buffer.from(await arquivo.arrayBuffer());
    const url = await (parte === "corpo" ? processarCorpo(bytes) : processarRosto(bytes));
    if (!(await salvarRostoDoUsuario(u.userId, url, parte))) return json({ erro: "Salve o avatar primeiro." }, 409);
    return json(parte === "corpo" ? { corpoUrl: url } : { faceUrl: url });
  } catch (e) {
    if (e instanceof MediaError) return json({ erro: e.message }, 422);
    console.error(`[mundo] retrato falhou: ${String((e as Error)?.message ?? e).slice(0, 120)}`);
    return json({ erro: "Não consegui guardar o retrato." }, 500);
  }
}
