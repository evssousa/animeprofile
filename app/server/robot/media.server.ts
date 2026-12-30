// Mídia da matéria com rede: mede as imagens, escolhe a capa e guarda cópias próprias em /media/robo (WebP 1280 + 640).
import { createHash } from "node:crypto";
import sharp from "sharp";
import { saveRobotMedia } from "../content/media-import.server";
import { COVER_MIN_W, MIN_IMG_H, MIN_IMG_W, SAME_IMAGE_MAX_DISTANCE, extractMedia, hashDistance, imageSizeFromBytes, isLargerSameImage, pickCover, wordpressOriginalUrl } from "./media";
import { botFetch, readLimited } from "./net.server";

const MAIN_WIDTH = 1280;
const THUMB_WIDTH = 640;
/** Cópia grande (só para as artes do Instagram e dos vídeos): o post 4:5 tem 1350 px de altura, e capa 16:9 de 1280 sai ampliada 1,9×. */
export const GRANDE_WIDTH = 2400;
const MAX_SOURCE_BYTES = 15 * 1024 * 1024;

export type MediaResult = { ok: true; cover: string; coverW: number; coverH: number; bodyImages: string[]; trailer?: string; videos: string[] } | { ok: false; reason: string };

/** Mede a imagem lendo só o começo do arquivo. */
export async function probeImageSize(url: string): Promise<{ w: number; h: number } | null> {
  try {
    const res = await botFetch(url, { headers: { Range: "bytes=0-65535", Accept: "image/*" }, timeoutMs: 8000 });
    if (!res || (!res.ok && res.status !== 206)) return null;
    const reader = res.body?.getReader();
    if (!reader) return null;
    const chunks: Uint8Array[] = [];
    let total = 0;
    while (total < 65536) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      total += value.length;
    }
    await reader.cancel().catch(() => {});
    return imageSizeFromBytes(Buffer.concat(chunks));
  } catch {
    return null;
  }
}

/** Impressão digital da imagem (dHash 8×8): figuras iguais dão números quase iguais, mesmo em outro tamanho. */
export async function imageHash(bytes: Buffer): Promise<bigint> {
  const px = await sharp(bytes).greyscale().resize(9, 8, { fit: "fill" }).raw().toBuffer();
  let h = 0n;
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) h = (h << 1n) | (px[y * 9 + x] > px[y * 9 + x + 1] ? 1n : 0n);
  return h;
}

async function hashFromUrl(url: string): Promise<bigint | null> {
  try {
    const res = await botFetch(url, { headers: { Accept: "image/*" }, timeoutMs: 15_000 });
    const bytes = res?.ok ? await readLimited(res, MAX_SOURCE_BYTES) : null;
    return bytes ? await imageHash(bytes) : null;
  } catch {
    return null;
  }
}

type Medida = { url: string; w: number; h: number };

/** Tira do texto a imagem que repete a capa (o mesmo arquivo, ou a mesma figura em outro tamanho). Na dúvida, a imagem fica. */
export async function withoutCoverCopies(cover: Medida, images: Medida[], hash: (url: string) => Promise<bigint | null> = hashFromUrl): Promise<Medida[]> {
  let doCover: bigint | null | undefined;
  const out: Medida[] = [];
  for (const p of images) {
    if (p.url === cover.url) continue;
    if (Math.abs(p.w / p.h / (cover.w / cover.h) - 1) < 0.08) {
      doCover ??= await hash(cover.url);
      const h = doCover === null ? null : await hash(p.url);
      if (h !== null && doCover !== null && hashDistance(h, doCover) <= SAME_IMAGE_MAX_DISTANCE) continue;
    }
    out.push(p);
  }
  return out;
}

/**
 * Junta a imagem do RSS, o og:image e as do corpo, mede cada uma e escolhe a capa (de preferência ≥ 1200 px).
 * Sem nenhuma imagem utilizável o candidato é descartado ANTES de chamar o Gemini.
 */
