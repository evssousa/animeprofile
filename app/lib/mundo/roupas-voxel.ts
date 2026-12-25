// Roupas, cabelos e acessórios do kit, na grade de cubos grandes de 5 cm da referência do dono (cabeça de 8 cubos, tronco 9, pernas 11).
// Cada peça é uma grade de cubos presa a um osso. Tudo por código e determinístico (o "Atualizar kit" compara o texto).
// As cores são nomeadas (cor1, cor2, cor3, cabelo): a variante e o boneco escolhem o tom final. docs/plano-quarto-voxel-chibi.md.
import { V } from "./avatar";
import type { Osso, Parte } from "./modelo";
import { caixa, estampar, grade, parteVoxel, poe, receita, type Grade, type Paleta, type Receita } from "./voxel";

type V3 = [number, number, number];
/** Índice da paleta de uma cor num tom (cria se não existir). */
type K = (cor: string, tom?: number) => number;

function paleta(): { pal: Paleta; k: K } {
  const pal: Paleta = [];
  const k: K = (c, t = 0) => {
    const j = pal.findIndex((p) => p.c === c && p.t === t);
    if (j >= 0) return j + 1;
    if (pal.length >= 8) throw new Error(`roupas-voxel: paleta cheia (${c})`);
    pal.push({ c, t });
    return pal.length;
  };
  return { pal, k };
}

type Opcoes = {
  osso: Osso;
  /** Nome único da peça na roupa (semente dos tons). */
  id: string;
  n: V3;
  centro: V3;
  cor: string;
  rec?: Receita;
  /** Formato: recorta ou acrescenta cubos da cor base, antes dos tons. */
  forma?: (g: Grade, k: K) => void;
  /** Detalhes de outras cores, depois dos tons (não recebem tom). */
  detalhe?: (g: Grade, k: K) => void;
  /** Altura do cubo, se diferente da largura (ombros 25% mais altos). */
  ty?: number;
};

/** Uma parte de cubos: caixa cheia da cor base, `forma`, tons da receita, `detalhe`. */
export function pecaDeRoupa(o: Opcoes): Parte {
  const { pal, k } = paleta();
  const g = grade(...o.n);
  const base = k(o.cor, 0);
  caixa(g, 0, 0, 0, o.n[0], o.n[1], o.n[2], base);
  o.forma?.(g, k);
  receita(g, o.rec ?? "tecido", o.id, base, { 0: base, [-1]: k(o.cor, -1), 1: k(o.cor, 1) });
  o.detalhe?.(g, k);
  return parteVoxel(g, { t: V, ...(o.ty ? { ty: o.ty } : {}), centro: o.centro, pal, osso: o.osso });
}

/** Pernas do corpo ficam dentro da largura do tronco (centros em ±0,1 m, 1 cubo de vão). A perna da roupa e o calçado (4 cubos) ficam
 * centrados na perna: vão de 0 a 0,2 m, com a lateral de fora alinhada à do tronco da roupa (8 cubos, ±0,2 m) e os dois lados
 * encostados no meio. Antes saíam 1/2 cubo (calça) e 1/4 (calçado) para fora e passavam do tronco (pedido do dono, 2026-12-11). */
const FOLGA_LADO: Record<"braco" | "perna" | "pe", number> = { braco: 0, perna: 0, pe: 0 };
export const dois = (osso: "braco" | "perna" | "pe", f: (lado: Osso) => Parte): Parte[] =>
  ([1, -1] as const).map((s) => {
    const p = f(`${osso}_${s === 1 ? "e" : "d"}` as Osso);
    return FOLGA_LADO[osso] ? { ...p, p: [p.p[0] + s * FOLGA_LADO[osso], p.p[1], p.p[2]] as [number, number, number] } : p;
  });

// ---------- moldes: a forma do corpo com folga de meio cubo ----------

