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

/** Tronco da roupa: 11 × (12 + extra) × 8 (corpo 9 × 12 × 6, +1 voxel em cada lado); `extra` sobe a grade para capuz, gola alta etc. */
export function troncoDe(slug: string, cor: string, o: { extra?: number; rec?: Receita; forma?: Opcoes["forma"]; detalhe?: Opcoes["detalhe"] } = {}): Parte {
  const extra = o.extra ?? 0;
  return peca({ osso: "tronco", id: `${slug}:tronco`, n: [11, 12 + extra, 8], centro: [0, 0.21 + (extra * V) / 2, 0], cor, rec: o.rec, forma: o.forma, detalhe: o.detalhe });
}

/** Mangas (6 de largura e 6 de fundo; curta 4 de altura, comprida 10: até o pulso). */
export function mangas(slug: string, cor: string, comprida: boolean, detalhe?: Opcoes["detalhe"]): Parte[] {
  const alt = comprida ? 10 : 4;
  return dois("braco", (osso) => peca({ osso, id: `${slug}:manga`, n: [6, alt, 6], centro: [0, 0.035 - (alt * V) / 2, 0], cor, detalhe }));
}

/** Pernas (5 × comprimento × 6); `comprimento` em voxels (3 = coxa, 11 = até o tornozelo). */
export function pernas(slug: string, cor: string, comprimento: number, detalhe?: Opcoes["detalhe"]): Parte[] {
  return dois("perna", (osso) => peca({ osso, id: `${slug}:perna`, n: [5, comprimento, 6], centro: [0, -(comprimento * V) / 2, 0], cor, detalhe }));
}

/** Cós (11 × 1 × 8) no quadril. */
function cos(slug: string, cor: string): Parte {
  return peca({ osso: "quadril", id: `${slug}:cos`, n: [11, 1, 8], centro: [0, V / 2, 0], cor, rec: "liso" });
}

