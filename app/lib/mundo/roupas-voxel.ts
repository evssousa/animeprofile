// Roupas e cabelos do kit em voxel chibi: cada peça é uma grade de cubinhos de 3,5 cm presa a um osso, com a forma do corpo +1 voxel
// em cada lado. Tudo por código e determinístico (o "Atualizar kit" compara o texto). docs/plano-quarto-voxel-chibi.md,
// "Roupas e acessórios". As cores são nomeadas (cor1, cor2, cor3, cabelo): a variante e o boneco escolhem o tom final.
import { V } from "./avatar";
import type { Osso, Parte } from "./modelo";
import { caixa, cortarArestas, esfera, estampar, grade, parteVoxel, poe, receita, type Grade, type Paleta, type Receita } from "./voxel";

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
  /** Formato: recorta ou acrescenta cubinhos da cor base, antes dos tons. */
  forma?: (g: Grade, k: K) => void;
  /** Detalhes de outras cores, depois dos tons (não recebem tom). */
  detalhe?: (g: Grade, k: K) => void;
};

/** Uma parte de cubinhos: caixa cheia da cor base, `forma`, tons da receita, `detalhe`. */
function peca(o: Opcoes): Parte {
  const { pal, k } = paleta();
  const g = grade(...o.n);
  const base = k(o.cor, 0);
  caixa(g, 0, 0, 0, o.n[0], o.n[1], o.n[2], base);
  o.forma?.(g, k);
  receita(g, o.rec ?? "tecido", o.id, base, { 0: base, [-1]: k(o.cor, -1), 1: k(o.cor, 1) });
  o.detalhe?.(g, k);
  return parteVoxel(g, { t: V, centro: o.centro, pal, osso: o.osso });
}

const dois = (osso: "braco" | "perna" | "pe", f: (lado: Osso) => Parte): Parte[] => [f(`${osso}_e` as Osso), f(`${osso}_d` as Osso)];

// ---------- moldes: a forma do corpo +1 voxel em cada lado ----------

/** Tronco da roupa: 14 × (11 + extra) × 9 (corpo 12 × 11 × 7); `extra` sobe a grade para capuz, gola alta etc. */
export function troncoDe(slug: string, cor: string, o: { extra?: number; rec?: Receita; forma?: Opcoes["forma"]; detalhe?: Opcoes["detalhe"] } = {}): Parte {
  const extra = o.extra ?? 0;
  return peca({ osso: "tronco", id: `${slug}:tronco`, n: [14, 11 + extra, 9], centro: [0, 0.1925 + (extra * V) / 2, 0], cor, rec: o.rec, forma: o.forma, detalhe: o.detalhe });
}

/** Mangas (6 de largura; curta 4 de altura, comprida 8). */
export function mangas(slug: string, cor: string, comprida: boolean, detalhe?: Opcoes["detalhe"]): Parte[] {
  const alt = comprida ? 8 : 4;
  return dois("braco", (osso) => peca({ osso, id: `${slug}:manga`, n: [6, alt, 6], centro: [0, 0.035 - (alt * V) / 2, 0], cor, detalhe }));
}

/** Pernas compridas (6 × 5 × 7); `comprimento` em voxels (3 = coxa, 5 = até o tornozelo). */
export function pernas(slug: string, cor: string, comprimento: number, detalhe?: Opcoes["detalhe"]): Parte[] {
  return dois("perna", (osso) => peca({ osso, id: `${slug}:perna`, n: [6, comprimento, 7], centro: [0, -(comprimento * V) / 2, 0], cor, detalhe }));
}

/** Cós (14 × 1 × 9) no quadril. */
function cos(slug: string, cor: string): Parte {
  return peca({ osso: "quadril", id: `${slug}:cos`, n: [14, 1, 9], centro: [0, V / 2, 0], cor, rec: "liso" });
}

/** Pé de calçado: 6 × 4 × 9. */
export function pes(slug: string, cor: string, o: { rec?: Receita; forma?: Opcoes["forma"]; detalhe?: Opcoes["detalhe"] } = {}): Parte[] {
  return dois("pe", (osso) => peca({ osso, id: `${slug}:pe`, n: [6, 4, 9], centro: [0, -0.07, 0.035], cor, ...o }));
}

// ---------- cabelo ----------

/** Pincel em coordenadas da cabeça (voxels: x 0 a 15 da direita para a esquerda dele, y 0 a 15 de baixo para cima, z 0 a 15 de trás
 * para a frente; pode sair para fora, até os limites da grade). */
