// Pincel dos itens novos (dezembro de 2026): cada item é pintado em cubinhos com coordenadas simples, e as partes "voxel" do modelo
// (recorte, paleta, tons) saem daqui. Tudo determinístico. docs/plano-quarto-otaku-2.md.
import type { Osso, Parte } from "../modelo";
import { grade, hash, parteVoxel, poe, receita, type Paleta, type Receita } from "../voxel";

type Camada = NonNullable<Parte["a"]> | "normal";
const CAMADAS: Camada[] = ["normal", "brilho", "metal", "vidro", "luz"];

export type Pintor = {
  /** Caixa: canto (x, y, z), tamanho (largura, altura, fundo) e cor ("" apaga). */
  b: (x: number, y: number, z: number, w: number, h: number, d: number, cor: string) => void;
  /** Caixa com os cantos de pé (e os de cima, com `topo`) comidos em 1 cubo. */
  r: (x: number, y: number, z: number, w: number, h: number, d: number, cor: string, topo?: boolean) => void;
  /** Cilindro de pé: centro (x, z), raio, base e altura. `r2` = raio no alto (cone). */
  cil: (cx: number, cz: number, r: number, y: number, h: number, cor: string, r2?: number) => void;
  /** Elipsoide: centro e raios. */
  e: (cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, cor: string) => void;
  /** Desenho em letras num plano de frente (z fixo): a primeira linha é a de cima, `y` é a linha de baixo. */
  tela: (x: number, y: number, z: number, linhas: string[], cores: Record<string, string>, fundo?: number) => void;
  /** Desenho em letras deitado (y fixo): a primeira linha é a de trás. */
  chao: (x: number, y: number, z: number, linhas: string[], cores: Record<string, string>) => void;
  /** Troca o acabamento do que vem a seguir. */
  em: (c: Camada) => void;
  /** Sorteio fixo de 0 a n−1 para uma posição. */
  acaso: (n: number, ...pos: number[]) => number;
};

export type OpcoesPintar = {
  id: string;
  /** Lado do cubo (m). */
  t?: number;
  /** Onde fica o canto (0, 0, 0) da grade, em metros. */
  orig: [number, number, number];
  osso?: Osso;
  /** Receita de tom por cor (sem: cor1 a cor3 = tecido, o resto = liso). */
  rec?: Record<string, Receita>;
};

const r4 = (x: number) => Math.round(x * 10000) / 10000;

export function pintar(o: OpcoesPintar, f: (p: Pintor) => void): Parte[] {
  const t = o.t ?? 0.05;
  const camadas = new Map<Camada, Map<string, string>>();
  let atual: Camada = "normal";
  const chave = (x: number, y: number, z: number) => `${x},${y},${z}`;
  const pinta = (x: number, y: number, z: number, cor: string) => {
    const c = chave(x, y, z);
    for (const m of camadas.values()) m.delete(c);
    if (!cor) return;
    let m = camadas.get(atual);
    if (!m) camadas.set(atual, (m = new Map()));
    m.set(c, cor);
  };
  const p: Pintor = {
    b: (x, y, z, w, h, d, cor) => {
      for (let j = y; j < y + h; j++) for (let k = z; k < z + d; k++) for (let i = x; i < x + w; i++) pinta(i, j, k, cor);
    },
    r: (x, y, z, w, h, d, cor, topo = false) => {
      for (let j = y; j < y + h; j++) for (let k = z; k < z + d; k++) for (let i = x; i < x + w; i++) {
        const n = (i === x || i === x + w - 1 ? 1 : 0) + (k === z || k === z + d - 1 ? 1 : 0) + (topo && j === y + h - 1 ? 1 : 0);
        if (n < 2) pinta(i, j, k, cor);
      }
    },
    cil: (cx, cz, r, y, h, cor, r2 = r) => {
      const R = Math.ceil(Math.max(r, r2)) + 1;
      for (let j = 0; j < h; j++) {
        const q = r + ((r2 - r) * (j + 0.5)) / h;
        for (let k = Math.floor(cz - R); k <= cz + R; k++) for (let i = Math.floor(cx - R); i <= cx + R; i++) if (Math.hypot(i + 0.5 - cx, k + 0.5 - cz) <= q) pinta(i, y + j, k, cor);
      }
    },
    e: (cx, cy, cz, rx, ry, rz, cor) => {
      for (let j = Math.floor(cy - ry); j <= cy + ry; j++) for (let k = Math.floor(cz - rz); k <= cz + rz; k++) for (let i = Math.floor(cx - rx); i <= cx + rx; i++)
        if (((i + 0.5 - cx) / rx) ** 2 + ((j + 0.5 - cy) / ry) ** 2 + ((k + 0.5 - cz) / rz) ** 2 <= 1) pinta(i, j, k, cor);
    },
    tela: (x, y, z, linhas, cores, fundo = 1) => linhas.forEach((l, a) => [...l].forEach((ch, i) => { if (ch in cores) for (let k = 0; k < fundo; k++) pinta(x + i, y + linhas.length - 1 - a, z + k, cores[ch]); })),
    chao: (x, y, z, linhas, cores) => linhas.forEach((l, a) => [...l].forEach((ch, i) => { if (ch in cores) pinta(x + i, y, z + a, cores[ch]); })),
    em: (c) => void (atual = c),
    acaso: (n, ...pos) => hash(`${o.id}:${pos.join(":")}`) % n,
  };
  f(p);
  const partes: Parte[] = [];
  for (const a of CAMADAS) {
    const m = camadas.get(a);
    if (!m?.size) continue;
    // até 8 cores por parte
    const porCor = new Map<string, number[][]>();
    for (const [k, cor] of m) (porCor.get(cor) ?? porCor.set(cor, []).get(cor)!).push(k.split(",").map(Number));
    const cores = [...porCor.keys()];
    for (let i = 0; i < cores.length; i += 8) partes.push(...fechar(o, t, a, cores.slice(i, i + 8), porCor));
  }
  return partes;
}

