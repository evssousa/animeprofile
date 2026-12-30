// Escolha de imagens e vídeos de uma matéria (partes puras, portadas de worker/media.ts).

export type ExtractedMedia = { trailer?: string; images: string[]; videos: string[] };

export const MIN_IMG_W = 360;
export const MIN_IMG_H = 300;
export const COVER_MIN_W = 1200; // tamanho que o Google Discover usa para prévia grande

export function isEmojiUrl(u: string): boolean {
  return (
    /(?:^|[\/._-])(?:emoji|emojis|emoticon|emoticons|smilie|smilies|smiley|wp-smiley|twemoji|openmoji|noto-emoji)(?:[\/._-]|$)/i.test(u) ||
    /s\.w\.org\/images\/core\/emoji/i.test(u) ||
    /twemoji\.maxcdn\.com|abs-\d+\.twimg\.com\/emoji|jsdelivr\.net\/gh\/twitter\/twemoji/i.test(u)
  );
}

// Blocos que ficam dentro da página (às vezes no meio do texto) e não são da matéria: ofertas, "leia mais", autor, newsletter.
// Comparado com o começo de cada classe (ou o id) do bloco.
const JUNK_BLOCK = /^(hawk|recirc|related|newsletter|author|byline|sidebar|promo|sponsor|advert|affiliate|comments?|trending|recommended|popular-box|deal-widget|deals|more-from|read-?more)([-_]|$)/i;

/** Tira do HTML os blocos acima, com tudo o que há dentro. Roda ANTES do Readability, que apaga as classes. */
export function stripJunkBlocks(html: string): string {
  const cuts: [number, number][] = [];
  let open: { tag: string; start: number; depth: number } | null = null;
  for (const m of html.matchAll(/<(\/?)(div|aside|section|figure|ul)\b([^>]*)>/gi)) {
    const [whole, close, name, attrs] = m;
    const tag = name.toLowerCase();
    if (open) {
      if (tag !== open.tag) continue;
      open.depth += close ? -1 : 1;
      if (open.depth === 0) {
        const end = m.index + whole.length;
        // Segurança: um bloco que é quase a página inteira é o invólucro dela (ex.: "sidebar-layout"), não lixo.
        if (end - open.start < html.length * 0.5) cuts.push([open.start, end]);
        open = null;
      }
    } else if (!close) {
      const names = [...attrs.matchAll(/(?<![\w-])(?:class|id)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)].flatMap((a) => (a[1] ?? a[2] ?? "").split(/\s+/)).filter(Boolean);
      if (/\bdata-mrf-recirculation\b/i.test(attrs) || names.some((n) => JUNK_BLOCK.test(n))) open = { tag, start: m.index, depth: 1 };
    }
  }
  let out = "";
  let from = 0;
  for (const [a, b] of cuts) {
    out += html.slice(from, a) + " ";
    from = b;
  }
  return out + html.slice(from);
}