type Pincel = {
  c: (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, cor?: string) => void;
  e: (cx: number, cy: number, cz: number, r: number, cor?: string) => void;
  p: (x: number, y: number, z: number, cor?: string | null) => void;
};

type Limites = [number, number, number, number, number, number];

function cabelo(slug: string, b: Limites, pinta: (h: Pincel) => void): Parte {
  const [x0, x1, y0, y1, z0, z1] = b;
  const n: V3 = [x1 - x0, y1 - y0, z1 - z0];
  const { pal, k } = paleta();
  const g = grade(...n);
  const base = k("cabelo", 0);
  const idx = (cor?: string | null) => (cor === undefined ? base : cor === null ? 0 : k(cor, 0));
  const h: Pincel = {
    c: (a, b2, c2, d, e, f, cor) => caixa(g, a - x0, b2 - y0, c2 - z0, d - x0, e - y0, f - z0, idx(cor)),
    e: (cx, cy, cz, r, cor) => esfera(g, cx - x0, cy - y0, cz - z0, r, idx(cor)),
    p: (x, y, z, cor) => poe(g, x - x0, y - y0, z - z0, idx(cor)),
  };
  pinta(h);
  // os tons do cabelo só nos cubinhos da cor base; as outras cores (prendedores, hashis) ficam lisas
  const tons = { 0: base, [-1]: k("cabelo", -1), 1: k("cabelo", 1) };
  receita(g, "cabelo", `${slug}:cabelo`, base, tons);
  const centro: V3 = [((x0 + x1) / 2 - 8) * V, 0.28 + ((y0 + y1) / 2 - 8) * V, ((z0 + z1) / 2 - 8) * V];
  return parteVoxel(g, { t: V, centro, pal, osso: "cabeca" });
}

const FRANJA = [1, 2, 3, 2, 1, 2, 3, 3, 2, 1, 2, 3, 2, 1, 2, 3, 2, 1];

/** Capa em degraus sobre a cabeça: base de 2 camadas que passa 1 cubinho dos lados e domo de 3 camadas rente à cabeça (aresta de cima comida). */
function capa(h: Pincel) {
  h.c(-1, 14, -1, 17, 16, 17);
  h.c(0, 16, 0, 16, 19, 16);
  for (let x = 0; x < 16; x++) for (let z = 0; z < 16; z++) if (x === 0 || x === 15 || z === 0 || z === 15) h.p(x, 18, z, null);
}
const franjaDentes = (h: Pincel) => FRANJA.forEach((alt, i) => h.c(i - 1, 14 - alt, 16, i, 14, 17));
const nuca = (h: Pincel) => h.c(-1, 6, -2, 17, 14, 0);

/** Espeto de cubinhos (degraus de 2 em 2). */
function espeto(h: Pincel, cx: number, cz: number, y: number, larguras: number[]) {
  larguras.forEach((w, i) => h.c(cx - w / 2, y + i, cz - w / 2, cx + w / 2, y + i + 1, cz + w / 2));
}

