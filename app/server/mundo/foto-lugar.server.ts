// Foto de um lugar (quarto-modelo ou quarto do usuário): PNG do palco → WebP 960 + 640 px, transparente em volta do
// quarto, em /media/mundo/<sha1>.webp. Erros de arquivo saem como MediaError (mensagem para o usuário).
// docs/plano-quarto-otaku.md, entrega 6, passo 94.
import { createHash } from "node:crypto";
import sharp from "sharp";
import { isImageBytes, MediaError, saveOwnMedia } from "~/server/content/media-import.server";

export const MAX_BYTES_FOTO = 4 * 1024 * 1024;

export async function processarFotoLugar(bytes: Buffer): Promise<string> {
  if (bytes.length > MAX_BYTES_FOTO) throw new MediaError("Imagem muito grande: até 4 MB.");
  if (!isImageBytes(bytes)) throw new MediaError("Esse arquivo não é uma imagem (use JPG, PNG ou WebP).");
  const meta = await sharp(bytes).metadata();
  if ((meta.pages ?? 1) > 1) throw new MediaError("Imagem animada não é aceita aqui.");
  const chave = createHash("sha1").update(bytes).digest("hex").slice(0, 24);
  const principal = await sharp(bytes).resize({ width: 960, height: 960, fit: "inside", withoutEnlargement: true }).webp({ quality: 82, alphaQuality: 85 }).toBuffer();
  const mini = await sharp(bytes).resize({ width: 640, height: 640, fit: "inside", withoutEnlargement: true }).webp({ quality: 78, alphaQuality: 80 }).toBuffer();
  return saveOwnMedia("mundo", chave, principal, mini);
}
