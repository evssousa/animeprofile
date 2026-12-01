// Imagens do mundo otaku (POST /admin/quarto/imagem). Só admin. "miniatura": foto do palco (PNG transparente) → WebP
// 512 px com transparência, gravada no item (`id`). "poster": imagem de pôster/quadro → WebP 1024 + 256 px.
// Tudo em /media/mundo/<sha1>.webp. docs/plano-quarto-otaku.md, passo 7.
import { createHash } from "node:crypto";
import sharp from "sharp";
import type { Route } from "./+types/quarto-imagem";
import { isImageBytes, MediaError, saveOwnMedia } from "~/server/content/media-import.server";
import { requireAdmin } from "~/server/auth/viewer.server";
import { salvarMiniatura } from "~/server/mundo/catalogo.server";
import { salvarFotoLugar } from "~/server/mundo/lugares.server";

const MAX_BYTES = 4 * 1024 * 1024;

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
  const t = form.get("tipo");
  const tipo = t === "miniatura" || t === "lugar" ? t : "poster";
  const id = Number(form.get("id")) || 0;
  if (!(arquivo instanceof File)) return falha("Escolha uma imagem.");
  if (arquivo.size > MAX_BYTES) return falha("Imagem muito grande: até 4 MB.", 413);
  const bytes = Buffer.from(await arquivo.arrayBuffer());
  if (!isImageBytes(bytes)) return falha("Esse arquivo não é uma imagem (use JPG, PNG ou WebP).");
  try {
    const meta = await sharp(bytes).metadata();
    if ((meta.pages ?? 1) > 1) return falha("Imagem animada não é aceita aqui.");
    const chave = createHash("sha1").update(bytes).digest("hex").slice(0, 24);
    let url: string;
    if (tipo === "lugar") {
      // foto do quarto-modelo: 960 px (e 640 px), transparente em volta do quarto
      const principal = await sharp(bytes).resize({ width: 960, height: 960, fit: "inside", withoutEnlargement: true }).webp({ quality: 82, alphaQuality: 85 }).toBuffer();
      const mini = await sharp(bytes).resize({ width: 640, height: 640, fit: "inside", withoutEnlargement: true }).webp({ quality: 78, alphaQuality: 80 }).toBuffer();
      url = await saveOwnMedia("mundo", chave, principal, mini);
      if (!id || !(await salvarFotoLugar(id, url))) return falha("Quarto-modelo não encontrado.", 404);
    } else if (tipo === "miniatura") {
      const principal = await sharp(bytes).resize({ width: 512, height: 512, fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 85, alphaQuality: 90 }).toBuffer();
      url = await saveOwnMedia("mundo", chave, principal);
      if (id && !(await salvarMiniatura(id, url))) return falha("Item não encontrado.", 404);
    } else {
      const principal = await sharp(bytes).rotate().resize({ width: 1024, withoutEnlargement: true }).webp({ quality: 85, alphaQuality: 90 }).toBuffer();
      const mini = await sharp(bytes).rotate().resize({ width: 256, withoutEnlargement: true }).webp({ quality: 75, alphaQuality: 80 }).toBuffer();
      url = await saveOwnMedia("mundo", chave, principal, mini);
    }
    return Response.json({ url }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    if (e instanceof MediaError) return falha(e.message);
    console.error(`[quarto] imagem não processada: ${String((e as Error)?.message ?? e).slice(0, 120)}`);
    return falha("Não consegui processar essa imagem. Tente outra.", 422);
  }
}
