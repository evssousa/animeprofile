// Envio de arquivo 3D do mundo otaku (POST /admin/quarto/arquivo). Só admin. Confere o .glb no servidor (até 300 KB e
// 6.000 triângulos, sem esqueleto, animação, textura nem arquivo externo) e grava em /media/mundo/<sha1>.glb.
// docs/plano-quarto-otaku.md, entrega 4, fatia C (passo 54).
import { createHash } from "node:crypto";
import type { Route } from "./+types/quarto-arquivo";
import { requireAdmin } from "~/server/auth/viewer.server";
import { MediaError, saveOwnModel } from "~/server/content/media-import.server";
import { GLB_MAX_BYTES, lerGlb } from "~/lib/mundo/glb";

export async function action({ request }: Route.ActionArgs) {
  await requireAdmin(request);
  const falha = (erro: string, status = 400) => Response.json({ erro }, { status, headers: { "Cache-Control": "no-store" } });
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return falha("Envio inválido.");
  }
  const arquivo = form.get("arquivo");
  if (!(arquivo instanceof File)) return falha("Escolha um arquivo .glb.");
  if (arquivo.size > GLB_MAX_BYTES) return falha("Arquivo maior que 300 KB.", 413);
  const bytes = Buffer.from(await arquivo.arrayBuffer());
  const r = lerGlb(new Uint8Array(bytes));
  if (!r.ok) return falha(r.erro, 422);
  try {
    const chave = createHash("sha1").update(bytes).digest("hex").slice(0, 24);
    const url = await saveOwnModel(chave, bytes);
    return Response.json({ url, info: r.info }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    if (e instanceof MediaError) return falha(e.message);
    console.error(`[quarto] .glb não gravado: ${String((e as Error)?.message ?? e).slice(0, 120)}`);
    return falha("Não consegui guardar esse arquivo. Tente de novo.", 500);
  }
}
