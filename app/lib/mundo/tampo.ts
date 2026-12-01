// Tampos: móveis de chão que aceitam itens pequenos em cima (kotatsu, escrivaninha, mesa, estante). Células do tampo,
// giro delas com a peça, achar a base de uma célula, levar e tirar os de cima junto. Puro (sem three).
// docs/plano-quarto-otaku.md, entrega 4, fatia A.
import type { ItemGrade, Peca } from "./grade";

type Cel = [number, number];

/** "i,j;i,j" → células locais (sem giro). NULL = todas as células da pegada; texto vazio = nenhuma. Ignora as que saem da pegada. */
export function lerCelulasTampo(s: string | null | undefined, w: number, d: number): Cel[] {
  const todas: Cel[] = [];
  for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) todas.push([i, j]);
  if (s === null || s === undefined) return todas;
  const out: Cel[] = [];
  for (const par of s.split(";")) {
    const [i, j] = par.split(",").map(Number);
    if (Number.isInteger(i) && Number.isInteger(j) && i >= 0 && j >= 0 && i < w && j < d && !out.some((c) => c[0] === i && c[1] === j)) out.push([i, j]);
  }
  return out;
}

/** Células → texto da coluna. Todas = null. */
export function escreverCelulasTampo(lista: Cel[], w: number, d: number): string | null {
  const validas = lerCelulasTampo(lista.map((c) => c.join(",")).join(";"), w, d);
  if (validas.length === w * d) return null;
  return validas
    .sort((a, b) => a[1] - b[1] || a[0] - b[0])
    .map((c) => c.join(","))
    .join(";");
}

export type DadosTampo = { kind: string; placement: string | null; category: string; w: number; d: number; h: number; surfaceH: number | null; surfaceCells: string | null; small: boolean };

/** Regras de tampo e de item pequeno. Devolve o problema, ou null. */
export function problemaDoTampo(i: DadosTampo): string | null {
  if (i.surfaceH !== null && i.surfaceH !== undefined) {
    if (i.kind !== "movel" || i.placement !== "chao") return "Só móvel de chão tem tampo.";
    if (i.category === "tapete") return "Tapete não tem tampo.";
    if (i.surfaceH < 0.1 || i.surfaceH > Math.min(2.4, i.h * 0.5 + 0.05)) return "Altura do tampo entre 0,10 m e a altura do item.";
    if (i.surfaceCells !== null && !lerCelulasTampo(i.surfaceCells, i.w, i.d).length) return "Marque pelo menos uma célula do tampo.";
    if (i.small) return "Item pequeno não tem tampo.";
  }
  if (i.small) {
    if (i.kind !== "movel" || i.placement !== "chao" || i.category === "tapete" || i.w !== 1 || i.d !== 1 || i.h > 2) return "Item pequeno ocupa 1 × 1 e tem até 2 de altura.";
  }
  return null;
}

/** Célula local do tampo (i, j) → deslocamento na pegada girada (dx, dy). Mesma convenção de `posicaoDaPeca` (giro em Y). */
export function girarCelula(i: number, j: number, w: number, d: number, rot: number): Cel {
  switch (((rot % 4) + 4) % 4) {
    case 1:
      return [j, w - 1 - i];
    case 2:
      return [w - 1 - i, d - 1 - j];
    case 3:
      return [d - 1 - j, i];
    default:
      return [i, j];
  }
}

/** Inverso de `girarCelula`: deslocamento na pegada → célula local. */
export function desgirarCelula(dx: number, dy: number, w: number, d: number, rot: number): Cel {
  switch (((rot % 4) + 4) % 4) {
    case 1:
      return [w - 1 - dy, dx];
    case 2:
      return [w - 1 - dx, d - 1 - dy];
    case 3:
      return [dy, d - 1 - dx];
    default:
      return [dx, dy];
  }
}

const temTampo = (it: ItemGrade | undefined): it is ItemGrade & { surfaceH: number } => Boolean(it && it.placement === "chao" && it.category !== "tapete" && typeof it.surfaceH === "number");

/** Célula local do tampo de uma base sob a célula (x, y) do chão, ou null se a célula não é do tampo. */
export function celulaLocalDoTampo(base: Peca, item: ItemGrade, x: number, y: number): Cel | null {
  const pw = base.rot % 2 ? item.d : item.w;
  const pd = base.rot % 2 ? item.w : item.d;
  const dx = x - base.x;
  const dy = y - base.y;
  if (dx < 0 || dy < 0 || dx >= pw || dy >= pd) return null;
  const [i, j] = desgirarCelula(dx, dy, item.w, item.d, base.rot);
  const tampo = item.tampo ?? lerCelulasTampo(null, item.w, item.d);
  return tampo.some((c) => c[0] === i && c[1] === j) ? [i, j] : null;
}

