// Rosto do boneco do QG: pixels 16 × 16 (cada um com 2,5 cm) numa textura sem filtro, num plano na frente da cabeça
// cúbica. Os 6 olhos, 4 sobrancelhas, 5 bocas, bochecha e cor dos olhos do provador viram "blocos" desenhados.
// Duas texturas por visual: olhos abertos e fechados (piscar/dormir). docs/plano-quarto-visual-qg.md, "Rosto".
import { type BufferGeometry, CanvasTexture, NearestFilter, PlaneGeometry, SRGBColorSpace } from "three";
import { CABECA, type Look } from "~/lib/mundo/avatar";
import { desenharRosto, N } from "~/lib/mundo/rosto-pixels";

const cache = new Map<string, CanvasTexture>();

/** Textura do rosto (olhos abertos ou fechados) para um visual. Transparente fora dos pixels. */
export function texturaRosto(base: Look["base"], fechado: boolean): CanvasTexture {
  const chave = `${JSON.stringify(base)}:${fechado}`;
  const ja = cache.get(chave);
  if (ja) return ja;
  const c = document.createElement("canvas");
  c.width = N;
  c.height = N;
  const x = c.getContext("2d")!;
  desenharRosto(x, base, fechado);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.magFilter = NearestFilter;
  t.minFilter = NearestFilter;
  t.generateMipmaps = false;
  if (cache.size > 60) cache.clear();
  cache.set(chave, t);
  return t;
}

let plano: BufferGeometry | undefined;

/** Plano do rosto: do tamanho da frente da cabeça, colado nela (o boneco olha para +z). */
export function geometriaRosto(): BufferGeometry {
  if (plano) return plano;
  const g = new PlaneGeometry(CABECA.lado, CABECA.lado);
  g.translate(CABECA.centro[0], CABECA.centro[1], CABECA.centro[2] + CABECA.lado / 2 + 0.0015);
  plano = g;
  return g;
}
