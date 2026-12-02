// Móveis do kit em cubos grandes de 5 cm (estilo voxel chibi das referências do dono): degraus, cantos comidos, tons suaves.
// Fatia E (os 8 de maior efeito); os outros 20 continuam em blocos até a fatia F. Cada peça é uma grade de cubos com a base
// no chão; coordenadas em metros (centro da pegada em x = z = 0, frente para +z). Tudo determinístico: o "Atualizar kit"
// compara o texto do modelo. docs/plano-quarto-voxel-chibi.md, "Fatia E".
import type { Parte } from "./modelo";
import { caixa, cortarArestas, esfera, grade, hash, mulberry32, parteVoxel, pega, poe, receita, type Grade, type Paleta, type Receita } from "./voxel";

export const T = 0.05;
type V3 = [number, number, number];
type K = (cor: string, tom?: number) => number;

export const r4 = (x: number) => Math.round(x * 10000) / 10000;

function paleta(): { pal: Paleta; k: K } {
  const pal: Paleta = [];
  const k: K = (c, t = 0) => {
    const j = pal.findIndex((p) => p.c === c && p.t === t);
    if (j >= 0) return j + 1;
    if (pal.length >= 8) throw new Error(`moveis-voxel: paleta cheia (${c})`);
    pal.push({ c, t });
    return pal.length;
  };
  return { pal, k };
}

type Opcoes = {
  /** Nome da peça (semente dos tons). */
  id: string;
  n: V3;
  /** Tamanho da pegada do móvel em cubos de 5 cm: [largura, profundidade]. */
  pegada: [number, number];
  /** Canto da peça: x e z em cubos a partir da borda esquerda e de trás da pegada; y em metros a partir do chão. */
  pos: [number, number, number];
  cor: string;
  t?: number;
  ty?: number;
  rec?: Receita;
  a?: Parte["a"];
  r?: V3;
  forma?: (g: Grade, k: K) => void;
  detalhe?: (g: Grade, k: K) => void;
};

/** Uma parte de cubos: caixa cheia da cor base, `forma` (o índice 1 é a cor base), tons da receita, `detalhe`. */
export function peca(o: Opcoes): Parte {
  const t = o.t ?? T;
  const ty = o.ty ?? t;
  const { pal, k } = paleta();
  const g = grade(...o.n);
  const base = k(o.cor, 0);
  caixa(g, 0, 0, 0, o.n[0], o.n[1], o.n[2], base);
  o.forma?.(g, k);
  receita(g, o.rec ?? "tecido", o.id, base, { 0: base, [-1]: k(o.cor, -1), 1: k(o.cor, 1) });
  o.detalhe?.(g, k);
  const [W, D] = o.pegada;
  const [x0, z0, y0] = o.pos;
  const cx = (x0 - W / 2) * T + (o.n[0] * t) / 2;
  const cz = (z0 - D / 2) * T + (o.n[2] * t) / 2;
  return parteVoxel(g, { t, ...(o.ty ? { ty: o.ty } : {}), centro: [r4(cx), r4(y0 + (o.n[1] * ty) / 2), r4(cz)], pal, ...(o.a ? { a: o.a } : {}), ...(o.r ? { r: o.r } : {}) });
}

/** Põe o voxel `i` na face da frente (+z) da coluna (x, y), no cubo mais à frente que existir. */
export function naFrente(g: Grade, x: number, y: number, i: number) {
  for (let z = g.n[2] - 1; z >= 0; z--)
    if (pega(g, x, y, z)) {
      poe(g, x, y, z, i);
      return;
    }
}

/** Tira os cantos de uma caixa já pintada com `idx`: voxels que ficam, em pelo menos dois lados "livres" ("+y", "-x"...), na camada de fora. */
export function cantos(g: Grade, [x0, y0, z0, x1, y1, z1]: [number, number, number, number, number, number], livres: string[], idx: number) {
  for (let y = y0; y < y1; y++)
    for (let z = z0; z < z1; z++)
      for (let x = x0; x < x1; x++) {
        if (pega(g, x, y, z) !== idx) continue;
        const lado = (s: string) =>
          (s === "-x" && x === x0) || (s === "+x" && x === x1 - 1) || (s === "-y" && y === y0) || (s === "+y" && y === y1 - 1) || (s === "-z" && z === z0) || (s === "+z" && z === z1 - 1);
        if (livres.filter(lado).length >= 2) poe(g, x, y, z, 0);
      }
}