/** Tronco da roupa: 8 × (9 + extra) × 5 (corpo 7 × 9 × 4); `extra` sobe a grade para capuz, gola alta etc. */
export function troncoDe(slug: string, cor: string, o: { extra?: number; baixo?: number; rec?: Receita; forma?: Opcoes["forma"]; detalhe?: Opcoes["detalhe"] } = {}): Parte {
  const extra = o.extra ?? 0;
  const baixo = o.baixo ?? 0; // cubos além do quadril (jaqueta que passa do cós)
  const N = 9 + extra + baixo;
  const ty = (V * (N + 0.25)) / N; // ombros 25% de um cubo mais altos; a base e os braços ficam onde estão
  return pecaDeRoupa({ osso: "tronco", id: `${slug}:tronco`, n: [8, N, 5], ty, centro: [0, (N * ty) / 2 - baixo * V, 0], cor, rec: o.rec, forma: o.forma, detalhe: o.detalhe });
}

/** Mangas (4 de largura, 5 de fundo; curta 3 de altura, comprida 9: até o pulso; `larga` = 5 de largura). */
export function mangas(slug: string, cor: string, comprida: boolean, detalhe?: Opcoes["detalhe"], larga = false): Parte[] {
  const alt = comprida ? 9 : 3;
  const ty = (V * (alt + 0.25)) / alt; // o topo sobe 25% de um cubo, junto com o ombro do tronco; o resto fica onde está
  return dois("braco", (osso) => pecaDeRoupa({ osso, id: `${slug}:manga`, n: [larga ? 5 : 4, alt, 5], ty, centro: [0, V - alt * V + (alt * ty) / 2, 0], cor, detalhe }));
}

/** Pernas (4 × comprimento × 5; as compridas têm 4 de fundo para não brigar com a barra da jaqueta); `comprimento` em cubos (2 = coxa, 7 = até o tornozelo). */
export function pernas(slug: string, cor: string, comprimento: number, detalhe?: Opcoes["detalhe"]): Parte[] {
  return dois("perna", (osso) => pecaDeRoupa({ osso, id: `${slug}:perna`, n: [4, comprimento, comprimento >= 7 ? 4 : 5], centro: [0, -(comprimento * V) / 2, 0], cor, detalhe }));
}

/** Cós (7 × 1 × 4, menor que o tronco da roupa para não aparecer por baixo da jaqueta) no quadril. */
export function cos(slug: string, cor: string): Parte {
  return pecaDeRoupa({ osso: "quadril", id: `${slug}:cos`, n: [7, 1, 4], centro: [0, V / 2, 0], cor, rec: "liso" });
}

/** Pé de calçado: 4 × 4 × 6 (maior que a perna, com borda também no lado de dentro), sola de 1 cubo embaixo. */
export function pes(slug: string, cor: string, o: { rec?: Receita; forma?: Opcoes["forma"]; detalhe?: Opcoes["detalhe"] } = {}): Parte[] {
  return dois("pe", (osso) => pecaDeRoupa({ osso, id: `${slug}:pe`, n: [4, 4, 6], centro: [0, -0.1, 0.05], cor, ...o }));
}

/** Pedaço da bota em meios cubos (9 de largura), centrado na perna: 1/4 de cubo maior que a calça de cada lado, para cobri-la. */
function botaDe(osso: Osso, id: string, n: V3, y: number, z: number, detalhe: Opcoes["detalhe"]): Parte {
  const { pal, k } = paleta();
  const g = grade(...n);
  const base = k("cor1");
  caixa(g, 0, 0, 0, n[0], n[1], n[2], base);
  receita(g, "tecido", id, base, { 0: base, [-1]: k("cor1", -1), 1: k("cor1", 1) });
  detalhe?.(g, k);
  return parteVoxel(g, { t: V / 2, centro: [0, y, z], pal, osso });
}

// ---------- cabeça: cabelo e acessórios ----------

/** Pincel em coordenadas da cabeça (cubos: x 0 a 7 da esquerda para a direita de quem olha, y 0 a 7 de baixo para cima, z 0 a 7 de trás
 * para a frente; pode sair para fora, até os limites da grade). */
type Pincel = {
  c: (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, cor?: string) => void;
  p: (x: number, y: number, z: number, cor?: string | null) => void;
};

