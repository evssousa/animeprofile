// Boneco do mundo otaku no formato do QG (blocos, ~1,80 m, cabeça cúbica): ossos com pivôs fixos, corpo base em JSON,
// slots de roupa e o visual guardado ("look"). Puro (sem three): o servidor valida, o 3D desenha.
// docs/plano-quarto-visual-qg.md, "Boneco do QG no rig de 12 ossos".
import { z } from "zod";
import { SLOTS, type Slot } from "./categorias";
import { type Modelo, type Osso, type Parte, type ParteDoCorpo } from "./modelo";

/** Pai de cada osso (a raiz fica nos pés, no chão). */
export const PAI: Record<Osso, Osso | null> = {
  raiz: null,
  quadril: "raiz",
  tronco: "quadril",
  cabeca: "tronco",
  braco_e: "tronco",
  braco_d: "tronco",
  mao_e: "braco_e",
  mao_d: "braco_d",
  perna_e: "quadril",
  perna_d: "quadril",
  pe_e: "perna_e",
  pe_d: "perna_d",
};

/** Pivô de cada osso, relativo ao pai (metros). O boneco olha para +z; o lado esquerdo dele é +x. */
export const PIVO: Record<Osso, [number, number, number]> = {
  raiz: [0, 0, 0],
  quadril: [0, 0.68, 0],
  tronco: [0, 0, 0],
  cabeca: [0, 0.6, 0],
  braco_e: [0.3, 0.56, 0],
  braco_d: [-0.3, 0.56, 0],
  mao_e: [0, -0.44, 0],
  mao_d: [0, -0.44, 0],
  perna_e: [0.11, 0, 0],
  perna_d: [-0.11, 0, 0],
  pe_e: [0, -0.54, 0],
  pe_d: [0, -0.54, 0],
};

/** Ossos na ordem de montagem (pai antes do filho). */
export const ORDEM_OSSOS: Osso[] = ["raiz", "quadril", "tronco", "cabeca", "braco_e", "braco_d", "mao_e", "mao_d", "perna_e", "perna_d", "pe_e", "pe_d"];

/** Posição do pivô no boneco parado (soma dos pivôs até a raiz). */
export function pivoAbsoluto(o: Osso): [number, number, number] {
  const out: [number, number, number] = [0, 0, 0];
  let atual: Osso | null = o;
  while (atual) {
    const p = PIVO[atual];
    out[0] += p[0];
    out[1] += p[1];
    out[2] += p[2];
    atual = PAI[atual];
  }
  return out;
}

/** Cabeça cúbica: centro (no osso cabeca) e lado; o rosto é um plano de pixels na frente dela. */
export const CABECA = { centro: [0, 0.22, 0] as [number, number, number], lado: 0.4 };
export const ALTURA_BONECO = 1.8;
export const ALTURA_QUADRIL = PIVO.quadril[1];

export type ParteBase = { osso: Osso; corpo: ParteDoCorpo | null; parte: Parte };

const pele = "pele";
const CAMISETA_BASE = "#f3eef6";
const SHORT_BASE = "#8f86a3";
export const COR_MEIA_BASE = "#ece8f0";

const bloco = (p: [number, number, number], s: [number, number, number], c: string): Parte => ({ f: "caixa", p, s, c });

/** Corpo base do QG (sem itens): cabeça cúbica, tronco, braços e pernas de bloco; camiseta, short e meia lisos por baixo. */
export const CORPO_BASE: ParteBase[] = [
  { osso: "tronco", corpo: "tronco", parte: bloco([0, 0.3, 0], [0.44, 0.6, 0.26], CAMISETA_BASE) },
  { osso: "braco_e", corpo: "tronco", parte: bloco([0, -0.07, 0], [0.155, 0.14, 0.185], CAMISETA_BASE) },
  { osso: "braco_d", corpo: "tronco", parte: bloco([0, -0.07, 0], [0.155, 0.14, 0.185], CAMISETA_BASE) },
  { osso: "braco_e", corpo: "bracos", parte: bloco([0, -0.22, 0], [0.15, 0.44, 0.18], pele) },
  { osso: "braco_d", corpo: "bracos", parte: bloco([0, -0.22, 0], [0.15, 0.44, 0.18], pele) },
  { osso: "mao_e", corpo: null, parte: bloco([0, -0.06, 0], [0.155, 0.12, 0.185], pele) },
  { osso: "mao_d", corpo: null, parte: bloco([0, -0.06, 0], [0.155, 0.12, 0.185], pele) },
  { osso: "cabeca", corpo: "cabeca", parte: bloco([0, 0.01, 0], [0.18, 0.04, 0.18], pele) },
  { osso: "cabeca", corpo: "cabeca", parte: bloco([0, 0.22, 0], [0.4, 0.4, 0.4], pele) },
  { osso: "perna_e", corpo: null, parte: bloco([0, -0.08, 0], [0.205, 0.16, 0.225], SHORT_BASE) },
  { osso: "perna_d", corpo: null, parte: bloco([0, -0.08, 0], [0.205, 0.16, 0.225], SHORT_BASE) },
  { osso: "perna_e", corpo: "pernas", parte: bloco([0, -0.27, 0], [0.2, 0.54, 0.22], pele) },
  { osso: "perna_d", corpo: "pernas", parte: bloco([0, -0.27, 0], [0.2, 0.54, 0.22], pele) },
  { osso: "pe_e", corpo: "pes", parte: bloco([0, -0.07, 0.02], [0.21, 0.14, 0.26], COR_MEIA_BASE) },
  { osso: "pe_d", corpo: "pes", parte: bloco([0, -0.07, 0.02], [0.21, 0.14, 0.26], COR_MEIA_BASE) },
];