/** Móvel de uma peça só, com várias cores (menos faces escondidas do que várias partes): `monta` pinta as regiões com `k(cor)`;
 * depois cada cor de `tons` recebe a sua receita. A primeira cor da lista é a da parte (precisa existir nas variantes). */
export function solido(o: { id: string; t?: number; n: V3; pegada: [number, number]; pos: [number, number, number]; ty?: number; tons: { cor: string; rec: Receita; com: number[] }[]; monta: (g: Grade, k: K) => void; detalhe?: (g: Grade, k: K) => void }): Parte {
  const t = o.t ?? T;
  const ty = o.ty ?? t;
  const { pal, k } = paleta();
  for (const c of o.tons) for (const tom of c.com) k(c.cor, tom);
  const g = grade(...o.n);
  o.monta(g, k);
  for (const c of o.tons) {
    const m: Record<number, number> = { 0: k(c.cor, 0) };
    for (const tom of c.com) m[tom] = k(c.cor, tom);
    receita(g, c.rec, `${o.id}:${c.cor}`, k(c.cor, 0), m);
  }
  o.detalhe?.(g, k);
  const [W, D] = o.pegada;
  const [x0, z0, y0] = o.pos;
  return parteVoxel(g, { t, ...(o.ty ? { ty: o.ty } : {}), centro: [r4((x0 - W / 2) * T + (o.n[0] * t) / 2), r4(y0 + (o.n[1] * ty) / 2), r4((z0 - D / 2) * T + (o.n[2] * t) / 2)], pal });
}

export const MADEIRA = "#a8774c";
export const ESCURO = "#1f1a24";
export const BRANCO = "#f6f1ea";
export const PRETO = "#3a2a3a";

/** Fábrica de peças de um móvel (nome e pegada fixos). */
export const fabrica = (slug: string, W: number, D: number) => (id: string, n: V3, x0: number, z0: number, y0: number, cor: string, extra: Partial<Opcoes> = {}) =>
  peca({ id: `${slug}:${id}`, n, pegada: [W, D], pos: [x0, z0, y0], cor, ...extra });

// ---------- sofá de nuvem: 38 × 17 cubos (1,9 × 0,85 m), tudo numa peça só; cubos de 5 × 5,25 cm (assento em 0,42) ----------
function sofa(): Parte[] {
  return [
    solido({
      id: "sofa-nuvem",
      n: [38, 19, 17],
      pegada: [38, 17],
      pos: [0, 0, 0],
      ty: 0.0525,
      tons: [
        { cor: "cor1", rec: "tecido", com: [-1, 1] },
        { cor: "cor2", rec: "tecido", com: [-1, 1] },
        { cor: "cor3", rec: "liso", com: [] },
      ],
      monta: (g, k) => {
        const c1 = k("cor1"), c2 = k("cor2"), c3 = k("cor3");
        caixa(g, 0, 0, 0, 38, 4, 17, c2); // base
        caixa(g, 0, 4, 0, 3, 13, 17, c2); // braços
        cantos(g, [0, 4, 0, 3, 13, 17], ["+y", "-x", "+z"], c2);
        caixa(g, 35, 4, 0, 38, 13, 17, c2);
        cantos(g, [35, 4, 0, 38, 13, 17], ["+y", "+x", "+z"], c2);
        caixa(g, 3, 4, 0, 35, 14, 4, c1); // encosto
        cantos(g, [3, 4, 0, 35, 14, 4], ["+y", "-z"], c1);
        caixa(g, 3, 4, 4, 18, 8, 17, c1); // almofadas do assento (topo em 0,42), com uma fresta no meio
        cantos(g, [3, 4, 4, 18, 8, 17], ["+y", "+z", "+x"], c1);
        caixa(g, 20, 4, 4, 35, 8, 17, c1);
        cantos(g, [20, 4, 4, 35, 8, 17], ["+y", "+z", "-x"], c1);
        caixa(g, 5, 8, 4, 12, 14, 6, c3); // almofadas soltas
        cantos(g, [5, 8, 4, 12, 14, 6], ["+y", "+x", "-x"], c3);
        caixa(g, 26, 8, 4, 33, 14, 6, c3);
        cantos(g, [26, 8, 4, 33, 14, 6], ["+y", "+x", "-x"], c3);
        // nuvens em cima do encosto: 5 bolas de cubos
        for (const [cx, cy, r] of [[5, 15.5, 3.2], [12, 16, 3.6], [19, 16.5, 3.9], [26, 16, 3.6], [33, 15.5, 3.2]] as const)
          for (let y = 14; y < 19; y++) for (let z = 0; z < 5; z++) for (let x = 0; x < 38; x++)
            if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 + (z + 0.5 - 2.5) ** 2 <= r * r) poe(g, x, y, z, c1);
      },
    }),
  ];
}