/** Limites da grade das peças da cabeça (em coordenadas da cabeça): sobra para chapéu, laços e pontas. */
const LIM = [-4, 12, -4, 18, -5, 12] as const;

/** Grade sobre a cabeça; `base0` é a cor da maioria dos cubos (o cabelo, ou cor1 nos acessórios). */
export function cabeca(slug: string, pinta: (h: Pincel) => void, base0 = "cabelo", rec: Receita = "cabelo"): Parte {
  const [x0, x1, y0, y1, z0, z1] = LIM;
  const { pal, k } = paleta();
  const g = grade(x1 - x0, y1 - y0, z1 - z0);
  const base = k(base0, 0);
  const idx = (cor?: string | null) => (cor === undefined ? base : cor === null ? 0 : k(cor, 0));
  const h: Pincel = {
    c: (a, b, c2, d, e, f, cor) => caixa(g, a - x0, b - y0, c2 - z0, d - x0, e - y0, f - z0, idx(cor)),
    p: (x, y, z, cor) => poe(g, x - x0, y - y0, z - z0, idx(cor)),
  };
  pinta(h);
  // os tons só nos cubos da cor base; as outras cores (prendedores, hashis) ficam lisas
  receita(g, rec, `${slug}:${base0}`, base, { 0: base, [-1]: k(base0, -1), 1: k(base0, 1) });
  const centro: V3 = [((x0 + x1) / 2 - 4) * V, 0.2 + ((y0 + y1) / 2 - 4) * V, ((z0 + z1) / 2 - 4) * V];
  return parteVoxel(g, { t: V, centro, pal, osso: "cabeca" });
}

type Base = { topo?: number; nuca?: number; esq?: number; dir?: number; franja?: "dentes" | "reta" | "nenhuma" };

/** Cabelo base: bloco do alto (`topo` cubos acima da cabeça), nuca, laterais (de y `esq`/`dir` para cima) e franja. */
export function cabelo(h: Pincel, o: Base = {}) {
  const t = o.topo ?? 3;
  h.c(-1, 7, -1, 9, 6 + t, 9); // miolo: 1 cubo maior que a cabeça em volta e 1 de beiral na frente
  h.c(0, 6 + t, 0, 8, 8 + t, 9); // laje de cima, recuada 1 cubo (degrau)
  h.c(-1, 1, -1, 9, 7, 0); // nuca (sobe até o miolo, sem vão)
  h.c(-1, o.esq ?? 2, -1, 0, 6, 5); // desce atrás da orelha
  h.c(8, o.dir ?? 4, -1, 9, 6, 5);
  h.c(-1, 6, -1, 0, 7, 8); // têmporas
  h.c(8, 6, -1, 9, 7, 8);
  if (o.franja === "reta") h.c(0, 6, 8, 8, 8, 9);
  else if (o.franja !== "nenhuma") {
    h.c(-1, 6, 8, 3, 7, 9); // franja do lado esquerdo
    h.c(3, 5, 8, 8, 7, 10); // mecha grossa da direita, 1 cubo à frente
    h.c(3, 4, 8, 4, 5, 9); // dente (entre os olhos)
  }
}

