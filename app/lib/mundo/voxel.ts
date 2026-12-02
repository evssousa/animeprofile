// Ajudantes puros para montar partes "voxel" (grades de cubinhos) por código: caixas, esferas, arestas cortadas, degraus,
// desenhos estampados e receitas de tom (tecido, madeira, cabelo...). Sem three; tudo determinístico (mesmo texto em todo build:
// o "Atualizar kit" compara o texto do modelo). docs/plano-quarto-voxel-chibi.md, "Helpers".
import { comprimirVoxels, type Parte } from "./modelo";

export type Grade = { n: [number, number, number]; v: Uint8Array };

export function grade(nx: number, ny: number, nz: number): Grade {
  return { n: [nx, ny, nz], v: new Uint8Array(nx * ny * nz) };
}

const ix = (g: Grade, x: number, y: number, z: number) => x + g.n[0] * (z + g.n[2] * y);
const dentro = (g: Grade, x: number, y: number, z: number) => x >= 0 && y >= 0 && z >= 0 && x < g.n[0] && y < g.n[1] && z < g.n[2];
export const pega = (g: Grade, x: number, y: number, z: number) => (dentro(g, x, y, z) ? g.v[ix(g, x, y, z)] : 0);
export function poe(g: Grade, x: number, y: number, z: number, i: number) {
  if (dentro(g, x, y, z)) g.v[ix(g, x, y, z)] = i;
}

/** Preenche [x0, x1) × [y0, y1) × [z0, z1) com o índice i (0 apaga). */
export function caixa(g: Grade, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, i: number) {
  for (let y = y0; y < y1; y++) for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) poe(g, x, y, z, i);
}

/** Esfera de voxels (centro e raio em voxels; o centro pode ser fracionado). */
export function esfera(g: Grade, cx: number, cy: number, cz: number, r: number, i: number) {
  for (let y = 0; y < g.n[1]; y++)
    for (let z = 0; z < g.n[2]; z++)
      for (let x = 0; x < g.n[0]; x++) if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 + (z + 0.5 - cz) ** 2 <= r * r) poe(g, x, y, z, i);
}

/** Tira os voxels das arestas da grade (o "canto comido"): os que estão a menos de k do limite em pelo menos dois eixos. */
export function cortarArestas(g: Grade, k = 1, eixos: ("x" | "y" | "z")[] = ["x", "y", "z"]) {
  const [nx, ny, nz] = g.n;
  for (let y = 0; y < ny; y++)
    for (let z = 0; z < nz; z++)
      for (let x = 0; x < nx; x++) {
        let perto = 0;
        if (eixos.includes("x") && (x < k || x >= nx - k)) perto++;
        if (eixos.includes("y") && (y < k || y >= ny - k)) perto++;
        if (eixos.includes("z") && (z < k || z >= nz - k)) perto++;
        if (perto >= 2) g.v[ix(g, x, y, z)] = 0;
      }
}

/** Pirâmide de degraus no centro da grade: a base ocupa `base` voxels de lado e cada degrau tira `degrau` de cada lado. */
export function piramideDegraus(g: Grade, base: number, degrau: number, i: number, y0 = 0) {
  const [nx, , nz] = g.n;
  const x0 = Math.floor((nx - base) / 2);
  const z0 = Math.floor((nz - base) / 2);
  for (let k = 0, lado = base; lado > 0 && y0 + k < g.n[1]; k++, lado -= 2 * degrau) {
    const e = k * degrau;
    caixa(g, x0 + e, y0 + k, z0 + e, x0 + e + lado, y0 + k + 1, z0 + e + lado, i);
  }
}

/** Estampa um desenho ASCII numa face ("frente" = +z, "tras" = −z, "esq" = −x, "dir" = +x, "topo" = +y). A primeira linha é a de cima
 * (topo: a de trás). `mapa` liga cada caractere a um índice (0 apaga); caracteres fora do mapa são ignorados. `x`/`y` movem o desenho. */
export function estampar(g: Grade, face: "frente" | "tras" | "esq" | "dir" | "topo", linhas: string[], mapa: Record<string, number>, desloc: [number, number] = [0, 0]) {
  const [nx, ny, nz] = g.n;
  linhas.forEach((linha, r) => {
    [...linha].forEach((ch, c) => {
      const i = mapa[ch];
      if (i === undefined) return;
      const a = c + desloc[0];
      const b = r + desloc[1];
      if (face === "frente" || face === "tras") {
        const y = ny - 1 - b;
        const z = face === "frente" ? nz - 1 : 0;
        if (pega(g, a, y, z) || i === 0) poe(g, a, y, z, i);
      } else if (face === "esq" || face === "dir") {
        const y = ny - 1 - b;
        const x = face === "dir" ? nx - 1 : 0;
        if (pega(g, x, y, a) || i === 0) poe(g, x, y, a, i);
      } else if (pega(g, a, ny - 1, b) || i === 0) poe(g, a, ny - 1, b, i);
    });
  });
}