// ---------- cama com cabeceira de onigiri: 19 × 40 cubos (0,95 × 2,0 m) ----------
function cama(): Parte[] {
  const p = fabrica("cama-onigiri", 19, 40);
  return [
    // estrado, colchão, edredom (com faixa de alga) e travesseiro numa peça só
    solido({
      id: "cama-onigiri:corpo",
      n: [19, 10, 37],
      pegada: [19, 40],
      pos: [0, 3, 0],
      tons: [
        { cor: "cor2", rec: "madeira", com: [-1, 1] },
        { cor: BRANCO, rec: "tecido", com: [-1, 1] },
        { cor: "cor1", rec: "liso", com: [] },
      ],
      monta: (g, k) => {
        const m = k("cor2"), b = k(BRANCO);
        caixa(g, 0, 0, 0, 19, 5, 37, m); // estrado
        caixa(g, 1, 5, 1, 18, 8, 36, b); // colchão
        cantos(g, [1, 5, 1, 18, 8, 36], ["+y", "-x", "+x", "-z", "+z"], b);
        caixa(g, 0, 8, 13, 19, 10, 37, b); // edredom, um pouco maior que o colchão
        cantos(g, [0, 8, 13, 19, 10, 37], ["+y", "-x", "+x", "+z"], b);
        caixa(g, 3, 8, 2, 15, 10, 9, b); // travesseiro
        cantos(g, [3, 8, 2, 15, 10, 9], ["+y", "-x", "+x", "-z", "+z"], b);
      },
      detalhe: (g, k) => {
        for (let y = 8; y < 10; y++) for (let z = 27; z < 32; z++) for (let x = 0; x < 19; x++) if (pega(g, x, y, z)) poe(g, x, y, z, k("cor1")); // faixa de alga
      },
    }),
    // cabeceira: onigiri de degraus (triângulo em escada), com alga, olhinhos e boca
    p("cabeceira", [19, 18, 3], 0, 0, 0, "#ffffff", {
      rec: "liso",
      forma: (g) => {
        caixa(g, 0, 0, 0, 19, 18, 3, 0);
        for (let y = 0; y < 18; y++) {
          const meia = 9 - Math.floor(y / 2); // meia largura: 9 cubos embaixo, 1 no alto
          caixa(g, 9 - meia, y, 0, 10 + meia, y + 1, 3, 1);
        }
      },
      detalhe: (g, k) => {
        for (let y = 0; y < 5; y++) for (let x = 0; x < 19; x++) if (pega(g, x, y, 2)) poe(g, x, y, 2, k("cor1")); // alga na base
        for (const x of [7, 11]) for (const y of [9, 10]) poe(g, x, y, 2, k(ESCURO));
        for (const x of [8, 9, 10]) poe(g, x, 7, 2, k(ESCURO));
      },
    }),
  ];
}