/** Célula do chão onde fica a célula local (i, j) do tampo da base. */
export function celulaDoMundoNoTampo(base: Peca, item: ItemGrade, i: number, j: number): { x: number; y: number } {
  const [dx, dy] = girarCelula(i, j, item.w, item.d, base.rot);
  return { x: base.x + dx, y: base.y + dy };
}

/** Índice da base (peça de chão com tampo) cuja célula de tampo cobre (x, y), ou null. */
export function baseEm(pecas: Peca[], itens: Map<number, ItemGrade>, x: number, y: number, ignorar?: Set<number>): number | null {
  for (let k = 0; k < pecas.length; k++) {
    const p = pecas[k];
    if (ignorar?.has(k) || p.surface !== "chao") continue;
    const it = itens.get(p.item);
    if (!temTampo(it)) continue;
    if (celulaLocalDoTampo(p, it, x, y)) return k;
  }
  return null;
}

/** Peça de chão (qualquer, não tapete) que ocupa a célula: para saber em cima de quem uma peça "sobre" está. */
function baseQualquerEm(pecas: Peca[], itens: Map<number, ItemGrade>, x: number, y: number): number | null {
  for (let k = 0; k < pecas.length; k++) {
    const p = pecas[k];
    if (p.surface !== "chao") continue;
    const it = itens.get(p.item);
    if (!it || it.category === "tapete") continue;
    const pw = p.rot % 2 ? it.d : it.w;
    const pd = p.rot % 2 ? it.w : it.d;
    if (x >= p.x && y >= p.y && x < p.x + pw && y < p.y + pd) return k;
  }
  return null;
}

/** Índices das peças "sobre" que estão em cima da base. */
export function deCima(pecas: Peca[], itens: Map<number, ItemGrade>, iBase: number): number[] {
  const out: number[] = [];
  pecas.forEach((p, k) => {
    if (p.surface === "sobre" && baseQualquerEm(pecas, itens, p.x, p.y) === iBase) out.push(k);
  });
  return out;
}

/** Troca a base por `novaBase` (movida ou girada) e leva junto os de cima, cada um na sua célula local do tampo. */
export function levarOsDeCima<T extends Peca>(pecas: T[], itens: Map<number, ItemGrade>, iBase: number, novaBase: T): T[] {
  const base = pecas[iBase];
  const item = itens.get(base.item);
  const cima = new Set(deCima(pecas, itens, iBase));
  const out = pecas.map((p, k) => (k === iBase ? novaBase : p));
  if (!item || !cima.size) return out;
  const dRot = (novaBase.rot - base.rot + 4) % 4;
  const fica: T[] = [];
  out.forEach((p, k) => {
    if (!cima.has(k)) return void fica.push(p);
    const local = celulaLocalDoTampo(base, item, p.x, p.y);
    if (!local) return; // não deveria acontecer: sai
    const c = celulaDoMundoNoTampo(novaBase, item, local[0], local[1]);
    fica.push({ ...p, x: c.x, y: c.y, rot: (p.rot + dRot) % 4 });
  });
  return fica;
}

/** Tira a peça e, se for base, os de cima junto. */
export function tirarComOsDeCima<T extends Peca>(pecas: T[], itens: Map<number, ItemGrade>, i: number): { pecas: T[]; junto: number } {
  const cima = new Set(pecas[i]?.surface === "chao" ? deCima(pecas, itens, i) : []);
  return { pecas: pecas.filter((_, k) => k !== i && !cima.has(k)), junto: cima.size };
}

/** Altura do tampo sob cada peça "sobre" (índice → metros). */
export function alturasSobre(pecas: Peca[], itens: Map<number, ItemGrade>): Map<number, number> {
  const m = new Map<number, number>();
  pecas.forEach((p, k) => {
    if (p.surface !== "sobre") return;
    const b = baseQualquerEm(pecas, itens, p.x, p.y);
    const h = b !== null ? itens.get(pecas[b].item)?.surfaceH : null;
    m.set(k, typeof h === "number" ? h : 0);
  });
  return m;
}
