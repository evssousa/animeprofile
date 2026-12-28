// Envio de imagem de um editor: confere que é imagem, recusa animada, vira WebP (1600 px) + miniatura (640 px) e grava em /media/<pasta>.
// O nome vem do conteúdo (sha1), então enviar a mesma imagem de novo não duplica. Usado pelo editor do painel e pelo editor do blog.
import { createHash } from "node:crypto";
import sharp from "sharp";
import { isImageBytes, MediaError, saveOwnMedia } from "./media-import.server";

export type ResultadoImagem = { ok: true; url: string; width: number; height: number } | { ok: false; erro: string; status: number };

export async function processarImagem(arquivo: FormDataEntryValue | null, pasta: "painel" | "blog" | "feed", maxBytes: number): Promise<ResultadoImagem> {
  const erro = (e: string, status = 400): ResultadoImagem => ({ ok: false, erro: e, status });
  if (!(arquivo instanceof File)) return erro("Escolha uma imagem.");
  if (arquivo.size > maxBytes) return erro(`Imagem muito grande: até ${Math.round(maxBytes / 1024 / 1024)} MB.`, 413);
  const bytes = Buffer.from(await arquivo.arrayBuffer());
  if (!isImageBytes(bytes)) return erro("Esse arquivo não é uma imagem (use JPG, PNG, WebP ou GIF).");
  try {
    const meta = await sharp(bytes).metadata();
    if ((meta.pages ?? 1) > 1) return erro("Imagem animada não é aceita aqui. Use JPG, PNG ou WebP.");
    const principal = await sharp(bytes).rotate().resize({ width: 1600, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
    const miniatura = await sharp(bytes).rotate().resize({ width: 640, withoutEnlargement: true }).webp({ quality: 72 }).toBuffer();
    const chave = createHash("sha1").update(bytes).digest("hex").slice(0, 24);
    // Fonte maior que 1600: guarda também a cópia grande (até 2400) para as artes do Instagram e dos vídeos.
    const grande = (meta.width ?? 0) > 1600 || (meta.height ?? 0) > 1600 ? await sharp(bytes).rotate().resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true }).webp({ quality: 84 }).toBuffer() : undefined;
    const url = await saveOwnMedia(pasta, chave, principal.data, miniatura, grande);
    return { ok: true, url, width: principal.info.width, height: principal.info.height };
  } catch (e) {
    if (e instanceof MediaError) return erro(e.message);
    console.error(`[imagem] não processada: ${String((e as Error)?.message ?? e).slice(0, 120)}`);
    return erro("Não consegui processar essa imagem. Tente outra.", 422);
  }
}