/** Pé de calçado: 5 × 3 × 9, sola de 1 voxel embaixo. */
export function pes(slug: string, cor: string, o: { rec?: Receita; forma?: Opcoes["forma"]; detalhe?: Opcoes["detalhe"] } = {}): Parte[] {
  return dois("pe", (osso) => peca({ osso, id: `${slug}:pe`, n: [5, 3, 9], centro: [0, -0.0525, 0.0525], cor, ...o }));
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

/** Grade sobre a cabeça em coordenadas da cabeça; `base` é a cor da maioria dos cubinhos (o cabelo, ou cor1 nos acessórios). */
function cabeca(slug: string, b: Limites, pinta: (h: Pincel) => void, base0 = "cabelo", rec: Receita = "cabelo"): Parte {
  const [x0, x1, y0, y1, z0, z1] = b;
  const n: V3 = [x1 - x0, y1 - y0, z1 - z0];
  const { pal, k } = paleta();
  const g = grade(...n);
  const base = k(base0, 0);
  const idx = (cor?: string | null) => (cor === undefined ? base : cor === null ? 0 : k(cor, 0));
  const h: Pincel = {
    c: (a, b2, c2, d, e, f, cor) => caixa(g, a - x0, b2 - y0, c2 - z0, d - x0, e - y0, f - z0, idx(cor)),
    e: (cx, cy, cz, r, cor) => esfera(g, cx - x0, cy - y0, cz - z0, r, idx(cor)),
    p: (x, y, z, cor) => poe(g, x - x0, y - y0, z - z0, idx(cor)),
  };
  pinta(h);
  // os tons do cabelo só nos cubinhos da cor base; as outras cores (prendedores, hashis) ficam lisas
  const tons = { 0: base, [-1]: k(base0, -1), 1: k(base0, 1) };
  receita(g, rec, `${slug}:${base0}`, base, tons);
  const centro: V3 = [((x0 + x1) / 2 - 8) * V, 0.28 + ((y0 + y1) / 2 - 8) * V, ((z0 + z1) / 2 - 8) * V];
  return parteVoxel(g, { t: V, centro, pal, osso: "cabeca" });
}

const FRANJA = [2, 2, 2, 3, 3, 3, 2, 2, 2, 2, 2, 2, 3, 3, 3, 2, 2, 2];

/** Capa em degraus sobre a cabeça: base de 2 camadas que passa 1 cubinho dos lados e bloco de 3 camadas rente à cabeça (arestas vivas). */
function capa(h: Pincel) {
  h.c(-1, 14, -1, 17, 16, 17);
  h.c(0, 16, 0, 16, 19, 16);
}
const franjaDentes = (h: Pincel) => FRANJA.forEach((alt, i) => h.c(i - 1, 14 - alt, 16, i, 14, 17));
const nuca = (h: Pincel) => h.c(-1, 6, -2, 17, 14, 0);

/** Espeto de cubinhos (degraus de 2 em 2). */
function espeto(h: Pincel, cx: number, cz: number, y: number, larguras: number[]) {
  larguras.forEach((w, i) => h.c(cx - w / 2, y + i, cz - w / 2, cx + w / 2, y + i + 1, cz + w / 2));
}

export const CABELOS: Record<string, Parte[]> = {
  "cabelo-curto-espetado": [
    cabeca("cabelo-curto-espetado", [-1, 17, 6, 24, -2, 17], (h) => {
      capa(h);
      franjaDentes(h);
      nuca(h);
      espeto(h, 8, 8, 19, [4, 4, 2, 2]);
      for (const [x, z] of [[3, 4], [13, 4], [4, 12], [12, 12]]) espeto(h, x, z, 19, [4, 2, 2]);
    }),
  ],
  "cabelo-longo-liso": [
    cabeca("cabelo-longo-liso", [-2, 18, -9, 19, -3, 17], (h) => {
      capa(h);
      franjaDentes(h);
      h.c(-1, -8, -3, 17, 14, 0); // cai pelas costas até um pouco acima do ombro
      h.c(-2, 0, 2, 0, 14, 12); // mechas dos lados
      h.c(16, 0, 2, 18, 14, 12);
    }),
  ],
  "cabelo-maria-chiquinha": [
    cabeca("cabelo-maria-chiquinha", [-7, 23, 5, 19, -2, 17], (h) => {
      capa(h);
      franjaDentes(h);
      nuca(h);
      for (const x of [-3.5, 19.5]) h.e(x, 9, 5, 3);
      h.c(-5, 12, 3, -2, 14, 7, "cor1");
      h.c(18, 12, 3, 21, 14, 7, "cor1");
    }),
  ],
  "cabelo-coque-hashi": [
    cabeca("cabelo-coque-hashi", [-1, 17, 6, 27, -4, 17], (h) => {
      capa(h);
      franjaDentes(h);
      nuca(h);
      h.e(8, 22, 4, 3.5);
      h.c(4, 22, -4, 6, 23, 11, "cor1");
      h.c(10, 22, -4, 12, 23, 11, "cor1");
    }),
  ],
  "cabelo-franja-reta": [
    cabeca("cabelo-franja-reta", [-2, 18, -3, 19, -3, 17], (h) => {
      capa(h);
      h.c(-1, 11, 16, 17, 14, 17); // franja reta de 3 cubinhos
      h.c(-1, -2, -3, 17, 14, 0);
      h.c(-2, -2, 3, 0, 14, 13);
      h.c(16, -2, 3, 18, 14, 13);
    }),
  ],
  "cabelo-rabo-de-cavalo": [
    cabeca("cabelo-rabo-de-cavalo", [-1, 17, 5, 19, -6, 17], (h) => {
      capa(h);
      franjaDentes(h);
      nuca(h);
      h.c(5, 15, -6, 11, 17, -2, "cor1");
      h.c(6, 5, -6, 10, 15, -2);
    }),
  ],
  "cabelo-cacheado-volumoso": [
    cabeca("cabelo-cacheado-volumoso", [-5, 21, 1, 21, -5, 19], (h) => {
      h.c(-2, 14, -2, 18, 17, 18);
      h.c(-1, 17, -1, 17, 20, 17);
      nuca(h);
      for (const [x, y, z] of [[-2.5, 10, 3], [18.5, 10, 3], [-2.5, 5, 8], [18.5, 5, 8], [2, 9, -3.5], [14, 9, -3.5], [5, 3, -3.5], [11, 3, -3.5]]) h.e(x, y, z, 2.6);
    }),
  ],
};

// ---------- roupas ----------

/** Gola em V de 1 cubinho, nas 3 fileiras de cima da frente. */
const GOLA_V = ["..x.....x..", "...x...x...", "....x.x....", ".....x....."];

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
        estampar(g, "frente", ["..xxxxxxx..", "..xxxxxxx..", "..xxxxxxx.."], { x: k("cor2") }, [0, 10]);
        caixa(g, 1, 12, 0, 10, 15, 3, k("cor1", -1));
        for (const x of [2, 7]) {
          caixa(g, x, 15, 0, x + 2, 16, 2, k("cor1", -1));
        }
      },
    }),
    ...mangas("moletom-orelhinhas", "cor1", true, (g, k) => caixa(g, 0, 0, 0, 6, 1, 6, k("cor2"))),
  ],
  "uniforme-marinheiro": [
    troncoDe("uniforme-marinheiro", "cor1", {
      detalhe: (g, k) => {
        // gola de marinheiro nas costas 10 × 4, vê em V na frente e laço 3 × 2
        estampar(g, "tras", Array(4).fill(".xxxxxxxxx."), { x: k("cor2") });
        estampar(g, "frente", GOLA_V, { x: k("cor2") });
        caixa(g, 4, 8, 7, 7, 10, 8, k("cor3"));
      },
    }),
    ...mangas("uniforme-marinheiro", "cor1", false, (g, k) => caixa(g, 0, 0, 0, 6, 1, 6, k("cor2"))),
  ],
  gakuran: [
    troncoDe("gakuran", "cor1", {
      detalhe: (g, k) => {
        for (const y of [2, 5, 8]) poe(g, 5, y, 7, k("cor2"));
        caixa(g, 2, 11, 1, 9, 12, 7, k("cor1", 1)); // gola alta
      },
    }),
    ...mangas("gakuran", "cor1", true),
  ],
  haori: [
    troncoDe("haori", "cor1", {
      detalhe: (g, k) => {
        caixa(g, 4, 0, 7, 7, 12, 8, k("cor3")); // abertura: o miolo aparece na frente
        caixa(g, 0, 0, 0, 11, 1, 8, k("cor2")); // barra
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
      detalhe: (g, k) => {
        for (let x = 1; x < 15; x += 2) for (let y = 0; y < 4; y++) for (let z = 0; z < 9; z++) if (g.v[x + 15 * (z + 9 * y)]) g.v[x + 15 * (z + 9 * y)] = k("cor1", -1);
        caixa(g, 0, 0, 0, 15, 1, 9, k("cor2"));
      },
    }),
  ],
  shorts: [cos("shorts", "cor2"), ...pernas("shorts", "cor1", 3)],
  calca: [cos("calca", "cor1"), ...pernas("calca", "cor1", 11, (g, k) => caixa(g, 0, 0, 0, 5, 1, 6, k("cor2")))],
  yukata: [
    troncoDe("yukata", "cor1", {
      detalhe: (g, k) => {
        estampar(g, "frente", GOLA_V, { x: k("cor2") });
        caixa(g, 0, 3, 0, 11, 6, 8, k("cor3")); // obi
      },
    }),
    ...mangas("yukata", "cor1", true),
    ...pernas("yukata", "cor1", 11),
  ],
  "traje-piloto-mecha": [
    troncoDe("traje-piloto-mecha", "cor1", { detalhe: (g, k) => caixa(g, 2, 6, 7, 9, 10, 8, k("cor2")) }), // peitoral 7 × 4
    ...mangas("traje-piloto-mecha", "cor1", true, (g, k) => caixa(g, 0, 9, 0, 6, 10, 6, k("cor2"))), // ombreira
    ...pernas("traje-piloto-mecha", "cor1", 11, (g, k) => caixa(g, 1, 4, 5, 4, 6, 6, k("cor3"))), // joelheira
  ],
  tenis: pes("tenis", "cor1", {
    detalhe: (g, k) => {
      caixa(g, 0, 0, 0, 5, 1, 9, k("cor2")); // sola grossa
      caixa(g, 1, 2, 6, 4, 3, 8, k("cor2")); // biqueira de cima
    },
  }),
  botas: [
    ...pes("botas", "cor1", { detalhe: (g, k) => caixa(g, 0, 0, 0, 5, 1, 9, k("cor2")) }),
    // cano mais largo que a perna da calça (5), para não brigar com ela
    ...dois("pe", (osso) =>
      peca({ osso, id: "botas:cano", n: [6, 5, 8], centro: [0, 0.0875, 0], cor: "cor1", detalhe: (g, k) => caixa(g, 0, 4, 0, 6, 5, 8, k("cor2")) }),
    ),
  ],
  geta: dois("pe", (osso) =>
    peca({
      osso,
      id: "geta:pe",
      n: [5, 3, 9],
      centro: [0, -0.0525, 0.0525],
      cor: "cor3",
      rec: "madeira",
      forma: (g) => {
        caixa(g, 0, 1, 0, 5, 3, 9, 0);
      },
      detalhe: (g, k) => {
        // dois dentes de madeira, a base e o pé com a tira (meia de cor3)
        caixa(g, 0, 0, 0, 5, 1, 9, 0);
        caixa(g, 0, 0, 1, 5, 1, 3, k("cor1"));
        caixa(g, 0, 0, 6, 5, 1, 8, k("cor1"));
        caixa(g, 0, 1, 0, 5, 2, 9, k("cor1"));
        caixa(g, 0, 2, 1, 5, 3, 8, k("cor3"));
        caixa(g, 1, 2, 3, 4, 3, 4, k("cor2"));
      },
    }),
  ),
};

