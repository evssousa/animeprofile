// O rosto do boneco em pixels 16 × 16: olhos, sobrancelhas, boca e bochecha desenhados num canvas comum. Sem three de propósito:
// o provador usa o mesmo desenho nas miniaturas das opções.
import { DESLOCA_ROSTO, type Look, type Marca } from "./avatar";

/** Lado do rosto em pixels. */
export const N = 16;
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

/** Desenho em linhas de texto a partir de (linha, coluna); caracteres fora de `cores` ficam transparentes. */
function desenho(x: Ctx, linha: number, coluna: number, linhas: string[], cores: Record<string, string>) {
  linhas.forEach((l, i) => [...l].forEach((ch, j) => cores[ch] && pixel(x, linha + i, coluna + j, cores[ch])));
}
/** O mesmo desenho nos dois olhos: o da direita sai espelhado e com a segunda cor. */
function nosDois(x: Ctx, linha: number, coluna: number, linhas: string[], cor: string, cor2: string) {
  const cores = (c: string) => ({ e: ESCURO, w: "#ffffff", o: c, s: escurecer(c, 0.7) });
  desenho(x, linha, coluna, linhas, cores(cor));
  desenho(x, linha, N - coluna - linhas[0].length, linhas.map((l) => [...l].reverse().join("")), cores(cor2));
}

const OLHO_E = [4, 5];
const OLHO_D = [10, 11];
const AMBOS = [...OLHO_E, ...OLHO_D];

function escurecer(hex: string, k: number): string {
  return `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("")}`;
}

function olhos(x: Ctx, tipo: Look["base"]["olhos"], cor: string, cor2: string, fechado: boolean) {
  const de = (coluna: number) => (coluna > 7 ? cor2 : cor);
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
      for (const l of [7, 8]) for (const c of AMBOS) pixel(x, l, c, de(c));
      break;
    case "brilhante":
      for (const l of [6, 7, 8]) for (const c of AMBOS) pixel(x, l, c, de(c));
      pixel(x, 6, 4, "#ffffff");
      pixel(x, 6, 10, "#ffffff");
      break;
    case "gato":
      for (const l of [6, 7, 8]) for (const c of AMBOS) pixel(x, l, c, c === 5 || c === 10 ? ESCURO : de(c));
      break;
    case "sonolento":
      for (const c of AMBOS) {
        pixel(x, 7, c, ESCURO);
        pixel(x, 8, c, de(c));
      }
      break;
    case "decidido":
      for (const c of AMBOS) {
        pixel(x, 6, c, ESCURO);
        pixel(x, 7, c, de(c));
        pixel(x, 8, c, de(c));
      }
      break;
    case "grande":
      nosDois(x, 6, 3, ["eeee", "ewoe", "eooe", "esse", ".ww."], cor, cor2);
      break;
    case "cilios":
      nosDois(x, 6, 2, ["e....", ".eeee", "e.woo", "..oos"], cor, cor2);
      break;
    case "afiado":
      nosDois(x, 6, 2, ["ee...", ".eeee", "..wos"], cor, cor2);
      break;
    case "piscadinha":
      desenho(x, 6, 4, ["wo", "oo", "oo"], { w: "#ffffff", o: cor });
      desenho(x, 7, 9, [".ee.", "e..e"], { e: ESCURO });
      break;
    case "estrela":
      nosDois(x, 6, 2, ["..o..", "ooooo", ".ooo.", ".o.o."], cor, cor2);
      break;
    case "coracao":
      nosDois(x, 6, 2, ["oo.oo", "owooo", ".ooo.", "..o.."], cor, cor2);
      break;
    case "tonto":
      nosDois(x, 6, 2, ["e...e", ".e.e.", "..e..", ".e.e.", "e...e"], cor, cor2);
      break;
    case "vazio":
      nosDois(x, 6, 3, ["eeee", "wwww", ".ww."], cor, cor2);
      break;
  }
}

function sobrancelhas(x: Ctx, tipo: Look["base"]["sobrancelha"], corCabelo: string) {
  if (tipo === "nenhuma") return;
  const cor = escurecer(corCabelo, 0.9);
  if (tipo === "grossa" || tipo === "fina" || tipo === "desconfiada") {
    const [e, d] = tipo === "grossa" ? [["eeee", "eeee"], ["eeee", "eeee"]] : tipo === "fina" ? [["", ".ee."], ["", ".ee."]] : [[".eee", "e..."], ["", "eee."]];
    desenho(x, 3, 3, e, { e: cor });
    desenho(x, 3, 9, d, { e: cor });
    return;
  }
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
    case "sorrisao":
      desenho(x, 10, 5, ["bbbbbb", "bwwwwb", ".bbbb."], { b: BOCA, w: "#ffffff" });
      break;
    case "lingua":
      desenho(x, 11, 5, ["b....b", ".bbbb.", "...ll."], { b: BOCA, l: LINGUA });
      break;
    case "dentinho":
      desenho(x, 11, 5, ["bbbbbb", ".w...."], { b: BOCA, w: "#ffffff" });
      break;
    case "triste":
      desenho(x, 11, 5, [".bbbb.", "b....b"], { b: BOCA });
      break;
    case "ondulada":
      desenho(x, 11, 5, [".b.b.b", "b.b.b."], { b: BOCA });
      break;
  }
}

/** Marcas por cima do rosto, longe dos olhos para nenhuma combinação se cobrir. */
function marca(x: Ctx, tipo: Marca, base: Look["base"]) {
  const pele = escurecer(base.pele, 0.72);
  switch (tipo) {
    case "sardas":
      for (const [l, c] of [[10, 2], [11, 3], [10, 4], [10, 11], [11, 12], [10, 13]] as const) pixel(x, l, c, pele);
      break;
    case "pinta":
      pixel(x, 9, 12, ESCURO);
      break;
    case "cicatriz":
      desenho(x, 3, 12, ["r..", "r..", ".r.", ".r.", ".r.", ".r.", "..r", "..r"], { r: "#c4625a" });
      break;
    case "curativo":
      desenho(x, 9, 6, ["bbbb", "bccb"], { b: "#f6e1c4", c: "#d9a878" });
      break;
    case "lagrima":
      desenho(x, 9, 4, ["a.", "aa", "aa"], { a: "#6cc4f0" });
      break;
    case "bigodes":
      desenho(x, 9, 0, ["ee.", "...", "ee."], { e: ESCURO });
      desenho(x, 9, 13, [".ee", "...", ".ee"], { e: ESCURO });
      break;
    case "pintura":
      desenho(x, 10, 1, ["rrr", "...", "rrr"], { r: "#c2352b" });
      desenho(x, 10, 12, ["rrr", "...", "rrr"], { r: "#c2352b" });
      break;
    case "coracao":
      desenho(x, 9, 1, ["r.r", "rrr", ".r."], { r: "#e75480" });
      break;
    case "estrela":
      desenho(x, 9, 12, [".y.", "yyy", ".y."], { y: "#ffc93c" });
      break;
  }
}

/** Desenha o rosto inteiro (transparente fora dos pixels). */
export function desenharRosto(x: Ctx, base: Look["base"], fechado = false) {
  x.clearRect(0, 0, N, N);
  if (base.bochecha) for (const col of [2, 3, 12, 13]) pixel(x, 10, col, BOCHECHA);
  for (const m of base.marcas ?? []) marca(x, m, base);
  olhos(x, base.olhos, base.corOlhos, base.corOlhos2 ?? base.corOlhos, fechado);
  sobrancelhas(x, base.sobrancelha, base.corCabelo);
  boca(x, base.boca);
}