/** Cabelo do QG por baixo, quando o slot "cabelo" está vazio: placa de cima e placa de trás, na cor do cabelo. */
export const CABELO_BASE: Parte[] = [
  { f: "caixa", p: [0, 0.47, -0.01], s: [0.42, 0.1, 0.42], c: "cabelo" }, // encosta no topo da cabeça (sem sobrepor a frente)
  { f: "caixa", p: [0, 0.3, -0.17], s: [0.42, 0.26, 0.1], c: "cabelo" },
];

/** Cor do manequim (montador e miniaturas das roupas). */
export const COR_MANEQUIM = "#d9d4dc";

/** Osso onde as partes novas de uma roupa entram, pelo slot. */
export function ossoPadrao(slot: string | null): Osso {
  switch (slot) {
    case "cabelo":
    case "cabeca":
    case "rosto":
      return "cabeca";
    case "baixo":
    case "inteiro":
      return "quadril";
    case "calcado":
      return "pe_d";
    case "mao":
      return "mao_d";
    default:
      return "tronco";
  }
}

/** Slots que a câmera mostra de perto (cabeça) nas miniaturas e no montador. */
export const SLOTS_DA_CABECA: Slot[] = ["cabelo", "cabeca", "rosto"];

/** Roupa: até 40 partes e todas presas a um osso. Devolve o problema, ou null. */
export function problemaDaRoupa(m: Pick<Modelo, "partes">): string | null {
  if (m.partes.length > 40) return "Roupa tem no máximo 40 partes.";
  const i = m.partes.findIndex((p) => !p.osso);
  if (i >= 0) return `A parte ${i + 1} não está presa a um osso do boneco.`;
  return null;
}

// ---------- Visual (look) ----------

export const OLHOS = ["redondo", "brilhante", "gato", "sonolento", "feliz", "decidido"] as const;
export const SOBRANCELHAS = ["normal", "alta", "brava", "triste"] as const;
export const BOCAS = ["sorriso", "aberta", "gatinho", "reta", "surpresa"] as const;
export type Olhos = (typeof OLHOS)[number];
export type Sobrancelha = (typeof SOBRANCELHAS)[number];
export type Boca = (typeof BOCAS)[number];

export const ROTULO_OLHOS: Record<Olhos, string> = { redondo: "Redondos", brilhante: "Brilhantes", gato: "De gato", sonolento: "Sonolentos", feliz: "Felizes", decidido: "Decididos" };
export const ROTULO_SOBRANCELHA: Record<Sobrancelha, string> = { normal: "Normal", alta: "Surpresa", brava: "Brava", triste: "Triste" };
export const ROTULO_BOCA: Record<Boca, string> = { sorriso: "Sorriso", aberta: "Risada", gatinho: "Gatinho", reta: "Séria", surpresa: "Surpresa" };
export const CORES_OLHOS = ["#3a2a3a", "#5a3b2a", "#2f5fd0", "#4fb3e8", "#2e8b57", "#7ac74f", "#6a4fc4", "#c2352b", "#e75480", "#ffb020", "#00b8a9", "#9aa5b1"];

const HEX = /^#[0-9a-fA-F]{6}$/;
const hex = z.string().regex(HEX);

export const pecaSchema = z.object({
  item: z.number().int().positive(),
  variante: z.number().int().min(0).max(5),
  cores: z.array(hex).min(1).max(3).optional(),
});
export type Peca = z.infer<typeof pecaSchema>;

const ID_SLOTS = SLOTS.map((s) => s.id) as Slot[];

export const lookSchema = z
  .object({
    v: z.literal(1),
    base: z.object({
      pele: hex,
      olhos: z.enum(OLHOS),
      corOlhos: hex,
      sobrancelha: z.enum(SOBRANCELHAS),
      boca: z.enum(BOCAS),
      bochecha: z.boolean(),
      corCabelo: hex,
    }),
    slots: z.partialRecord(z.enum(ID_SLOTS as [Slot, ...Slot[]]), pecaSchema),
  })
  .superRefine((l, ctx) => {
    if (l.slots.inteiro && (l.slots.cima || l.slots.baixo)) ctx.addIssue({ code: "custom", path: ["slots", "inteiro"], message: "Roupa inteira não combina com peça de cima ou de baixo." });
  });
