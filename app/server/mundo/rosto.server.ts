// Retratos do boneco (PNG tirado no navegador): corpo inteiro e rosto → WebP 256 px + 96 px transparente em /media/mundo. docs/plano-quarto-otaku.md,
// entrega 5, passo 81.
import { createHash } from "node:crypto";
import sharp from "sharp";
import { isImageBytes, MediaError, saveOwnMedia } from "~/server/content/media-import.server";

const MAX = 1024 * 1024;

async function conferir(bytes: Buffer) {
  if (bytes.length > MAX) throw new MediaError("Retrato grande demais.");
  if (!isImageBytes(bytes)) throw new MediaError("Esse arquivo não é uma imagem.");
  const meta = await sharp(bytes).metadata();
  if ((meta.pages ?? 1) > 1) throw new MediaError("Imagem animada não é aceita.");
}

/** Corpo inteiro (topo do perfil): sem a sobra em volta, com 560 px de altura e a miniatura de 224 px. */
export async function processarCorpo(bytes: Buffer): Promise<string> {
  await conferir(bytes);
  const justo = await sharp(bytes).ensureAlpha().trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 8 }).png().toBuffer();
  const principal = await sharp(justo).resize({ width: 560, height: 560, fit: "inside" }).webp({ quality: 85, alphaQuality: 90 }).toBuffer();
  const mini = await sharp(justo).resize({ width: 224, height: 224, fit: "inside" }).webp({ quality: 80, alphaQuality: 85 }).toBuffer();
  const chave = createHash("sha1").update("corpo").update(bytes).digest("hex").slice(0, 24);
  return saveOwnMedia("mundo", chave, principal, mini);
}

export async function processarRosto(bytes: Buffer): Promise<string> {
  await conferir(bytes);
  const fundo = { r: 0, g: 0, b: 0, alpha: 0 };
  const principal = await sharp(bytes).resize({ width: 256, height: 256, fit: "contain", background: fundo }).webp({ quality: 85, alphaQuality: 90 }).toBuffer();
  const mini = await sharp(bytes).resize({ width: 96, height: 96, fit: "contain", background: fundo }).webp({ quality: 80, alphaQuality: 85 }).toBuffer();
  const chave = createHash("sha1").update(bytes).digest("hex").slice(0, 24);
  return saveOwnMedia("mundo", chave, principal, mini);
}