export const CABELOS: Record<string, Parte[]> = {
  "cabelo-curto-espetado": [
    cabelo("cabelo-curto-espetado", [-1, 17, 6, 24, -2, 17], (h) => {
      capa(h);
      franjaDentes(h);
      nuca(h);
      espeto(h, 8, 8, 19, [4, 4, 2, 2]);
      for (const [x, z] of [[3, 4], [13, 4], [4, 12], [12, 12]]) espeto(h, x, z, 19, [4, 2, 2]);
    }),
  ],
  "cabelo-longo-liso": [
    cabelo("cabelo-longo-liso", [-2, 18, -9, 19, -3, 17], (h) => {
      capa(h);
      franjaDentes(h);
      h.c(-1, -8, -3, 17, 14, 0); // cai pelas costas até um pouco acima do ombro
      h.c(-2, 0, 2, 0, 14, 12); // mechas dos lados
      h.c(16, 0, 2, 18, 14, 12);
    }),
  ],
  "cabelo-maria-chiquinha": [
    cabelo("cabelo-maria-chiquinha", [-7, 23, 5, 19, -2, 17], (h) => {
      capa(h);
      franjaDentes(h);
      nuca(h);
      for (const x of [-3.5, 19.5]) h.e(x, 9, 5, 3);
      h.c(-5, 12, 3, -2, 14, 7, "cor1");
      h.c(18, 12, 3, 21, 14, 7, "cor1");
    }),
  ],
  "cabelo-coque-hashi": [
    cabelo("cabelo-coque-hashi", [-1, 17, 6, 27, -4, 17], (h) => {
      capa(h);
      franjaDentes(h);
      nuca(h);
      h.e(8, 22, 4, 3.5);
      h.c(4, 22, -4, 6, 23, 11, "cor1");
      h.c(10, 22, -4, 12, 23, 11, "cor1");
    }),
  ],
  "cabelo-franja-reta": [
    cabelo("cabelo-franja-reta", [-2, 18, -3, 19, -3, 17], (h) => {
      capa(h);
      h.c(-1, 11, 16, 17, 14, 17); // franja reta de 3 cubinhos
      h.c(-1, -2, -3, 17, 14, 0);
      h.c(-2, -2, 3, 0, 14, 13);
      h.c(16, -2, 3, 18, 14, 13);
    }),
  ],
  "cabelo-rabo-de-cavalo": [
    cabelo("cabelo-rabo-de-cavalo", [-1, 17, 5, 19, -6, 17], (h) => {
      capa(h);
      franjaDentes(h);
      nuca(h);
      h.c(5, 15, -6, 11, 17, -2, "cor1");
      h.c(6, 5, -6, 10, 15, -2);
    }),
  ],
  "cabelo-cacheado-volumoso": [
    cabelo("cabelo-cacheado-volumoso", [-5, 21, 1, 21, -5, 19], (h) => {
      h.c(-2, 14, -2, 18, 17, 18);
      h.c(-1, 17, -1, 17, 20, 17);
      for (let x = -1; x < 17; x++) for (let z = -1; z < 17; z++) if (x === -1 || x === 16 || z === -1 || z === 16) h.p(x, 19, z, null);
      nuca(h);
      for (const [x, y, z] of [[-2.5, 10, 3], [18.5, 10, 3], [-2.5, 5, 8], [18.5, 5, 8], [2, 9, -3.5], [14, 9, -3.5], [5, 3, -3.5], [11, 3, -3.5]]) h.e(x, y, z, 2.6);
    }),
  ],
};

// ---------- roupas ----------

/** Gola em V de 1 cubinho, nas 3 fileiras de cima da frente. */
const GOLA_V = ["....x....x....", ".....x..x.....", "......xx......"];