function fechar(o: OpcoesPintar, t: number, a: Camada, cores: string[], porCor: Map<string, number[][]>): Parte[] {
  const todos = cores.flatMap((c) => porCor.get(c)!);
  const min = [0, 1, 2].map((e) => todos.reduce((n, v) => Math.min(n, v[e]), Infinity));
  const n = [0, 1, 2].map((e) => todos.reduce((q, v) => Math.max(q, v[e]), -Infinity) - min[e] + 1) as [number, number, number];
  // grade grande demais: divide ao meio no lado mais comprido
  if (n.some((q) => q > 48) || n[0] * n[1] * n[2] > 24_000) {
    const e = n.indexOf(Math.max(...n));
    const corte = min[e] + Math.floor(n[e] / 2);
    return [true, false].flatMap((antes) => {
      const lado = new Map(cores.map((c) => [c, porCor.get(c)!.filter((v) => v[e] < corte === antes)] as const).filter(([, l]) => l.length));
      return lado.size ? fechar(o, t, a, [...lado.keys()], new Map(lado)) : [];
    });
  }
  const g = grade(...n);
  const pal: Paleta = cores.map((c) => ({ c, t: 0 }));
  cores.forEach((c, i) => porCor.get(c)!.forEach(([x, y, z]) => poe(g, x - min[0], y - min[1], z - min[2], i + 1)));
  const rec = (c: string): Receita => o.rec?.[c] ?? (/^cor/.test(c) ? "tecido" : c === "cabelo" ? "cabelo" : "liso");
  const tons = cores.map(() => ({}) as Record<number, number>);
  // o que sobra da paleta vira tom claro e escuro, as cores do item primeiro
  const ordem = cores.map((_, i) => i).sort((x, y) => Number(/^#/.test(cores[x])) - Number(/^#/.test(cores[y])) || x - y);
  if (a !== "luz" && a !== "vidro")
    for (const tom of [1, -1]) for (const i of ordem) {
      const quer = rec(cores[i]);
      if (pal.length >= 8 || (tom === -1 && quer === "liso") || quer === "pele") continue;
      pal.push({ c: cores[i], t: quer === "metal" ? tom * 2 : tom });
      tons[i][quer === "metal" ? tom * 2 : tom] = pal.length;
    }
  cores.forEach((c, i) => receita(g, rec(c), `${o.id}:${c}`, i + 1, { 0: i + 1, ...tons[i] }));
  const centro = [0, 1, 2].map((e) => r4(o.orig[e] + (min[e] + n[e] / 2) * t)) as [number, number, number];
  return [parteVoxel(g, { t, centro, pal, ...(a !== "normal" ? { a } : {}), ...(o.osso ? { osso: o.osso } : {}) })];
}