/** O `div` do corpo do texto, quando o site o marca. Depois dele vêm os "mais lidos". */
export function articleBody(html: string): string | null {
  const start = html.search(/<div\b[^>]*\bid=["']article-body["']/i);
  if (start < 0) return null;
  let depth = 0;
  for (const m of html.slice(start).matchAll(/<(\/?)div\b[^>]*>/gi)) {
    depth += m[1] ? -1 : 1;
    if (depth === 0) return html.slice(start, start + m.index + m[0].length);
  }
  return null;
}

const YT_ONE = [
  /(?:https?:)?\/\/(?:www\.|m\.)?youtube(?:-nocookie)?\.com\/embed\/([A-Za-z0-9_-]{11})/i,
  /(?:https?:)?\/\/(?:www\.|m\.)?youtube\.com\/watch\?[^"'\s<>]*v=([A-Za-z0-9_-]{11})/i,
  /(?:https?:)?\/\/youtu\.be\/([A-Za-z0-9_-]{11})/i,
  /(?:https?:)?\/\/(?:www\.|m\.)?youtube\.com\/shorts\/([A-Za-z0-9_-]{11})/i,
  /(?:https?:)?\/\/(?:www\.|m\.)?youtube\.com\/v\/([A-Za-z0-9_-]{11})/i,
];

// Peças do site e foto de quem escreveu. Palavras inteiras do endereço: "iconic-scene.jpg" e "Avatar-The-Last-Airbender.jpg" são da matéria.
const NOT_ARTICLE_IMAGE = /(?:^|[\/_.-])(?:sprites?|icons?|logo|placeholder|1x1|pixel)(?=[\/_.\-?\d]|$)|author|byline|headshot|mugshot|gravatar|\/avatars?\/|(?:[\/_-])avatar[-_]?\d*\.\w+(?:[?#]|$)/i;

/** Trailer, vídeos extras e imagens do corpo de uma página já lida (sem rede). */
export function extractMedia(opts: { html?: string; rawHtml?: string; links?: string[]; candidateVideo?: string | null; excludeImage?: string | null; imageLimit?: number }): ExtractedMedia {
  const out: ExtractedMedia = { images: [], videos: [] };
  const hay = `${opts.html ?? ""}\n${opts.rawHtml ?? ""}\n${(opts.links ?? []).join("\n")}`;
  const limit = Math.max(1, opts.imageLimit ?? 3);

  if (opts.candidateVideo) out.trailer = opts.candidateVideo;
  else {
    const yt = YT_ONE.map((re) => hay.match(re)?.[1]).find(Boolean);
    if (yt) out.trailer = `https://www.youtube.com/embed/${yt}`;
    else {
      const vm = hay.match(/(?:https?:)?\/\/(?:player\.)?vimeo\.com\/(?:video\/)?(\d+)/i);
      if (vm) out.trailer = `https://player.vimeo.com/video/${vm[1]}`;
    }
  }

  const trailerId = out.trailer?.match(/embed\/([A-Za-z0-9_-]{11})/)?.[1];
  const ids = new Set<string>();
  for (const re of YT_ONE.slice(0, 4)) for (const m of hay.matchAll(new RegExp(re.source, "gi"))) ids.add(m[1]);
  for (const id of ids) {
    if (id === trailerId) continue;
    out.videos.push(`https://www.youtube.com/embed/${id}`);
    if (out.videos.length >= 3) break;
  }

  const seen = new Set<string>();
  if (opts.excludeImage) seen.add(opts.excludeImage);
  for (const m of (opts.html ?? "").matchAll(/<img[^>]+src=["']([^"']+)["'][^>]*>/gi)) {
    const u = m[1];
    if (!u || seen.has(u) || !/^https?:/i.test(u)) continue;
    if (NOT_ARTICLE_IMAGE.test(u) || isEmojiUrl(u)) continue;
    if (/\b(?:alt|class)=["'][^"']*(author|byline)|\bclass=["'][^"']*avatar/i.test(m[0])) continue; // foto de quem escreveu
    seen.add(u);
    out.images.push(u);
    if (out.images.length >= limit) break;
  }
  return out;
}

/** Largura e altura lidas dos primeiros bytes de uma imagem (PNG, JPEG, GIF, WebP). */
export function imageSizeFromBytes(buf: Uint8Array): { w: number; h: number } | null {
  if (buf.length < 24) return null;
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
    return { w: dv.getUint32(16), h: dv.getUint32(20) };
  }
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46) return { w: buf[6] | (buf[7] << 8), h: buf[8] | (buf[9] << 8) };
  if (buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 && buf[8] === 0x57 && buf[9] === 0x45) {
    const fourcc = String.fromCharCode(buf[12], buf[13], buf[14], buf[15]);
    if (fourcc === "VP8 ") return { w: (buf[26] | (buf[27] << 8)) & 0x3fff, h: (buf[28] | (buf[29] << 8)) & 0x3fff };
    if (fourcc === "VP8L") {
      const [b0, b1, b2, b3] = [buf[21], buf[22], buf[23], buf[24]];
      return { w: 1 + (((b1 & 0x3f) << 8) | b0), h: 1 + (((b3 & 0xf) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6)) };
    }
    if (fourcc === "VP8X") return { w: 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16)), h: 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16)) };
  }
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i < buf.length - 9) {
      if (buf[i] !== 0xff) {
        i++;
        continue;
      }
      const marker = buf[i + 1];
      i += 2;
      if (marker === 0xd8 || marker === 0xd9) continue;
      const len = (buf[i] << 8) | buf[i + 1];
      if ((marker >= 0xc0 && marker <= 0xc3) || (marker >= 0xc5 && marker <= 0xc7) || (marker >= 0xc9 && marker <= 0xcb) || (marker >= 0xcd && marker <= 0xcf)) {
        return { h: (buf[i + 3] << 8) | buf[i + 4], w: (buf[i + 5] << 8) | buf[i + 6] };
      }
      i += len;
    }
  }
  return null;
}

/** Endereço da imagem original quando a URL é uma miniatura do WordPress (`foto-1024x576.png` → `foto.png`); senão, null. */
export function wordpressOriginalUrl(url: string): string | null {
  const m = /^([^?#]+)-\d{2,4}x\d{2,4}(\.(?:jpe?g|png|webp|avif))([?#].*)?$/i.exec(url);
  return m ? m[1] + m[2] : null;
}

/** A original só substitui a miniatura se for maior e tiver a mesma proporção (senão pode ser outra imagem ou outro recorte). */
export function isLargerSameImage(thumb: { w: number; h: number }, original: { w: number; h: number }): boolean {
  return original.w > thumb.w && Math.abs(original.w / original.h / (thumb.w / thumb.h) - 1) < 0.02;
}

/** Distância (0 a 64) entre duas impressões digitais de imagem; até 6 é a mesma figura em outro tamanho ou compressão. */
export function hashDistance(a: bigint, b: bigint): number {
  let x = a ^ b;
  let n = 0;
  for (; x; x &= x - 1n) n++;
  return n;
}
export const SAME_IMAGE_MAX_DISTANCE = 6;

/** Capa: a primeira com ≥ 1200 px de largura; senão a primeira que passou. */
export function pickCover<T extends { w: number }>(probed: T[]): T | undefined {
  return probed.find((p) => p.w >= COVER_MIN_W) ?? probed[0];
}