export async function collectAndValidateMedia(opts: {
  candidateImageUrl: string | null;
  ogImage: string | null;
  candidateVideoUrl: string | null;
  scrapedHtml?: string;
  scrapedRawHtml?: string;
  scrapedLinks?: string[];
  bodyImageLimit: number;
}): Promise<MediaResult> {
  const media = extractMedia({ html: opts.scrapedHtml, rawHtml: opts.scrapedRawHtml, links: opts.scrapedLinks, candidateVideo: opts.candidateVideoUrl, excludeImage: opts.candidateImageUrl, imageLimit: opts.bodyImageLimit + 1 }); // uma a mais: a que repete a capa sai depois
  const urls = new Set<string>();
  if (opts.candidateImageUrl) urls.add(opts.candidateImageUrl);
  if (opts.ogImage) urls.add(opts.ogImage);
  for (const img of media.images) urls.add(img);

  // A imagem de destaque (RSS e og:image) às vezes vem como miniatura do WordPress: usa a original, se existir.
  const destaque = new Set([opts.candidateImageUrl, opts.ogImage]);
  const trocadas = new Map<string, string>();
  const probed: { url: string; w: number; h: number }[] = [];
  for (const url of urls) {
    const d = await probeImageSize(url);
    if (!d || d.w < MIN_IMG_W || d.h < MIN_IMG_H) continue;
    const original = destaque.has(url) ? wordpressOriginalUrl(url) : null;
    const o = original ? await probeImageSize(original) : null;
    if (original && o && isLargerSameImage(d, o)) {
      trocadas.set(url, original);
      if (!probed.some((p) => p.url === original)) probed.push({ url: original, ...o });
    } else if (!probed.some((p) => p.url === url)) probed.push({ url, ...d });
  }
  const cover = pickCover(probed);
  if (!cover) return { ok: false, reason: "sem imagem utilizável na fonte" };
  const body = new Set(media.images.map((u) => trocadas.get(u) ?? u));
  let bodyImages = (await withoutCoverCopies(cover, probed.filter((p) => body.has(p.url)))).slice(0, opts.bodyImageLimit).map((p) => p.url);
  if (!bodyImages.length) bodyImages = [cover.url];
  return { ok: true, cover: cover.url, coverW: cover.w, coverH: cover.h, bodyImages, trailer: media.trailer, videos: media.videos };
}

export const mediaKey = (sourceUrl: string) => createHash("sha1").update(sourceUrl).digest("hex").slice(0, 24);

/** Troca, no HTML, cada endereço (também na forma com &amp;) pelo nosso. */
export function replaceImageUrls(html: string, map: Map<string, string>): string {
  let out = html;
  for (const [from, to] of map) out = out.split(from.replace(/&/g, "&amp;")).join(to).split(from).join(to);
  return out;
}

export type LocalImage = { url: string; width: number; height: number };

/** Converte uma imagem em WebP 1280 + miniatura 640 (+ cópia grande até 2400, se a fonte for maior que 1280) e guarda em /media/robo. GIF e SVG ficam de fora. */
export async function localizeBuffer(sourceUrl: string, bytes: Buffer): Promise<LocalImage> {
  const meta = await sharp(bytes).metadata();
  if ((meta.pages ?? 1) > 1) throw new Error("imagem animada");
  const main = await sharp(bytes).rotate().resize({ width: MAIN_WIDTH, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer({ resolveWithObject: true });
  const thumb = await sharp(bytes).rotate().resize({ width: THUMB_WIDTH, withoutEnlargement: true }).webp({ quality: 72 }).toBuffer();
  const larga = Math.max(meta.width ?? 0, meta.orientation && meta.orientation >= 5 ? meta.height ?? 0 : 0) > MAIN_WIDTH;
  const grande = larga ? await sharp(bytes).rotate().resize({ width: GRANDE_WIDTH, withoutEnlargement: true }).webp({ quality: 84 }).toBuffer() : undefined;
  const url = await saveRobotMedia(mediaKey(sourceUrl), main.data, thumb, grande);
  return { url, width: main.info.width, height: main.info.height };
}

/** Baixa e guarda as imagens; devolve origem → cópia nossa (só das que deram certo; as outras ficam com o endereço da fonte). */
export async function localizeImages(urls: string[], log: (m: string) => void): Promise<Map<string, LocalImage>> {
  const map = new Map<string, LocalImage>();
  for (const url of new Set(urls.filter((u) => /^https?:\/\//.test(u)))) {
    try {
      const res = await botFetch(url, { headers: { Accept: "image/avif,image/webp,image/*,*/*;q=0.8", Referer: `${new URL(url).origin}/` }, timeoutMs: 20_000 });
      const type = res?.headers.get("content-type") ?? "";
      if (!res?.ok || !type.startsWith("image/") || /svg|gif/i.test(type)) continue;
      const bytes = await readLimited(res, MAX_SOURCE_BYTES);
      if (!bytes) continue;
      map.set(url, await localizeBuffer(url, bytes));
    } catch (e) {
      log(`Imagem mantida da fonte (${e instanceof Error ? e.message : String(e)}): ${url}`);
    }
  }
  return map;
}

export { COVER_MIN_W };