// ---------- cadeira gamer de orelhinhas: 9 × 9 cubos (0,45 m) ----------
function cadeira(): Parte[] {
  const p = fabrica("cadeira-gamer-orelhinhas", 9, 9);
  const orelha = (g: Grade) => {
    caixa(g, 0, 2, 0, 3, 3, 2, 0);
    caixa(g, 0, 1, 0, 1, 2, 2, 0);
    caixa(g, 2, 1, 0, 3, 2, 2, 0);
  };
  return [
    p("rodinhas", [9, 1, 9], 0, 0, 0, PRETO, {
      rec: "liso",
      forma: (g) => {
        caixa(g, 0, 0, 0, 9, 1, 9, 0);
        for (const [x, z] of [[0, 4], [8, 4], [4, 0], [4, 8]]) caixa(g, x, 0, z, x + 1, 1, z + 1, 1);
      },
    }),
    p("base", [9, 1, 9], 0, 0, 0.05, PRETO, {
      rec: "liso",
      forma: (g) => {
        caixa(g, 0, 0, 0, 9, 1, 9, 0);
        caixa(g, 0, 0, 4, 9, 1, 5, 1);
        caixa(g, 4, 0, 0, 5, 1, 9, 1);
        for (const [x, z] of [[1, 1], [7, 1], [1, 7], [7, 7]]) caixa(g, x, 0, z, x + 1, 1, z + 1, 1);
      },
    }),
    p("haste", [1, 5, 1], 4, 4, 0.1, "#9aa5b1", { rec: "metal", a: "metal" }),
    p("assento", [9, 2, 9], 0, 0, 0.35, "cor1", { forma: (g) => cortarArestas(g, 1, ["x", "z"]) }),
    p("encosto", [9, 13, 2], 0, 0, 0.45, "cor1", {
      forma: (g) => cortarArestas(g, 1, ["x", "y"]),
      detalhe: (g, k) => caixa(g, 3, 1, 1, 6, 11, 2, k("cor2")), // listra de frente
    }),
    p("braco-e", [1, 2, 6], 0, 3, 0.45, "cor1"),
    p("braco-d", [1, 2, 6], 8, 3, 0.45, "cor1"),
    p("orelha-e", [3, 3, 2], 0, 0, 1.1, "cor1", { forma: orelha, detalhe: (g, k) => caixa(g, 1, 0, 1, 2, 2, 2, k("cor2")) }),
    p("orelha-d", [3, 3, 2], 6, 0, 1.1, "cor1", { forma: orelha, detalhe: (g, k) => caixa(g, 1, 0, 1, 2, 2, 2, k("cor2")) }),
  ];
}

// ---------- pufe de slime: 10 × 10 cubos (0,5 m) ----------
function pufe(): Parte[] {
  const p = fabrica("pufe-slime", 10, 10);
  return [
    p("poca", [10, 1, 10], 0, 0, 0, "cor1", {
      rec: "liso",
      forma: (g) => {
        caixa(g, 0, 0, 0, 10, 1, 10, 0);
        for (let z = 0; z < 10; z++) for (let x = 0; x < 10; x++) {
          const r = 4.4 + (hash(`pufe:${x}:${z}`) % 3) * 0.35;
          if ((x + 0.5 - 5) ** 2 + (z + 0.5 - 5) ** 2 <= r * r) poe(g, x, 0, z, 1);
        }
      },
    }),
    p("corpo", [10, 6, 10], 0, 0, 0.05, "cor1", {
      rec: "liso",
      a: "brilho",
      forma: (g) => {
        caixa(g, 0, 0, 0, 10, 6, 10, 0);
        for (let y = 0; y < 6; y++) for (let z = 0; z < 10; z++) for (let x = 0; x < 10; x++)
          if (((x + 0.5 - 5) / 5) ** 2 + ((y + 0.5) / 5.6) ** 2 + ((z + 0.5 - 5) / 5) ** 2 <= 1) poe(g, x, y, z, 1);
      },
      detalhe: (g, k) => {
        for (const x of [3, 6]) for (const y of [2, 3]) naFrente(g, x, y, k(PRETO));
        naFrente(g, 7, 4, k("#ffffff"));
        naFrente(g, 8, 4, k("#ffffff"));
      },
    }),
  ];
}

