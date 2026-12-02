// Rosto do boneco do QG: pixels 16 × 16 (cada um com 2,5 cm) numa textura sem filtro, num plano na frente da cabeça
// cúbica. Os 6 olhos, 4 sobrancelhas, 5 bocas, bochecha e cor dos olhos do provador viram "blocos" desenhados.
// Duas texturas por visual: olhos abertos e fechados (piscar/dormir). docs/plano-quarto-visual-qg.md, "Rosto".
import { type BufferGeometry, CanvasTexture, Color, NearestFilter, PlaneGeometry, SRGBColorSpace } from "three";
import { CABECA, DESLOCA_ROSTO, type Look } from "~/lib/mundo/avatar";

const N = 16;
const ESCURO = "#1c2236";
const BOCA = "#5a2a32";
const BOCA_ABERTA = "#7a2a3a";
const LINGUA = "#e8798a";
const BOCHECHA = "rgba(244,154,154,0.8)";

type Ctx = CanvasRenderingContext2D;

/** Pinta um pixel (linha, coluna), linhas de cima para baixo e colunas da esquerda para a direita de quem olha. */
function pixel(x: Ctx, linha: number, coluna: number, cor: string) {
  x.fillStyle = cor;
  x.fillRect(coluna, linha + DESLOCA_ROSTO, 1, 1);
}

const OLHO_E = [4, 5];
const OLHO_D = [10, 11];
const AMBOS = [...OLHO_E, ...OLHO_D];

function escurecer(hex: string, k: number): string {
  const c = new Color(hex);
  c.multiplyScalar(k);
  return `#${c.getHexString()}`;
}

function olhos(x: Ctx, tipo: Look["base"]["olhos"], cor: string, fechado: boolean) {
  if (tipo === "simples") {
    // dois olhos escuros de 1,5 cubo × 3 (3 × 6 pixels), nos cubos 1-2 e 5-6 dos 8 do rosto, como o boneco da referência;
    // fechado, uma linha de 4 × 1 pixels
    for (const c of [3, 4, 5, 10, 11, 12]) for (const l of fechado ? [9] : [7, 8, 9, 10, 11, 12]) pixel(x, l - DESLOCA_ROSTO, c, ESCURO);
    return;
  }
  if (tipo === "feliz") {
    // ^ ^ (também com o olho "fechado")
    for (const [l, c] of [[8, 3], [7, 4], [8, 5], [8, 10], [7, 11], [8, 12]] as const) pixel(x, l, c, ESCURO);
    return;
  }
  if (fechado) {
    for (const c of AMBOS) pixel(x, 8, c, ESCURO);
    return;
  }
  switch (tipo) {
    case "redondo":
      for (const l of [7, 8]) for (const c of AMBOS) pixel(x, l, c, cor);
      break;
    case "brilhante":
      for (const l of [6, 7, 8]) for (const c of AMBOS) pixel(x, l, c, cor);
      pixel(x, 6, 4, "#ffffff");
      pixel(x, 6, 10, "#ffffff");
      break;
    case "gato":
      for (const l of [6, 7, 8]) for (const c of AMBOS) pixel(x, l, c, c === 5 || c === 10 ? ESCURO : cor);
      break;
    case "sonolento":
      for (const c of AMBOS) {
        pixel(x, 7, c, ESCURO);
        pixel(x, 8, c, cor);
      }
      break;
    case "decidido":
      for (const c of AMBOS) {
        pixel(x, 6, c, ESCURO);
        pixel(x, 7, c, cor);
        pixel(x, 8, c, cor);
      }
      break;
  }
}

function sobrancelhas(x: Ctx, tipo: Look["base"]["sobrancelha"], corCabelo: string) {
  if (tipo === "nenhuma") return;
  const cor = escurecer(corCabelo, 0.8);
  const pts: [number, number][] =
    tipo === "alta"
      ? [[4, 3], [4, 4], [4, 5], [4, 10], [4, 11], [4, 12]]
      : tipo === "brava"
        ? [[4, 3], [4, 4], [5, 5], [5, 10], [4, 11], [4, 12]]
        : tipo === "triste"
          ? [[5, 3], [5, 4], [4, 5], [4, 10], [5, 11], [5, 12]]
          : [[5, 3], [5, 4], [5, 5], [5, 10], [5, 11], [5, 12]];
  for (const [l, c] of pts) pixel(x, l, c, cor);
}

function boca(x: Ctx, tipo: Look["base"]["boca"]) {
  switch (tipo) {
    case "nenhuma":
      break;
    case "sorriso":
      for (const c of [6, 7, 8, 9]) pixel(x, 12, c, BOCA);
      pixel(x, 11, 5, BOCA);
      pixel(x, 11, 10, BOCA);
      break;
    case "aberta":
      for (const l of [11, 12]) for (const c of [6, 7, 8, 9]) pixel(x, l, c, BOCA_ABERTA);
      pixel(x, 12, 7, LINGUA);
      pixel(x, 12, 8, LINGUA);
      break;
    case "gatinho":
      for (const c of [5, 7, 8, 10]) pixel(x, 11, c, BOCA);
      pixel(x, 12, 6, BOCA);
      pixel(x, 12, 9, BOCA);
      break;
    case "reta":
      for (const c of [6, 7, 8, 9]) pixel(x, 12, c, BOCA);
      break;
    case "surpresa":
      for (const l of [11, 12]) for (const c of [7, 8]) pixel(x, l, c, BOCA_ABERTA);
      break;
  }
}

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
  // luz e sombra suaves na pele (sem bordas duras): sombra do cabelo na testa, bochechas rosadas e sombra do queixo
  x.fillStyle = "rgba(110,60,45,0.12)";
  x.fillRect(0, 4 + DESLOCA_ROSTO, N, 3);
  x.fillStyle = "rgba(255,150,130,0.16)";
  for (const col of [2, 3, 12, 13]) x.fillRect(col, 10 + DESLOCA_ROSTO, 1, 2);
  x.fillStyle = "rgba(110,60,45,0.14)";
  x.fillRect(0, N - 1, N, 1);
  if (base.bochecha)
    for (const col of [2, 3, 12, 13]) pixel(x, 10, col, BOCHECHA);
  olhos(x, base.olhos, base.corOlhos, fechado);
  sobrancelhas(x, base.sobrancelha, base.corCabelo);
  boca(x, base.boca);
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
