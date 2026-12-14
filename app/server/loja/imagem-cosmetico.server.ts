// Imagem de moldura ou emblema enviada pelo painel. Os bytes são gravados COMO VIERAM (converter estragaria a
// transparência e a animação) em /media/cosmeticos/<pasta>/<sha1>.<ext>. Nunca apaga arquivo antigo.
import { createHash, randomUUID } from "node:crypto";
import { access, mkdir, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { isImageBytes } from "~/server/content/media-import.server";
import { mediaDir } from "../../../server-paths.mjs";

export const PASTAS = { frames: { min: 256, max: 1024 }, emblemas: { min: 64, max: 512 } } as const;
export type PastaCosmetico = keyof typeof PASTAS;
const MAX_BYTES = 2 * 1024 * 1024;

export async function salvarImagemCosmetico(arquivo: unknown, pasta: PastaCosmetico): Promise<{ ok: true; url: string } | { ok: false; erro: string; status: number }> {
  const falha = (erro: string, status = 400) => ({ ok: false as const, erro, status });
  if (!(arquivo instanceof File) || !arquivo.size) return falha("Escolha uma imagem.");
  if (arquivo.size > MAX_BYTES) return falha("Imagem muito grande: até 2 MB.", 413);
  const bytes = Buffer.from(await arquivo.arrayBuffer());
  if (!isImageBytes(bytes)) return falha("Esse arquivo não é uma imagem (use PNG, WebP ou GIF).");
  const meta = await sharp(bytes).metadata().catch(() => null);
  const ext = meta?.format;
  if (!meta || (ext !== "png" && ext !== "webp" && ext !== "gif")) return falha("Use PNG, WebP ou GIF (com fundo transparente).");
  const largura = meta.width ?? 0;
  const altura = meta.pageHeight ?? meta.height ?? 0;
  const { min, max } = PASTAS[pasta];
  if (!largura || Math.abs(largura - altura) / largura > 0.05) return falha(`A imagem precisa ser quadrada (essa é ${largura}×${altura}).`);
  if (largura < min || largura > max) return falha(`O lado precisa ter de ${min} a ${max} px (essa tem ${largura}).`);
  const nome = `${createHash("sha1").update(bytes).digest("hex").slice(0, 24)}.${ext}`;
  const dir = join(mediaDir(), "cosmeticos", pasta);
  const destino = join(dir, nome);
  if (!(await access(destino).then(() => true, () => false))) {
    await mkdir(dir, { recursive: true });
    const tmp = `${destino}.${randomUUID()}.tmp`;
    await writeFile(tmp, bytes);
    await rename(tmp, destino);
  }
  return { ok: true, url: `/media/cosmeticos/${pasta}/${nome}` };
}