// ---------- kotatsu: 20 × 20 cubos (1,0 × 1,0 m), tampo em 0,42 ----------
function kotatsu(): Parte[] {
  const p = fabrica("kotatsu", 20, 20);
  const laranja = (id: string, x: number, z: number) =>
    p(id, [3, 3, 3], x, z, 0.42, "#ff8c42", { t: 0.035, rec: "liso", forma: (g) => { caixa(g, 0, 0, 0, 3, 3, 3, 0); esfera(g, 1.5, 1.5, 1.5, 1.6, 1); } });
  return [
    p("cobertor", [20, 7, 20], 0, 0, 0, "cor1", {
      forma: (g) => cortarArestas(g, 1, ["x", "z"]),
      detalhe: (g, k) => {
        for (let z = 0; z < 20; z++) for (let x = 0; x < 20; x++) if (pega(g, x, 0, z)) poe(g, x, 0, z, k("cor2")); // barra do cobertor
      },
    }),
    p("tampo", [18, 1, 18], 1, 1, 0.35, MADEIRA, { ty: 0.07, rec: "madeira" }),
    laranja("tangerina-1", 11, 11),
    laranja("tangerina-2", 14, 9),
    p("folha", [2, 1, 2], 11.5, 11.5, 0.525, "#2e8b57", { t: 0.025, rec: "liso" }),
  ];
}

// ---------- TV de tubo retrô sobre o rack: 19 × 9 cubos (0,95 × 0,45 m) ----------
function tv(): Parte[] {
  const p = fabrica("tv-tubo-retro", 19, 9);
  return [
    p("rack", [19, 8, 9], 0, 0, 0, "cor2", {
      rec: "madeira",
      detalhe: (g, k) => {
        caixa(g, 1, 1, 8, 9, 7, 9, k("cor2", -1)); // vãos da frente
        caixa(g, 10, 1, 8, 18, 7, 9, k("cor2", -1));
      },
    }),
    p("console", [6, 2, 4], 0, 2, 0.4, "#9aa5b1", { rec: "liso" }),
    p("tv", [12, 10, 8], 6, 0, 0.4, "cor1", {
      rec: "liso",
      forma: (g) => cortarArestas(g, 1),
      detalhe: (g, k) => {
        for (const y of [3, 6]) poe(g, 10, y, 7, k(PRETO)); // botões na lateral da frente
      },
    }),
    p("tela", [9, 7, 1], 7, 8, 0.5, "#8ecae6", {
      rec: "liso",
      a: "luz",
      detalhe: (g, k) => {
        for (let y = 0; y < 7; y += 2) for (let x = 0; x < 9; x++) poe(g, x, y, 0, k("#8ecae6", -1)); // linhas de varredura
      },
    }),
    p("antena-e", [1, 5, 1], 9, 4, 0.8, PRETO, { t: 0.025, rec: "liso", r: [0, 0, 25] }),
    p("antena-d", [1, 5, 1], 14, 4, 0.8, PRETO, { t: 0.025, rec: "liso", r: [0, 0, -25] }),
  ];
}