export const ROUPAS: Record<string, Parte[]> = {
  camiseta: [
    troncoDe("camiseta", "cor1", {
      detalhe: (g, k) => estampar(g, "frente", GOLA_V, { x: k("cor2") }),
    }),
    ...mangas("camiseta", "cor1", false),
  ],
  "moletom-orelhinhas": [
    troncoDe("moletom-orelhinhas", "cor1", {
      extra: 4,
      detalhe: (g, k) => {
        // bolso canguru 8 × 3 na frente, capuz caído nas costas (10 × 3 × 3) com 2 orelhinhas em pirâmide
        estampar(g, "frente", ["...xxxxxxxx...", "...xxxxxxxx...", "...xxxxxxxx..."], { x: k("cor2") }, [0, 10]);
        caixa(g, 2, 11, 0, 12, 14, 3, k("cor1", -1));
        for (const x of [3, 10]) {
          caixa(g, x, 14, 0, x + 2, 15, 2, k("cor1", -1));
        }
      },
    }),
    ...mangas("moletom-orelhinhas", "cor1", true, (g, k) => caixa(g, 0, 0, 0, 6, 1, 6, k("cor2"))),
  ],
  "uniforme-marinheiro": [
    troncoDe("uniforme-marinheiro", "cor1", {
      detalhe: (g, k) => {
        // gola de marinheiro nas costas 10 × 4, vê em V na frente e laço 3 × 2
        estampar(g, "tras", Array(4).fill("..xxxxxxxxxx.."), { x: k("cor2") });
        estampar(g, "frente", GOLA_V, { x: k("cor2") });
        caixa(g, 5, 6, 8, 9, 8, 9, k("cor3"));
      },
    }),
    ...mangas("uniforme-marinheiro", "cor1", false, (g, k) => caixa(g, 0, 0, 0, 6, 1, 6, k("cor2"))),
  ],
  gakuran: [
    troncoDe("gakuran", "cor1", {
      detalhe: (g, k) => {
        for (const y of [2, 4, 6, 8]) poe(g, 6, y, 8, k("cor2"));
        caixa(g, 4, 10, 1, 10, 11, 8, k("cor1", 1)); // gola alta
      },
    }),
    ...mangas("gakuran", "cor1", true),
  ],
  haori: [
    troncoDe("haori", "cor1", {
      detalhe: (g, k) => {
        caixa(g, 5, 0, 8, 9, 11, 9, k("cor3")); // abertura: o miolo aparece na frente
        caixa(g, 0, 0, 0, 14, 1, 9, k("cor2")); // barra
      },
    }),
    ...mangas("haori", "cor1", true, (g, k) => caixa(g, 0, 0, 0, 6, 1, 6, k("cor2"))),
  ],
  "saia-pregueada": [
    peca({
      osso: "quadril",
      id: "saia-pregueada:saia",
      n: [15, 5, 9],
      centro: [0, -0.0525, 0],
      cor: "cor1",
      forma: (g) => cortarArestas(g, 1, ["x", "z"]),
      detalhe: (g, k) => {
        for (let x = 1; x < 15; x += 2) for (let y = 0; y < 4; y++) for (let z = 0; z < 9; z++) if (g.v[x + 15 * (z + 9 * y)]) g.v[x + 15 * (z + 9 * y)] = k("cor1", -1);
        caixa(g, 0, 0, 0, 15, 1, 9, k("cor2"));
      },
    }),
  ],
  shorts: [cos("shorts", "cor2"), ...pernas("shorts", "cor1", 3)],
  calca: [cos("calca", "cor1"), ...pernas("calca", "cor1", 5, (g, k) => caixa(g, 0, 0, 0, 6, 1, 7, k("cor2")))],
  yukata: [
    troncoDe("yukata", "cor1", {
      detalhe: (g, k) => {
        estampar(g, "frente", GOLA_V, { x: k("cor2") });
        caixa(g, 0, 1, 0, 14, 4, 9, k("cor3")); // obi
      },
    }),
    ...mangas("yukata", "cor1", true),
    ...pernas("yukata", "cor1", 5),
  ],
  "traje-piloto-mecha": [
    troncoDe("traje-piloto-mecha", "cor1", { detalhe: (g, k) => caixa(g, 3, 4, 8, 11, 8, 9, k("cor2")) }), // peitoral 8 × 4
    ...mangas("traje-piloto-mecha", "cor1", true, (g, k) => caixa(g, 0, 7, 0, 6, 8, 6, k("cor2"))), // ombreira
    ...pernas("traje-piloto-mecha", "cor1", 5, (g, k) => caixa(g, 1, 2, 6, 5, 4, 7, k("cor3"))), // joelheira
  ],
  tenis: pes("tenis", "cor1", {
    forma: (g) => {
      for (let x = 0; x < 6; x++) poe(g, x, 3, 8, 0); // bico arredondado
    },
    detalhe: (g, k) => {
      caixa(g, 0, 0, 0, 6, 1, 9, k("cor2")); // sola
      caixa(g, 1, 1, 7, 5, 3, 9, k("cor2")); // biqueira
    },
  }),
  botas: [
    ...pes("botas", "cor1", { detalhe: (g, k) => caixa(g, 0, 0, 0, 6, 1, 9, k("cor2")) }),
    ...dois("pe", (osso) =>
      peca({ osso, id: "botas:cano", n: [7, 5, 8], centro: [0, 0.0875, 0], cor: "cor1", detalhe: (g, k) => caixa(g, 0, 4, 0, 7, 5, 8, k("cor2")) }),
    ),
  ],
  geta: dois("pe", (osso) =>
    peca({
      osso,
      id: "geta:pe",
      n: [6, 4, 9],
      centro: [0, -0.07, 0.035],
      cor: "cor3",
      rec: "madeira",
      forma: (g) => {
        caixa(g, 0, 1, 0, 6, 4, 9, 0);
      },
      detalhe: (g, k) => {
        // dois dentes de madeira, a base e o pé com a tira (meia de cor3)
        caixa(g, 0, 0, 0, 6, 1, 9, 0);
        caixa(g, 0, 0, 1, 6, 1, 3, k("cor1"));
        caixa(g, 0, 0, 6, 6, 1, 8, k("cor1"));
        caixa(g, 0, 1, 0, 6, 2, 9, k("cor1"));
        caixa(g, 0, 2, 1, 6, 4, 8, k("cor3"));
        caixa(g, 1, 4, 3, 5, 4, 4, k("cor2"));
      },
    }),
  ),
};
