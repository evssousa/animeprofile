// Imagens da arte: local (/media/...) ou remota, recortadas no tamanho final e entregues como data URI (o satori não
// baixa nada sozinho e não deve receber JPEG enorme).
import { access, readFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { mediaDir } from "../../../server-paths.mjs";
import { COR, SOCIAL } from "../config";
import type { Foco } from "../tipos";

async function bytes(src: string): Promise<Buffer | null> {
  try {
    if (src.startsWith("/media/")) {
      const rel = src.slice("/media/".length);
      if (!/^[\w./-]+$/.test(rel) || rel.includes("..")) return null;
      return await readFile(join(mediaDir(), rel));
    }
    const url = src.startsWith("http") ? src : `${SOCIAL.baseUrl}${src}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(15_000), headers: { "User-Agent": `${SOCIAL.site}/social` } });
    return res.ok ? Buffer.from(await res.arrayBuffer()) : null;
  } catch {
    return null;
  }
}

/**
 * Recorta (cover) para w×h respeitando o foco. Foco manual "x,y" (%): amplia a imagem até cobrir o quadro e pega a janela
 * deslocada x% na horizontal e y% na vertical (igual ao object-position do painel). Os outros focos usam o `position` do sharp.
 */
export async function recortarComFoco(entrada: Buffer, w: number, h: number, foco?: Foco | string): Promise<Buffer> {
  const m = typeof foco === "string" ? /^(\d{1,3}),(\d{1,3})$/.exec(foco) : null;
  if (!m) return sharp(entrada).rotate().resize(w, h, { fit: "cover", position: foco ? (foco === "auto" ? sharp.strategy.attention : foco) : "centre" }).toBuffer();
  const { data, info } = await sharp(entrada).rotate().toBuffer({ resolveWithObject: true });
  const escala = Math.max(w / info.width, h / info.height);
  const sw = Math.max(w, Math.round(info.width * escala));
  const sh = Math.max(h, Math.round(info.height * escala));
  const grande = await sharp(data).resize(sw, sh, { fit: "fill" }).toBuffer();
  const left = Math.round(((sw - w) * Math.min(100, Number(m[1]))) / 100);
  const top = Math.round(((sh - h) * Math.min(100, Number(m[2]))) / 100);
  return sharp(grande).extract({ left, top, width: w, height: h }).toBuffer();
}

/** Recorta (cover) para w×h e devolve data URI JPEG. Falhou: null (o modelo desenha um quadro sem imagem). */
export async function imagemDataUri(src: string | null | undefined, w: number, h: number, opts: { blur?: number; posicao?: string; zoom?: number; ancora?: "centre" | "west" | "east" | "north" | "south"; foco?: Foco } = {}): Promise<string | null> {
  if (!src) return null;
  const b = await bytes(src);
  if (!b) return null;
  try {
    let p: ReturnType<typeof sharp>;
    if (opts.zoom && opts.zoom > 1) {
      // Zoom: amplia o recorte e pega a região escolhida (esquerda, direita, topo, base ou centro): cada slide mostra um pedaço diferente.
      const W = Math.round(w * opts.zoom);
      const H = Math.round(h * opts.zoom);
      const grande = await sharp(b).resize(W, H, { fit: "cover" }).toBuffer();
      const a = opts.ancora ?? "centre";
      const left = a === "west" ? 0 : a === "east" ? W - w : Math.floor((W - w) / 2);
      const top = a === "north" ? 0 : a === "south" ? H - h : Math.floor((H - h) / 2);
      p = sharp(grande).extract({ left, top, width: w, height: h });
    } else if (opts.foco) p = sharp(await recortarComFoco(b, w, h, opts.foco));
    else p = sharp(b).resize(w, h, { fit: "cover", position: opts.posicao ?? "centre" });
    if (opts.blur) p = p.blur(opts.blur);
    const out = await p.jpeg({ quality: 84 }).toBuffer();
    return `data:image/jpeg;base64,${out.toString("base64")}`;
  } catch {
    return null;
  }
}

/**
 * Janela do recorte (em px da imagem já ampliada `sw`) para mostrar `w`: centralizada, e deslocada (no máximo 20% da janela) para que o ponto
 * mais chamativo (`atencao`, da estratégia "attention" do sharp) fique dentro dela com 12% de folga. O "attention" sozinho às vezes
 * foge do personagem central (puxa para um brilho no canto); o centro acerta a maioria das capas de notícia. Puro: testável.
 */
export function janelaDoRecorte(sw: number, w: number, atencao: number | null): number {
  const max = Math.max(0, sw - w);
  const centro = Math.round(max / 2);
  let left = centro;
  if (atencao != null) {
    const folga = Math.round(w * 0.12);
    if (atencao < left + folga) left = atencao - folga;
    else if (atencao > left + w - folga) left = atencao - w + folga;
    // Nunca sai mais que 20% da janela do centro: o ponto de atenção às vezes é um brilho no canto, e o personagem está no meio.
    const limite = Math.round(w * 0.2);
    left = Math.min(centro + limite, Math.max(centro - limite, left));
  }
  return Math.min(max, Math.max(0, left));
}

/**
 * Ampliação (escala da capa para cobrir w×h) acima da qual a arte perde nitidez: o painel avisa para trocar a imagem e a notícia
 * não entra sozinha na fila do Instagram. 1,5 = capa 16:9 de pelo menos 1600×900 no post 4:5 (1080×1350).
 */
export const AMPLIACAO_MAXIMA = 1.5;
export const ampliacao = (iw: number, ih: number, w: number, h: number) => Math.max(w / iw, h / ih);

/**
 * Capa de fundo inteiro da arte (w×h). Foco escolhido pelo dono: recorte por ele. Sem foco: centro, deslocado só se o ponto mais
 * chamativo ficaria de fora (`janelaDoRecorte`). Imagem pequena é ampliada com lanczos3 e ganha nitidez para não virar borrão.
 */
export async function capaDeFundo(src: string | null | undefined, w: number, h: number, opts: { foco?: Foco } = {}): Promise<string | null> {
  if (!src) return null;
  const b = await bytes(src);
  if (!b) return null;
  try {
    const { data, info } = await sharp(b).rotate().toBuffer({ resolveWithObject: true });
    const esc = ampliacao(info.width, info.height, w, h);
    let p: ReturnType<typeof sharp>;
    if (opts.foco && opts.foco !== "auto") p = sharp(await recortarComFoco(data, w, h, opts.foco));
    else {
      const sw = Math.max(w, Math.round(info.width * esc));
      const sh = Math.max(h, Math.round(info.height * esc));
      const { info: at } = await sharp(data).resize(w, h, { fit: "cover", position: sharp.strategy.attention }).toBuffer({ resolveWithObject: true });
      const ax = (at as { attentionX?: number }).attentionX ?? null;
      const ay = (at as { attentionY?: number }).attentionY ?? null;
      const grande = await sharp(data).resize(sw, sh, { fit: "fill", kernel: "lanczos3" }).toBuffer();
      p = sharp(grande).extract({ left: janelaDoRecorte(sw, w, sw > w ? ax : null), top: janelaDoRecorte(sh, h, sh > h ? ay : null), width: w, height: h });
    }
    if (esc > 1.6) p = p.sharpen({ sigma: Math.min(1.6, 0.6 + (esc - 1.6) * 0.6), m1: 0.6, m2: 2.5 });
    const out = await p.jpeg({ quality: 88 }).toBuffer();
    return `data:image/jpeg;base64,${out.toString("base64")}`;
  } catch {
    return null;
  }
}

/** Cópia grande da imagem nossa (`/media/<pasta>/<chave>-g.webp`), se existir; senão a própria. Matérias antigas não têm. */
export async function versaoGrande(src: string | null | undefined): Promise<string | null> {
  if (!src) return null;
  const m = /^\/media\/(robo|painel|blog)\/([a-f0-9]{24})\.webp$/.exec(src);
  if (!m) return src;
  try {
    await access(join(mediaDir(), m[1], `${m[2]}-g.webp`));
    return `/media/${m[1]}/${m[2]}-g.webp`;
  } catch {
    return src;
  }
}

/** Capa boa o bastante para o post 4:5? (sem capa ou ilegível: não). */
export async function capaServeNoFeed(src: string | null | undefined): Promise<{ ok: boolean; tamanho: string | null }> {
  const t = await tamanhoDaImagem(src);
  if (!t) return { ok: false, tamanho: null };
  return { ok: ampliacao(t.w, t.h, 1080, 1350) <= AMPLIACAO_MAXIMA, tamanho: `${t.w}×${t.h}` };
}

/** Largura e altura de uma imagem (para o aviso de baixa resolução no painel). */
export async function tamanhoDaImagem(src: string | null | undefined): Promise<{ w: number; h: number } | null> {
  if (!src) return null;
  const b = await bytes(src);
  if (!b) return null;
  try {
    const m = await sharp(b).metadata();
    return m.width && m.height ? { w: m.width, h: m.height } : null;
  } catch {
    return null;
  }
}

const logoCache = new Map<number, string>();
/** Logo do site (PNG quadrada) redimensionada, em data URI (um cache por tamanho). */
export async function logoDataUri(tamanho = 128): Promise<string> {
  const c = logoCache.get(tamanho);
  if (c) return c;
  const b = await readFile(join(process.cwd(), SOCIAL.logo));
  const out = await sharp(b).resize(tamanho, tamanho).png().toBuffer();
  const uri = `data:image/png;base64,${out.toString("base64")}`;
  logoCache.set(tamanho, uri);
  return uri;
}

/** Textura do fundo (aqui, o brilho da marca), gerada uma vez por tamanho, como data URI PNG. */
const gradeCache = new Map<string, string>();
export async function gradeDataUri(w = 1080, h = 1350): Promise<string> {
  const chave = `${w}x${h}`;
  const c = gradeCache.get(chave);
  if (c) return c;
  // Brilho na cor da marca no alto à direita (o mesmo desenho do topo das páginas do site) e um reflexo fraco embaixo.
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><radialGradient id="a" gradientUnits="userSpaceOnUse" cx="${w}" cy="0" r="${Math.round(Math.max(w, h) * 0.62)}"><stop offset="0" stop-color="${COR.destaque}" stop-opacity="0.34"/><stop offset="1" stop-color="${COR.destaque}" stop-opacity="0"/></radialGradient><radialGradient id="b" gradientUnits="userSpaceOnUse" cx="0" cy="${h}" r="${Math.round(Math.max(w, h) * 0.5)}"><stop offset="0" stop-color="${COR.destaque}" stop-opacity="0.14"/><stop offset="1" stop-color="${COR.destaque}" stop-opacity="0"/></radialGradient></defs><rect width="${w}" height="${h}" fill="url(#a)"/><rect width="${w}" height="${h}" fill="url(#b)"/></svg>`;
  const out = await sharp(Buffer.from(svg)).png().toBuffer();
  const uri = `data:image/png;base64,${out.toString("base64")}`;
  gradeCache.set(chave, uri);
  return uri;
}

/** Retícula de mangá (pontos pretos que crescem na diagonal para baixo e à direita), PNG transparente, uma vez por tamanho. */
const reticulaCache = new Map<string, string>();
export async function reticulaDataUri(w = 1080, h = 600, cor = "#000000"): Promise<string> {
  const chave = `${w}x${h}${cor}`;
  const c = reticulaCache.get(chave);
  if (c) return c;
  const passo = 18;
  let pontos = "";
  for (let y = 0; y < h + passo; y += passo)
    for (let x = (y / passo) % 2 ? passo / 2 : 0; x < w + passo; x += passo) {
      const r = Math.min(6, Math.max(0, ((x / w + y / h) / 2 - 0.35) * 9.6));
      if (r > 0.4) pontos += `<circle cx="${x}" cy="${y}" r="${r.toFixed(1)}"/>`;
    }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><g fill="${cor}">${pontos}</g></svg>`;
  const uri = `data:image/png;base64,${(await sharp(Buffer.from(svg)).png().toBuffer()).toString("base64")}`;
  reticulaCache.set(chave, uri);
  return uri;
}

/** Recorta bytes JPEG/PNG já em memória (cover) para w×h, com desfoque opcional, e devolve data URI JPEG. */
export async function bufferDataUri(b: Buffer, w: number, h: number, opts: { blur?: number } = {}): Promise<string> {
  let p = sharp(b).resize(w, h, { fit: "cover" });
  if (opts.blur) p = p.blur(opts.blur);
  return `data:image/jpeg;base64,${(await p.jpeg({ quality: 84 }).toBuffer()).toString("base64")}`;
}