// ---------- acessórios (cabeça, rosto, pescoço e costas): peças grandes e angulosas ----------

const ac = (slug: string, b: Limites, pinta: (h: Pincel) => void) => cabeca(slug, b, pinta, "cor1", "tecido");

/** Linhas da textura do rosto (de cima, 0 a 15, já com o deslocamento) → y da cabeça; colunas (da esquerda de quem olha) → x. */
const yDaLinha = (l: number) => 15 - l;
const xDaColuna = (c: number) => c;

/** Anel de armação de 5 colunas × 5 linhas em volta de um olho (colunas c0 a c0 + 4), na frente da cabeça. */
function armacao(h: Pincel, c0: number) {
  const x0 = xDaColuna(c0);
  const y0 = yDaLinha(11); // linhas 7 a 11 do rosto
  h.c(x0, y0, 16, x0 + 5, y0 + 1, 17); // baixo
  h.c(x0, y0 + 4, 16, x0 + 5, y0 + 5, 17); // cima
  h.c(x0, y0, 16, x0 + 1, y0 + 5, 17); // lados
  h.c(x0 + 4, y0, 16, x0 + 5, y0 + 5, 17);
}

export const ACESSORIOS: Record<string, Parte[]> = {
  "orelhas-de-gato": [
    ac("orelhas-de-gato", [1, 15, 16, 22, 5, 11], (h) => {
      for (const cx of [4, 11]) {
        h.c(cx - 2, 16, 6, cx + 3, 18, 9);
        h.c(cx - 1, 18, 6, cx + 2, 20, 9);
        h.c(cx, 20, 6, cx + 1, 21, 9);
        h.c(cx - 1, 16, 9, cx + 2, 19, 10, "cor2"); // miolo
      }
    }),
  ],
  "headphone-de-gato": [
    ac("headphone-de-gato", [-4, 20, 3, 22, 4, 12], (h) => {
      h.c(-3, 16, 6, 19, 18, 10); // arco
      h.c(-3, 11, 6, -1, 16, 10);
      h.c(17, 11, 6, 19, 16, 10);
      h.c(-4, 3, 4, 0, 11, 12); // conchas
      h.c(16, 3, 4, 20, 11, 12);
      for (const cx of [4, 11]) {
        h.c(cx - 1, 18, 6, cx + 2, 20, 10, "cor2"); // orelhinhas no arco
        h.c(cx, 20, 7, cx + 1, 21, 9, "cor2");
      }
    }),
  ],
  "laco-grande": [
    ac("laco-grande", [1, 15, 16, 22, 5, 10], (h) => {
      h.c(2, 16, 6, 7, 21, 9); // abas
      h.c(9, 16, 6, 14, 21, 9);
      h.c(7, 17, 6, 9, 20, 9, "cor2"); // nó
    }),
  ],
  "chapeu-de-bruxa": [
    ac("chapeu-de-bruxa", [-5, 21, 15, 27, -5, 21], (h) => {
      h.c(-5, 15, -5, 21, 16, 21); // aba
      h.c(-1, 16, -1, 17, 18, 17, "cor2"); // faixa
      h.c(-1, 18, -1, 17, 20, 17); // pirâmide de degraus
      h.c(1, 20, 1, 15, 22, 15);
      h.c(3, 22, 3, 13, 24, 13);
      h.c(5, 24, 5, 11, 26, 11);
      h.c(6, 26, 4, 10, 27, 8); // ponta torta
      h.c(6, 16, 17, 10, 18, 18, "cor3"); // fivela
    }),
  ],
  "faixa-ninja": [
    ac("faixa-ninja", [-2, 18, 1, 13, -5, 19], (h) => {
      h.c(-2, 10, 17, 18, 13, 18); // anel por fora do cabelo, em volta da cabeça
      h.c(-2, 10, -2, 18, 13, -1);
      h.c(-2, 10, -1, -1, 13, 17);
      h.c(17, 10, -1, 18, 13, 17);
      h.c(5, 10, 18, 11, 13, 19, "cor2"); // placa
      h.c(3, 4, -5, 6, 10, -2); // pontas atrás
      h.c(8, 1, -5, 11, 9, -2);
    }),
  ],
  "oculos-redondos": [
    ac("oculos-redondos", [-1, 17, 3, 10, 3, 17], (h) => {
      armacao(h, 2);
      armacao(h, 9);
      h.c(7, yDaLinha(9), 16, 9, yDaLinha(9) + 1, 17); // ponte
      h.c(-1, yDaLinha(9), 3, 1, yDaLinha(9) + 1, 17); // hastes
      h.c(15, yDaLinha(9), 3, 17, yDaLinha(9) + 1, 17);
    }),
  ],
  "tapa-olho": [
    ac("tapa-olho", [-1, 17, 3, 12, -1, 18], (h) => {
      h.c(2, yDaLinha(11), 16, 7, yDaLinha(11) + 5, 17); // placa sobre o olho da esquerda de quem olha
      h.c(-1, 10, 16, 17, 11, 17); // tira
      h.c(-1, 10, -1, 17, 11, 0);
      h.c(-1, 10, 0, 0, 11, 16);
      h.c(16, 10, 0, 17, 11, 16);
    }),
  ],
  mascara: [
    ac("mascara", [-1, 17, 0, 5, 3, 18], (h) => {
      h.c(2, 0, 16, 14, 4, 17); // pano 12 × 4 da boca para baixo (os olhos ficam de fora)
      h.c(-1, 2, 3, 0, 3, 17, "cor2"); // elásticos
      h.c(16, 2, 3, 17, 3, 17, "cor2");
    }),
  ],
};