export const CABELOS: Record<string, Parte[]> = {
  "cabelo-curto-espetado": [
    cabeca("cabelo-curto-espetado", (h) => {
      cabelo(h, { topo: 2 });
      h.c(3, 9, 3, 5, 11, 5); // espetos: um alto no meio e quatro baixos
      for (const [x, z] of [[1, 1], [5, 1], [1, 5], [5, 5]]) h.c(x, 9, z, x + 2, 10, z + 2);
    }),
  ],
  "cabelo-longo-liso": [
    cabeca("cabelo-longo-liso", (h) => {
      cabelo(h, { franja: "reta", esq: 0, dir: 0 });
      h.c(0, -3, -1, 8, 2, 0); // cai pelas costas até o ombro
      h.c(-1, 0, 5, 0, 8, 6); // mechas na frente das orelhas
      h.c(8, 0, 5, 9, 8, 6);
    }),
  ],
  "cabelo-maria-chiquinha": [
    cabeca("cabelo-maria-chiquinha", (h) => {
      cabelo(h);
      h.c(-3, 1, 0, -1, 5, 3); // rabos nos lados
      h.c(9, 1, 0, 11, 5, 3);
      h.c(-3, 5, 0, -1, 6, 3, "cor1"); // prendedores
      h.c(9, 5, 0, 11, 6, 3, "cor1");
    }),
  ],
  "cabelo-coque-hashi": [
    cabeca("cabelo-coque-hashi", (h) => {
      cabelo(h);
      h.c(2, 10, 0, 6, 13, 3); // coque
      h.c(1, 11, -3, 2, 12, 5, "cor1"); // dois hashis atravessados
      h.c(6, 11, -3, 7, 12, 5, "cor1");
    }),
  ],
  "cabelo-franja-reta": [
    cabeca("cabelo-franja-reta", (h) => {
      cabelo(h, { franja: "reta", nuca: -1, esq: 1, dir: 1 });
    }),
  ],
  "cabelo-rabo-de-cavalo": [
    cabeca("cabelo-rabo-de-cavalo", (h) => {
      cabelo(h);
      h.c(2, 6, -3, 6, 9, -1, "cor1"); // elástico
      h.c(3, 0, -3, 5, 6, -1); // rabo
    }),
  ],
  "cabelo-cacheado-volumoso": [
    cabeca("cabelo-cacheado-volumoso", (h) => {
      cabelo(h, { topo: 3 });
      h.c(-1, 7, -1, 9, 8, 9);
      for (const [x, y, z] of [[-3, 4, 0], [9, 4, 0], [-3, 1, 3], [9, 1, 3], [1, 2, -3], [5, 2, -3], [-3, 6, 4], [9, 6, 4]]) h.c(x, y, z, x + 2, y + 2, z + 2);
    }),
  ],
};

export const ac = (slug: string, pinta: (h: Pincel) => void) => cabeca(slug, pinta, "cor1", "tecido");

/** Meio cubo (2,5 cm, o tamanho de um pixel do rosto), para acessórios com curva. */
const M = V / 2;

/** Óculos de aros redondos. Grade de meios cubos na frente do rosto: x 0 a 15 são as colunas da textura do rosto (olhos nas
 * colunas 3–5 e 10–12), y 0 a 15 de baixo para cima (olhos em 3–8). Cada aro contorna um olho; os dois são espelhados. */
function oculos(): Parte[] {
  const { pal, k } = paleta();
  const cor = k("cor1");
  const g = grade(18, 16, 10); // x −1 a 16 (hastes dos lados da cabeça), z 0 (meio da cabeça) a 9 (à frente do rosto)
  const p = (x: number, y: number, z: number) => poe(g, x + 1, y, z, cor);
  const ARO = ["..xxx..", ".x...x.", "x.....x", "x.....x", "x.....x", "x.....x", "x.....x", "x.....x", ".x...x.", "..xxx.."];
  ARO.forEach((linha, r) =>
    [...linha].forEach((ch, c) => {
      if (ch !== "x") return;
      p(1 + c, 10 - r, 8);
      p(14 - c, 10 - r, 8);
    }),
  );
  for (const x of [-1, 16]) for (let z = 0; z <= 8; z++) p(x, 7, z); // hastes
  for (const x of [0, 15]) p(x, 7, 8); // dobradiças
  // centro: x no meio da cabeça; y do pé da cabeça (0) ao alto (0,4); z 0 = meio da cabeça, a camada 8 encosta no rosto
  return [parteVoxel(g, { t: M, centro: [0, 8 * M, 5 * M], pal, osso: "cabeca" })];
}