export type Look = z.infer<typeof lookSchema>;

export function lookPadrao(): Look {
  return {
    v: 1,
    base: { pele: "#f7c6a3", olhos: "brilhante", corOlhos: "#2f5fd0", sobrancelha: "normal", boca: "sorriso", bochecha: true, corCabelo: "#5a3b2a" },
    slots: {},
  };
}

/** Valida um visual vindo do banco ou do provador. */
export function lerLook(valor: unknown): { ok: true; look: Look } | { ok: false; erro: string } {
  let dado = valor;
  if (typeof valor === "string") {
    try {
      dado = JSON.parse(valor);
    } catch {
      return { ok: false, erro: "O visual não é um JSON válido." };
    }
  }
  const r = lookSchema.safeParse(dado);
  if (r.success) return { ok: true, look: r.data };
  const i = r.error.issues[0];
  return { ok: false, erro: `${i.path.join(".") || "visual"}: ${i.message}` };
}

/** Veste (ou tira, com null) uma peça num slot. A roupa inteira ocupa cima e baixo, e vice-versa. */
export function vestir(look: Look, slot: Slot, peca: Peca | null): Look {
  const slots = { ...look.slots };
  if (!peca) delete slots[slot];
  else {
    // "item" primeiro: o catálogo procura `"item":ID,` para saber se um item está vestido
    slots[slot] = { item: peca.item, variante: peca.variante, ...(peca.cores ? { cores: peca.cores } : {}) };
    if (slot === "inteiro") {
      delete slots.cima;
      delete slots.baixo;
    }
    if (slot === "cima" || slot === "baixo") delete slots.inteiro;
  }
  return { ...look, slots };
}

export type ItemVestivel = { id: number; slot: string | null; freeColors: boolean; model: Modelo };

/** Confere o visual contra o catálogo: item existe, é roupa do slot certo, variante e cores válidas. */
export function conferirLook(look: Look, itens: ItemVestivel[]): string | null {
  const porId = new Map(itens.map((i) => [i.id, i]));
  for (const [slot, peca] of Object.entries(look.slots) as [Slot, Peca][]) {
    const it = porId.get(peca.item);
    if (!it) return `O item do slot “${slot}” não existe mais.`;
    if (it.slot !== slot) return `O item ${peca.item} não vai no slot “${slot}”.`;
    if (peca.variante >= it.model.variantes.length) return `Variante inválida no slot “${slot}”.`;
    if (peca.cores && !it.freeColors) return `O item do slot “${slot}” não aceita cores livres.`;
  }
  return null;
}

/** Partes do corpo que as roupas vestidas escondem. */
export function escondidas(look: Pick<Look, "slots">, itens: Map<number, ItemVestivel>): Set<ParteDoCorpo> {
  const out = new Set<ParteDoCorpo>();
  for (const peca of Object.values(look.slots)) {
    const it = peca && itens.get(peca.item);
    for (const c of it?.model.esconde ?? []) out.add(c);
  }
  return out;
}

function escolher<T>(lista: readonly T[], rnd: () => number): T {
  return lista[Math.floor(rnd() * lista.length) % lista.length];
}

/** Visual aleatório: base sorteada e uma peça por slot (alguns slots ficam vazios de propósito). */
export function sortearLook(itens: ItemVestivel[], paletas: { pele: string[]; cabelo: string[] }, rnd: () => number = Math.random): Look {
  const base: Look["base"] = {
    pele: escolher(paletas.pele, rnd),
    olhos: escolher(OLHOS, rnd),
    corOlhos: escolher(CORES_OLHOS, rnd),
    sobrancelha: rnd() < 0.6 ? "normal" : escolher(SOBRANCELHAS, rnd),
    boca: escolher(BOCAS, rnd),
    bochecha: rnd() < 0.7,
    corCabelo: escolher(paletas.cabelo, rnd),
  };
  let look: Look = { v: 1, base, slots: {} };
  const chance: Partial<Record<Slot, number>> = { cabelo: 1, cima: 1, baixo: 1, calcado: 0.9, inteiro: 0.2, cabeca: 0.35, rosto: 0.2, pescoco: 0.2, costas: 0.2, mao: 0.25 };
  for (const slot of ID_SLOTS) {
    const opcoes = itens.filter((i) => i.slot === slot);
    if (!opcoes.length || rnd() >= (chance[slot] ?? 0)) continue;
    if ((slot === "cima" || slot === "baixo") && look.slots.inteiro) continue;
    const it = escolher(opcoes, rnd);
    look = vestir(look, slot, { item: it.id, variante: Math.floor(rnd() * it.model.variantes.length) % it.model.variantes.length });
  }
  return look;
}