/** Deixa só a casca (voxels com algum vizinho vazio): economiza triângulos internos quando a peça é oca. */
export function esvaziar(g: Grade) {
  const copia = g.v.slice();
  const at = (x: number, y: number, z: number) => (dentro(g, x, y, z) ? copia[ix(g, x, y, z)] : 0);
  for (let y = 0; y < g.n[1]; y++)
    for (let z = 0; z < g.n[2]; z++)
      for (let x = 0; x < g.n[0]; x++) {
        if (!at(x, y, z)) continue;
        if (at(x - 1, y, z) && at(x + 1, y, z) && at(x, y - 1, z) && at(x, y + 1, z) && at(x, y, z - 1) && at(x, y, z + 1)) g.v[ix(g, x, y, z)] = 0;
      }
}

// ---------- tons ----------

/** Texto → número (FNV-1a) e gerador determinístico: nunca `Math.random` (o kit tem que sair igual em todo build). */
export function hash(texto: string): number {
  let h = 2166136261;
  for (let k = 0; k < texto.length; k++) {
    h ^= texto.charCodeAt(k);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
export function mulberry32(semente: number) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Paleta = { c: string; t: number }[];
/** Tom (−3 a +3) → índice da paleta (1 a 8). */
export type Tons = Record<number, number>;

/** Acrescenta à paleta a cor `c` nos tons pedidos e devolve o mapa tom → índice. */
export function tonsDe(pal: Paleta, c: string, tons: number[] = [-1, 0, 1]): Tons {
  const out: Tons = {};
  for (const t of tons) {
    const j = pal.findIndex((p) => p.c === c && p.t === t);
    if (j >= 0) out[t] = j + 1;
    else {
      pal.push({ c, t });
      out[t] = pal.length;
    }
  }
  return out;
}

export type Receita = "pele" | "cabelo" | "tecido" | "madeira" | "metal" | "liso";

/** Aplica a receita de tom nos voxels de índice `base` (o tom 0 da cor). `tons` traz os índices dos outros tons já na paleta. */
export function receita(g: Grade, nome: Receita, semente: string, base: number, tons: Tons) {
  const sorteio = mulberry32(hash(`${semente}:${nome}`));
  const [nx, ny, nz] = g.n;
  const eh = (x: number, y: number, z: number) => pega(g, x, y, z) === base;
  const vazioEm = (x: number, y: number, z: number) => (dentro(g, x, y, z) ? g.v[ix(g, x, y, z)] === 0 : true);
  const usa = (t: number) => tons[t] ?? tons[0] ?? base;
  const longo: "x" | "z" = nx >= nz ? "x" : "z";
  const altos: number[] = [];
  for (let y = 0; y < ny; y++) for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) if (eh(x, y, z)) altos.push(y);
  const yMax = altos.length ? Math.max(...altos) : 0;
  const yMin = altos.length ? Math.min(...altos) : 0;
  for (let y = 0; y < ny; y++)
    for (let z = 0; z < nz; z++)
      for (let x = 0; x < nx; x++) {
        if (!eh(x, y, z)) continue;
        const r = sorteio(); // sempre sorteia: o resultado de um voxel não depende dos outros
        const cima = vazioEm(x, y + 1, z);
        const baixo = vazioEm(x, y - 1, z);
        const lado = vazioEm(x - 1, y, z) || vazioEm(x + 1, y, z) || vazioEm(x, y, z - 1) || vazioEm(x, y, z + 1);
        let t = 0;
        switch (nome) {
          case "pele":
            break; // pele lisa: sem faixa escura embaixo (como na referência)
          case "cabelo":
            // laje de cima em manchas de 2 × 2 cubos claras e normais; embaixo e atrás mais escuro, com falhas escuras salpicadas
            if (y >= yMax - 1) t = hash(`${semente}:${x >> 1}:${z >> 1}`) % 3 === 0 ? 1 : 0;
            else if (y <= yMin + 1) t = -1;
            else if (r < 0.05) t = -1;
            break;
          case "tecido":
            if (cima) t = 1;
            else if (baixo || lado) t = -1;
            break;
          case "madeira":
            if (cima) t = 1;
            else if (((longo === "x" ? z : x) + y) % 3 === 0) t = -1;
            break;
          case "metal":
            if ((x + y + z) % 7 === 0) t = 2;
            break;
          case "liso":
            if (cima) t = 1;
            break;
        }
        g.v[ix(g, x, y, z)] = usa(t);
      }
}

// ---------- saída ----------

/** Grade → parte do modelo (calcula o tamanho `s` e comprime o RLE). `centro` em metros (centro da grade). */
export function parteVoxel(g: Grade, o: { t: number; ty?: number; centro: [number, number, number]; pal: Paleta; a?: Parte["a"]; osso?: Parte["osso"]; r?: [number, number, number] }): Parte {
  const [nx, ny, nz] = g.n;
  const ty = o.ty ?? o.t;
  const p: Parte = {
    f: "voxel",
    p: o.centro,
    s: [nx * o.t, ny * ty, nz * o.t],
    c: o.pal[0].c,
    vox: { t: o.t, ...(o.ty ? { ty: o.ty } : {}), n: [nx, ny, nz], pal: o.pal.map((q) => ({ c: q.c, t: q.t })), d: comprimirVoxels(g.v) },
  };
  if (o.a) p.a = o.a;
  if (o.osso) p.osso = o.osso;
  if (o.r) p.r = o.r;
  return p;
}