/** Chapéu de bruxa em meios cubos: aba redonda, copa em cone que vai caindo para trás e para o lado, faixa e fivela. */
function chapeuDeBruxa(): Parte[] {
  const { pal, k } = paleta();
  const base = k("cor1");
  const [nx, ny, nz, z0] = [32, 22, 34, -9]; // y 0 = altura 21 em meios cubos (logo abaixo do alto do cabelo)
  const g = grade(nx, ny, nz);
  const CX = 16;
  const CZ = 8.5; // centro da cabeça com o cabelo
  /** Disco da camada y, com centro (cx, cz) em meios cubos da cabeça (x com sobra de 8 de cada lado). */
  const disco = (y: number, cx: number, cz: number, r: number, i: number) => {
    for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) if (Math.hypot(x + 0.5 - cx, z + z0 + 0.5 - cz) <= r) poe(g, x, y, z, i);
  };
  disco(0, CX, CZ, 15.2, base); // aba
  // copa: [raio, desvio para o lado, desvio para trás, altura] de cada camada
  const COPA: [number, number, number, number][] = [
    [9.8, 0, 0, 1], [9.6, 0, 0, 2], [9.3, 0, 0, 3], [8.6, 0, 0, 4], [7.8, 0, 0, 5], [7.1, 0, -0.5, 6], [6.4, 0, -0.5, 7],
    [5.7, 0.5, -1, 8], [5.0, 0.5, -1.5, 9], [4.3, 1, -2, 10], [3.7, 1, -2.5, 11], [3.1, 1.5, -3.5, 12], [2.6, 2, -4.5, 13],
    [2.2, 2.5, -6, 14], [1.8, 3, -7.5, 14], [1.6, 3.5, -9, 13], [1.2, 4, -10, 12], [0.9, 4, -11, 11], // a ponta cai
  ];
  for (const [r, dx, dz, y] of COPA) disco(y, CX + dx, CZ + dz, r, base);
  receita(g, "tecido", "chapeu-de-bruxa:cor1", base, { 0: base, [-1]: k("cor1", -1), 1: k("cor1", 1) });
  const faixa = k("cor2");
  for (const [r, dx, dz, y] of COPA.slice(0, 3)) disco(y, CX + dx, CZ + dz, r + 0.3, faixa);
  // fivela quadrada na frente da faixa
  const fivela = k("cor3");
  const frente = 19 - z0; // primeira camada à frente da faixa
  caixa(g, 13, 1, frente - 1, 19, 5, frente, fivela);
  caixa(g, 15, 2, frente - 1, 17, 4, frente, faixa);
  return [parteVoxel(g, { t: M, centro: [(nx / 2 - 16) * M, 0.204 + (21 + ny / 2 - 8) * M, (z0 + nz / 2 - 8) * M], pal, osso: "cabeca" })];
}

export const ACESSORIOS: Record<string, Parte[]> = {
  "orelhas-de-gato": [
    ac("orelhas-de-gato", (h) => {
      for (const x of [1, 5]) {
        h.c(x, 10, 2, x + 2, 12, 4);
        h.c(x, 12, 2, x + 1, 13, 4);
        h.c(x, 10, 4, x + 2, 12, 5, "cor2"); // miolo
      }
    }),
  ],
  "headphone-de-gato": [
    ac("headphone-de-gato", (h) => {
      h.c(-1, 10, 2, 9, 11, 4); // arco sobre o cabelo
      h.c(-1, 4, 2, 0, 10, 4);
      h.c(8, 4, 2, 9, 10, 4);
      h.c(-2, 2, 1, 0, 6, 5); // conchas
      h.c(8, 2, 1, 10, 6, 5);
      for (const x of [1, 5]) h.c(x, 11, 2, x + 2, 13, 4, "cor2"); // orelhinhas
    }),
  ],
  "laco-grande": [
    ac("laco-grande", (h) => {
      h.c(0, 10, 3, 3, 12, 5);
      h.c(5, 10, 3, 8, 12, 5);
      h.c(3, 10, 3, 5, 11, 5, "cor2"); // nó
    }),
  ],
  "chapeu-de-bruxa": chapeuDeBruxa(),
  "faixa-ninja": [
    ac("faixa-ninja", (h) => {
      h.c(-1, 5, 9, 9, 7, 10); // anel por fora do cabelo
      h.c(-2, 5, -2, 10, 7, -1);
      h.c(-2, 5, -1, -1, 7, 9);
      h.c(9, 5, -1, 10, 7, 9);
      h.c(2, 5, 10, 6, 7, 11, "cor2"); // placa
      h.c(2, 1, -4, 4, 5, -2); // pontas atrás
      h.c(5, 0, -4, 7, 4, -2);
    }),
  ],
  "oculos-redondos": oculos(),
  "tapa-olho": [
    ac("tapa-olho", (h) => {
      h.c(1, 1, 8, 4, 5, 9); // placa sobre o olho da esquerda de quem olha
      h.c(-1, 5, 9, 9, 6, 10); // tira
      h.c(-2, 5, -2, 10, 6, -1);
      h.c(-2, 5, -1, -1, 6, 9);
      h.c(9, 5, -1, 10, 6, 9);
    }),
  ],
  mascara: [
    ac("mascara", (h) => {
      h.c(0, 0, 8, 8, 2, 9); // pano da boca para baixo (os olhos ficam de fora)
      h.c(-1, 1, 1, 0, 2, 9, "cor2"); // elásticos
      h.c(8, 1, 1, 9, 2, 9, "cor2");
    }),
  ],
};