// ---------- sakura em vaso: 10 × 10 cubos de pegada (0,5 m), 1,45 m de altura ----------
function sakura(): Parte[] {
  const p = fabrica("sakura-vaso", 10, 10);
  return [
    p("vaso", [8, 7, 8], 1, 1, 0, "cor1", {
      rec: "liso",
      forma: (g) => {
        caixa(g, 0, 0, 0, 1, 2, 8, 0);
        caixa(g, 7, 0, 0, 8, 2, 8, 0);
        caixa(g, 0, 0, 0, 8, 2, 1, 0);
        caixa(g, 0, 0, 7, 8, 2, 8, 0);
      },
      detalhe: (g, k) => caixa(g, 1, 6, 1, 7, 7, 7, k("#5a3b2a")), // terra
    }),
    p("tronco", [8, 16, 8], 1, 1, 0.3, "#6b432b", {
      rec: "madeira",
      forma: (g) => {
        caixa(g, 0, 0, 0, 8, 16, 8, 0);
        caixa(g, 3, 0, 3, 5, 12, 5, 1);
        caixa(g, 1, 8, 3, 3, 10, 5, 1); // galho da esquerda, em degraus
        caixa(g, 0, 10, 3, 2, 12, 5, 1);
        caixa(g, 5, 9, 3, 7, 11, 5, 1); // galho da direita
        caixa(g, 6, 11, 3, 8, 13, 5, 1);
      },
    }),
    p("copa", [10, 10, 10], 0, 0, 0.85, "cor2", {
      rec: "liso",
      forma: (g, k) => {
        const sorteio = mulberry32(hash("sakura-vaso:flores"));
        const bolas = grade(10, 10, 10);
        for (const [cx, cy, cz, r] of [[5, 4, 5, 4.4], [2.8, 2.8, 5.5, 2.6], [7.3, 3.2, 3.7, 2.6], [5, 7.4, 5, 2.5], [3.6, 6.5, 3.2, 2.1]] as const) esfera(bolas, cx, cy, cz, r, 1);
        caixa(g, 0, 0, 0, 10, 10, 10, 0);
        for (let y = 0; y < 10; y++) for (let z = 0; z < 10; z++) for (let x = 0; x < 10; x++) {
          if (!pega(bolas, x, y, z)) continue;
          const s = sorteio();
          poe(g, x, y, z, s < 0.2 ? k("cor3") : s < 0.35 ? k("cor2", -1) : k("cor2"));
        }
      },
    }),
    p("petalas", [14, 1, 14], 0.1, 0.1, 0, "cor3", {
      t: 0.035,
      ty: 0.01,
      rec: "liso",
      forma: (g) => {
        caixa(g, 0, 0, 0, 14, 1, 14, 0);
        for (const [x, z] of [[1, 2], [12, 3], [2, 12], [11, 11]]) poe(g, x, 0, z, 1);
      },
    }),
  ];
}

// ---------- tapete de sakura: 38 × 38 cubos (1,9 m), 2 cm de espessura ----------
function tapete(): Parte[] {
  const p = fabrica("tapete-sakura", 38, 38);
  return [
    p("base", [38, 1, 38], 0, 0, 0, "cor1", {
      ty: 0.02,
      rec: "liso",
      forma: (g, k) => {
        cortarArestas(g, 2, ["x", "z"]);
        for (let z = 0; z < 38; z++) for (let x = 0; x < 38; x++) if (pega(g, x, 0, z) && (x < 2 || z < 2 || x >= 36 || z >= 36)) poe(g, x, 0, z, k("cor1", -1)); // borda mais escura
      },
      detalhe: (g, k) => {
        // flor de 5 pétalas (cor2) com miolo (cor3), no meio
        const cx = 19, cz = 19;
        for (let z = 0; z < 38; z++) for (let x = 0; x < 38; x++) {
          if (!pega(g, x, 0, z)) continue;
          if ((x + 0.5 - cx) ** 2 + (z + 0.5 - cz) ** 2 <= 2.6 * 2.6) {
            poe(g, x, 0, z, k("cor3"));
            continue;
          }
          for (let i = 0; i < 5; i++) {
            const a = ((-90 + i * 72) * Math.PI) / 180;
            if ((x + 0.5 - (cx + Math.cos(a) * 8)) ** 2 + (z + 0.5 - (cz + Math.sin(a) * 8)) ** 2 <= 4.3 * 4.3) poe(g, x, 0, z, k("cor2"));
          }
        }
      },
    }),
  ];
}

export const MOVEIS_VOXEL_E: Record<string, Parte[]> = {
  "sofa-nuvem": sofa(),
  "cama-onigiri": cama(),
  "cadeira-gamer-orelhinhas": cadeira(),
  "pufe-slime": pufe(),
  kotatsu: kotatsu(),
  "tv-tubo-retro": tv(),
  "sakura-vaso": sakura(),
  "tapete-sakura": tapete(),
};
