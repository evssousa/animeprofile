// Lugar do mundo otaku (quarto de teste, e depois o quarto de cada usuário e lugares públicos): tamanho, paredes,
// estilo (cores e luz) e as peças. Validação com zod e onde cada peça fica no mundo 3D. Puro (sem three).
// docs/plano-quarto-otaku.md, "Grade e colocação".
import { z } from "zod";
import { ID_CLIMAS, ID_PAPEIS, ID_PISOS, TAMANHOS } from "./estilos";
import { cabe, pegada, type ItemGrade, type LugarGrade, type Peca, type Superficie } from "./grade";
import { CELULA, NIVEL_PAREDE } from "./modelo";

const HEX = /^#[0-9a-fA-F]{6}$/;
const hex = z.string().regex(HEX);

export const TAMANHOS_QUARTO = TAMANHOS.map((t) => t.lado);
/** Peças por quarto (o de 16 × 16 tem o dobro do chão do de 12). */
export const MAX_PECAS = 200;
export const ALTURA_PAREDE = 2.75; // metros (11 níveis)
export const ESPESSURA_PAREDE = 0.14;

export const estiloSchema = z.object({
  chao: hex,
  parede: hex,
  luz: z.enum(["dia", "tarde", "noite"]),
  // comprados com AP (lib/mundo/estilos.ts); sem eles, tábuas, parede lisa e nenhum clima
  piso: z.enum(ID_PISOS).optional(),
  papel: z.enum(ID_PAPEIS).optional(),
  clima: z.enum(ID_CLIMAS).optional(),
});
export type Estilo = z.infer<typeof estiloSchema>;
export const ESTILO_PADRAO: Estilo = { chao: "#efe6d6", parede: "#e2e8f3", luz: "tarde" };

export const pecaLugarSchema = z.object({
  item: z.number().int().positive(),
  surface: z.enum(["chao", "parede_fundo", "parede_esq", "sobre"]),
  x: z.number().int().min(0).max(39),
  y: z.number().int().min(0).max(39),
  rot: z.number().int().min(0).max(3),
  variant: z.number().int().min(0).max(5),
  colors: z.array(hex).min(1).max(3).optional(),
});
export type PecaLugar = z.infer<typeof pecaLugarSchema>;

export const layoutSchema = z.object({
  w: z.number().int().min(6).max(16),
  d: z.number().int().min(6).max(16),
  estilo: estiloSchema,
  pecas: z.array(pecaLugarSchema).max(MAX_PECAS),
});
export type Layout = z.infer<typeof layoutSchema>;

/** Coluna `walls` ("fundo,esq") → superfícies de parede. */
export function superficiesDe(walls: string): Superficie[] {
  const out: Superficie[] = [];
  for (const w of walls.split(",").map((s) => s.trim())) {
    if (w === "fundo") out.push("parede_fundo");
    if (w === "esq") out.push("parede_esq");
  }
  return out;
}

export type ItemLugar = ItemGrade & { pontos?: { tipo: "sentar" | "deitar" | "usar"; p: [number, number, number]; r: number }[] };

/** Onde a origem do modelo da peça fica no mundo e o giro em Y (radianos). Chão: centro da pegada; parede: base na face;
 * "sobre": centro da célula, na altura do tampo da base. */
export function posicaoDaPeca(peca: Pick<Peca, "surface" | "x" | "y" | "rot">, item: Pick<ItemGrade, "w" | "d" | "h">, alturaTampo = 0): { pos: [number, number, number]; rotY: number } {
  if (peca.surface === "sobre") return { pos: [(peca.x + 0.5) * CELULA, alturaTampo, (peca.y + 0.5) * CELULA], rotY: (peca.rot * Math.PI) / 2 };
  if (peca.surface === "chao") {
    const p = pegada(item, peca.rot);
    return { pos: [(peca.x + p.w / 2) * CELULA, 0, (peca.y + p.d / 2) * CELULA], rotY: (peca.rot * Math.PI) / 2 };
  }
  if (peca.surface === "parede_fundo") return { pos: [(peca.x + item.w / 2) * CELULA, peca.y * NIVEL_PAREDE, 0], rotY: 0 };
  return { pos: [0, peca.y * NIVEL_PAREDE, (peca.x + item.w / 2) * CELULA], rotY: Math.PI / 2 };
}

/** Um ponto local do modelo (sentar, deitar) levado para o mundo, com o giro de quem senta. */
export function pontoNoMundo(peca: Pick<Peca, "surface" | "x" | "y" | "rot">, item: Pick<ItemGrade, "w" | "d" | "h">, ponto: { p: [number, number, number]; r: number }, alturaTampo = 0): { pos: [number, number, number]; rotY: number } {
  const b = posicaoDaPeca(peca, item, alturaTampo);
  const c = Math.cos(b.rotY);
  const s = Math.sin(b.rotY);
  const [px, py, pz] = ponto.p;
  return { pos: [b.pos[0] + px * c + pz * s, b.pos[1] + py, b.pos[2] - px * s + pz * c], rotY: b.rotY + (ponto.r * Math.PI) / 180 };
}

/** Célula do chão sob um ponto do mundo. */
export function celulaDoMundo(x: number, z: number): { x: number; y: number } {
  return { x: Math.floor(x / CELULA), y: Math.floor(z / CELULA) };
}

/** Centro de uma célula no mundo. */
export const centroDaCelula = (c: { x: number; y: number }): [number, number] => [(c.x + 0.5) * CELULA, (c.y + 0.5) * CELULA];

/** Confere o layout inteiro em duas passadas (primeiro chão e paredes, depois o que vai em cima de tampos, porque a base
 * pode vir depois no array). Devolve o problema, ou null. */
export function conferirLayout(lugar: LugarGrade, pecas: PecaLugar[], itens: Map<number, ItemGrade>): string | null {
  const aceitas: PecaLugar[] = [];
  for (const passada of [false, true]) {
    for (let i = 0; i < pecas.length; i++) {
      const p = pecas[i];
      if ((p.surface === "sobre") !== passada) continue;
      if (!itens.get(p.item)) return `A peça ${i + 1} usa um item que não existe mais.`;
      if (!cabe(lugar, aceitas, itens, p)) return `A peça ${i + 1} sai do quarto ou fica em cima de outra.`;
      aceitas.push(p);
    }
  }
  return null;
}

/** As peças que continuam cabendo (ao mudar o tamanho do quarto), na ordem original; base que sai leva os de cima. */
export function filtrarQueCabem(lugar: LugarGrade, pecas: PecaLugar[], itens: Map<number, ItemGrade>): { ficam: PecaLugar[]; fora: number } {
  const aceitas: PecaLugar[] = [];
  const ok = new Set<number>();
  for (const passada of [false, true])
    pecas.forEach((p, i) => {
      if ((p.surface === "sobre") !== passada || !itens.get(p.item)) return;
      if (cabe(lugar, aceitas, itens, p)) {
        aceitas.push(p);
        ok.add(i);
      }
    });
  const ficam = pecas.filter((_, i) => ok.has(i));
  return { ficam, fora: pecas.length - ficam.length };
}