// ---------- roupas ----------

/** Gola em V de 1 cubo, nas fileiras de cima da frente (tronco de 7 colunas). */
const GOLA_V = ["x......x", ".x....x.", "..x..x..", "...xx..."];

export const ROUPAS: Record<string, Parte[]> = {
  camiseta: [troncoDe("camiseta", "cor1", { detalhe: (g, k) => estampar(g, "frente", GOLA_V, { x: k("cor2") }) }), ...mangas("camiseta", "cor1", false)],
  "moletom-orelhinhas": [
    troncoDe("moletom-orelhinhas", "cor1", {
      extra: 3,
      detalhe: (g, k) => {
        estampar(g, "frente", [".xxxxxx.", ".xxxxxx."], { x: k("cor2") }, [0, 8]); // bolso canguru 6 × 2
        caixa(g, 1, 9, 0, 7, 11, 2, k("cor1", -1)); // capuz caído nas costas
        for (const x of [1, 5]) caixa(g, x, 11, 0, x + 1, 12, 1, k("cor1", -1)); // orelhinhas
      },
    }),
    ...mangas("moletom-orelhinhas", "cor1", true, (g, k) => caixa(g, 0, 0, 0, 4, 1, 5, k("cor2"))),
  ],
  "uniforme-marinheiro": [
    troncoDe("uniforme-marinheiro", "cor1", {
      detalhe: (g, k) => {
        estampar(g, "tras", [".xxxxxx.", ".xxxxxx.", ".xxxxxx."], { x: k("cor2") }); // gola de marinheiro nas costas
        estampar(g, "frente", GOLA_V, { x: k("cor2") });
        caixa(g, 3, 5, 4, 5, 6, 5, k("cor3")); // laço
      },
    }),
    ...mangas("uniforme-marinheiro", "cor1", false, (g, k) => caixa(g, 0, 0, 0, 4, 1, 5, k("cor2"))),
  ],
  gakuran: [
    troncoDe("gakuran", "cor1", {
      detalhe: (g, k) => {
        for (const y of [2, 4, 6]) poe(g, 3, y, 4, k("cor2")); // botões
        caixa(g, 1, 8, 1, 7, 9, 4, k("cor1", 1)); // gola alta
      },
    }),
    ...mangas("gakuran", "cor1", true),
  ],
  haori: [
    troncoDe("haori", "cor1", {
      detalhe: (g, k) => {
        caixa(g, 2, 0, 4, 6, 9, 5, k("cor3")); // abertura: o miolo aparece na frente
        caixa(g, 0, 0, 0, 8, 1, 5, k("cor2")); // barra
      },
    }),
    ...mangas("haori", "cor1", true, (g, k) => caixa(g, 0, 0, 0, 5, 1, 5, k("cor2")), true),
  ],
  "saia-pregueada": [
    pecaDeRoupa({
      osso: "quadril",
      id: "saia-pregueada:saia",
      n: [8, 3, 6],
      centro: [0, -V, 0],
      cor: "cor1",
      detalhe: (g, k) => {
        for (let x = 1; x < 8; x += 2) for (let y = 1; y < 3; y++) for (let z = 0; z < 6; z++) if (g.v[x + 8 * (z + 6 * y)]) g.v[x + 8 * (z + 6 * y)] = k("cor1", -1);
        caixa(g, 0, 0, 0, 8, 1, 6, k("cor2"));
      },
    }),
  ],
  shorts: [cos("shorts", "cor2"), ...pernas("shorts", "cor1", 3)],
  calca: [cos("calca", "cor1"), ...pernas("calca", "cor1", 7, (g, k) => caixa(g, 0, 0, 0, 4, 1, 4, k("cor1", 1)))],
  yukata: [
    troncoDe("yukata", "cor1", {
      detalhe: (g, k) => {
        estampar(g, "frente", GOLA_V, { x: k("cor2") });
        caixa(g, 0, 2, 0, 8, 4, 5, k("cor3")); // obi
      },
    }),
    ...mangas("yukata", "cor1", true, undefined, true),
    ...pernas("yukata", "cor1", 7),
  ],
  "traje-piloto-mecha": [
    troncoDe("traje-piloto-mecha", "cor1", { detalhe: (g, k) => caixa(g, 1, 3, 4, 7, 6, 5, k("cor2")) }), // peitoral 6 × 3
    ...mangas("traje-piloto-mecha", "cor1", true, (g, k) => caixa(g, 0, 7, 0, 4, 8, 5, k("cor2"))), // ombreira
    ...pernas("traje-piloto-mecha", "cor1", 7, (g, k) => caixa(g, 1, 3, 3, 3, 5, 4, k("cor3"))), // joelheira
  ],
  tenis: pes("tenis", "cor1", {
    detalhe: (g, k) => {
      caixa(g, 0, 0, 0, 4, 1, 6, k("cor2")); // sola
      caixa(g, 1, 3, 4, 3, 4, 6, k("cor2")); // biqueira de cima
    },
  }),
  // botas em meios cubos (4,5 de largura): o cano precisa envolver a calça e o traje sem os dois pés se encostarem
  botas: [
    ...dois("pe", (osso) => botaDe(osso, "botas:pe", [9, 8, 12], -0.1, 0.05, (g, k) => caixa(g, 0, 0, 0, 9, 2, 12, k("cor2")))),
    ...dois("pe", (osso) => botaDe(osso, "botas:cano", [9, 8, 10], 0.1, 0, (g, k) => caixa(g, 0, 6, 0, 9, 8, 10, k("cor2")))),
  ],
  geta: dois("pe", (osso) =>
    pecaDeRoupa({
      osso,
      id: "geta:pe",
      n: [4, 4, 6],
      centro: [0, -0.1, 0.05],
      cor: "cor3",
      rec: "madeira",
      forma: (g) => caixa(g, 0, 1, 0, 4, 4, 6, 0),
      detalhe: (g, k) => {
        // dois dentes de madeira, a base e o pé com a tira
        caixa(g, 0, 0, 0, 4, 1, 6, 0);
        caixa(g, 0, 0, 1, 4, 1, 2, k("cor1"));
        caixa(g, 0, 0, 4, 4, 1, 5, k("cor1"));
        caixa(g, 0, 1, 0, 4, 2, 6, k("cor1"));
        caixa(g, 0, 2, 1, 4, 4, 5, k("cor3"));
        caixa(g, 1, 3, 2, 3, 4, 3, k("cor2"));
      },
    }),
  ),
  // jaqueta aberta com capuz (como a da referência): camiseta à mostra no meio, dobras claras ao lado da abertura, barra e capuz atrás
  "jaqueta-capuz": [
    troncoDe("jaqueta-capuz", "cor1", {
      baixo: 2,
      extra: 0, // ombros na altura dos ombros do corpo
      detalhe: (g, k) => {
        caixa(g, 0, 0, 0, 8, 1, 5, k("cor1", -1)); // barra
        caixa(g, 2, 0, 4, 6, 10, 5, k("cor2")); // camiseta
        caixa(g, 1, 0, 4, 2, 10, 5, k("cor1", 1)); // dobras da abertura
        caixa(g, 6, 0, 4, 7, 10, 5, k("cor1", 1));
      },
    }),
    ...mangas("jaqueta-capuz", "cor1", true, (g, k) => caixa(g, 0, 0, 0, 4, 2, 5, k("cor1", -1))), // punhos mais escuros
    pecaDeRoupa({ osso: "tronco", id: "jaqueta-capuz:capuz", n: [7, 3, 2], centro: [0, 0.35, -0.175], cor: "cor1", detalhe: (g, k) => caixa(g, 0, 2, 0, 7, 3, 2, k("cor1", -1)) }), // capuz caído nas costas
    pecaDeRoupa({
      osso: "tronco",
      id: "jaqueta-capuz:gola",
      n: [10, 4, 8],
      centro: [0, 0.425, -0.025],
      cor: "cor1",
      detalhe: (g, k) => {
        caixa(g, 0, 2, 0, 10, 4, 8, k("cor1", 1)); // capuz: a parte que passa do pescoço, mais clara
        caixa(g, 1, 2, 0, 9, 4, 8, 0); // dentro fica a cabeça
        caixa(g, 0, 2, 5, 10, 4, 8, 0); // na frente o capuz não sobe
        caixa(g, 1, 0, 2, 9, 2, 6, 0); // miolo vazado (onde fica o pescoço)
        caixa(g, 2, 0, 4, 8, 2, 8, 0); // aberta na frente: aparecem o pescoço e a camiseta
      },
    }), // capuz em volta do pescoço, aberto na frente para aparecer o pescoço
  ],
};