/** Cachecol (gola grossa + ponta caída com franja) e mochila: presos ao tronco. */
export const TRONCO_EXTRAS: Record<string, Parte[]> = {
  "cachecol-longo": [
    peca({ osso: "tronco", id: "cachecol-longo:gola", n: [15, 2, 10], centro: [0, 0.455, 0], cor: "cor1" }),
    peca({
      osso: "tronco",
      id: "cachecol-longo:ponta",
      n: [3, 9, 2],
      centro: [0.1, 0.2625, 0.1925],
      cor: "cor1",
      detalhe: (g, k) => caixa(g, 0, 0, 0, 3, 1, 2, k("cor2")), // franja da ponta
    }),
  ],
  randoseru: [
    peca({
      osso: "tronco",
      id: "randoseru:corpo",
      n: [10, 12, 5],
      centro: [0, 0.27, -0.245],
      cor: "cor1",
      detalhe: (g, k) => {
        caixa(g, 0, 9, 0, 10, 12, 5, k("cor1", -1)); // tampa
        caixa(g, 4, 6, 0, 6, 7, 1, k("cor3")); // fecho
        caixa(g, 0, 0, 0, 10, 1, 5, k("cor2")); // barra de baixo
      },
    }),
    ...[-1, 1].map((l) => peca({ osso: "tronco", id: "randoseru:alca", n: [1, 12, 1], centro: [l * 0.1225, 0.27, 0.175], cor: "cor2" })),
  ],
};
