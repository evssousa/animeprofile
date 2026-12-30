// Encaixe da foto e da capa: que pedaço da imagem aparece. Tudo em frações (0 a 1), então vale para qualquer tamanho de tela.
export const PROPORCAO = { avatar: 1, capa: 16 / 5 } as const;
export const ZOOM_MAX = 4;
/** No celular a capa é mais estreita: aparece só esta fatia do meio (390 por 196 px dentro de 16 por 5). */
export const MEIO_DA_CAPA = 2 / PROPORCAO.capa;

/** `cx` e `cy`: o ponto da imagem que fica no centro da moldura. */
export type Encaixe = { zoom: number; cx: number; cy: number };
export type Corte = { x: number; y: number; w: number; h: number };
export const MEIO: Encaixe = { zoom: 1, cx: 0.5, cy: 0.5 };

const entre = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));

/** O pedaço visível, sempre dentro da imagem. `forma`: largura dividida pela altura da imagem. */
export function corteDe(e: Encaixe, forma: number, proporcao: number): Corte {
  const zoom = entre(e.zoom, 1, ZOOM_MAX);
  const w = Math.min(1, proporcao / forma) / zoom;
  const h = Math.min(1, forma / proporcao) / zoom;
  return { x: entre(e.cx - w / 2, 0, 1 - w), y: entre(e.cy - h / 2, 0, 1 - h), w, h };
}

/** Prende o centro onde ele cabe, para o próximo arrasto responder na hora. */
export function prender(e: Encaixe, forma: number, proporcao: number): Encaixe {
  const c = corteDe(e, forma, proporcao);
  return { zoom: entre(e.zoom, 1, ZOOM_MAX), cx: c.x + c.w / 2, cy: c.y + c.h / 2 };
}

export const textoDoCorte = (c: Corte) => [c.x, c.y, c.w, c.h].map((n) => n.toFixed(5)).join(",");

/** O que chegou do navegador. null: não é um corte válido. */
export function lerCorte(bruto: unknown): Corte | null {
  if (typeof bruto !== "string") return null;
  const n = bruto.split(",").map((p) => (p.trim() ? Number(p) : NaN));
  if (n.length !== 4 || n.some((v) => !Number.isFinite(v))) return null;
  const [x, y, w, h] = n as [number, number, number, number];
  if (x < 0 || y < 0 || w <= 0 || h <= 0 || x + w > 1.001 || y + h > 1.001) return null;
  return { x, y, w, h };
}

/** Em pontos da imagem, sem passar da borda. */
export function emPixels(c: Corte, largura: number, altura: number) {
  const left = Math.min(largura - 1, Math.round(c.x * largura));
  const top = Math.min(altura - 1, Math.round(c.y * altura));
  return { left, top, width: entre(Math.round(c.w * largura), 1, largura - left), height: entre(Math.round(c.h * altura), 1, altura - top) };
}