/** Gola em U (6 × 1 × 5, aberta na frente) em volta do pescoço, 1 cubo acima do ombro da blusa, na cor principal um tom mais claro. */
export function golaDe(slug: string): Parte {
  return pecaDeRoupa({
    osso: "tronco",
    id: `${slug}:gola`,
    n: [6, 1, 5],
    ty: 0.0375,
    centro: [0, 0.4625 + 0.01875, 0],
    cor: "cor1",
    detalhe: (g, k) => {
      caixa(g, 0, 0, 0, 6, 1, 5, k("cor1", 1));
      caixa(g, 1, 0, 1, 5, 1, 5, 0); // vazada: o pescoço passa e a frente fica aberta
    },
  });
}
for (const s of ["camiseta", "uniforme-marinheiro", "haori", "yukata", "traje-piloto-mecha"]) ROUPAS[s].push(golaDe(s));

/** Cachecol (gola grossa + ponta caída) e mochila: presos ao tronco. */
export const TRONCO_EXTRAS: Record<string, Parte[]> = {
  "cachecol-longo": [
    pecaDeRoupa({ osso: "tronco", id: "cachecol-longo:gola", n: [8, 2, 6], centro: [0, 0.45, 0], cor: "cor1" }),
    pecaDeRoupa({
      osso: "tronco",
      id: "cachecol-longo:ponta",
      n: [2, 6, 1],
      centro: [0.075, 0.2, 0.15],
      cor: "cor1",
      detalhe: (g, k) => caixa(g, 0, 0, 0, 2, 1, 1, k("cor2")), // franja da ponta
    }),
  ],
  randoseru: [
    pecaDeRoupa({
      osso: "tronco",
      id: "randoseru:corpo",
      n: [6, 7, 3],
      centro: [0, 0.225, -0.2],
      cor: "cor1",
      detalhe: (g, k) => {
        caixa(g, 0, 5, 0, 6, 7, 3, k("cor1", -1)); // tampa
        caixa(g, 2, 4, 0, 4, 5, 1, k("cor3")); // fecho
        caixa(g, 0, 0, 0, 6, 1, 3, k("cor2")); // barra de baixo
      },
    }),
    ...[-1, 1].map((l) => pecaDeRoupa({ osso: "tronco", id: "randoseru:alca", n: [1, 7, 1], centro: [l * 0.1, 0.225, 0.15], cor: "cor2" })),
  ],
};
