// Boneco do mundo otaku em voxel chibi (cubinhos de 3,5 cm, ~1,33 m, cabeça de 0,56): ossos com pivôs fixos, corpo base em JSON,
// slots de roupa e o visual guardado ("look"). Puro (sem three): o servidor valida, o 3D desenha.
// docs/plano-quarto-visual-qg.md, "Boneco do QG no rig de 12 ossos".
import { z } from "zod";
import { SLOTS, type Slot } from "./categorias";
import { type Modelo, type Osso, type Parte, type ParteDoCorpo } from "./modelo";
import { caixa, cortarArestas, grade, parteVoxel, poe, receita, tonsDe, type Grade, type Paleta, type Receita } from "./voxel";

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

/** Pivô de cada osso, relativo ao pai (metros). O boneco olha para +z; o lado esquerdo dele é +x. Voxel chibi: grade de 3,5 cm. */
export const PIVO: Record<Osso, [number, number, number]> = {
  raiz: [0, 0, 0],
  quadril: [0, 0.315, 0],
  tronco: [0, 0, 0],
  cabeca: [0, 0.385, 0],
  braco_e: [0.28, 0.35, 0],
  braco_d: [-0.28, 0.35, 0],
  mao_e: [0, -0.245, 0],
  mao_d: [0, -0.245, 0],
  perna_e: [0.105, 0, 0],
  perna_d: [-0.105, 0, 0],
  pe_e: [0, -0.175, 0],
  pe_d: [0, -0.175, 0],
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

/** Cabeça chibi (16 voxels de lado): centro (no osso cabeca) e lado; o rosto é um plano de pixels na frente dela. */
export const CABECA = { centro: [0, 0.28, 0] as [number, number, number], lado: 0.56 };
export const ALTURA_BONECO = 1.33;
export const ALTURA_QUADRIL = PIVO.quadril[1];
/** Lado do cubinho do boneco, das roupas e dos acessórios (m). */
export const V = 0.035;
/** O rosto fica "pequeno e baixo" como no chibi: todas as linhas da textura descem este tanto (de 16). */
export const DESLOCA_ROSTO = 2;

export type ParteBase = { osso: Osso; corpo: ParteDoCorpo | null; parte: Parte };

const pele = "pele";
const CAMISETA_BASE = "#f3eef6";
const SHORT_BASE = "#8f86a3";
export const COR_MEIA_BASE = "#ece8f0";

/** Parte de cubinhos de uma cor só, com a receita de tom; `n` em voxels, `centro` em metros no osso. */
function bloco(osso: Osso, nome: string, n: [number, number, number], centro: [number, number, number], cor: string, rec: Receita, ajusta?: (g: Grade) => void): Parte {
  const g = grade(...n);
  caixa(g, 0, 0, 0, n[0], n[1], n[2], 1);
  ajusta?.(g);
  const pal: Paleta = [];
  const tons = tonsDe(pal, cor, [0, -1, 1]);
  g.v = g.v.map((i) => (i ? tons[0] : 0));
  receita(g, rec, `corpo:${osso}:${nome}`, tons[0], tons);
  return parteVoxel(g, { t: V, centro, pal, osso });
}

/** Corpo base do voxel chibi (sem itens): cabeça de 16 voxels sem pescoço, tronco, braços e pernas curtos; camiseta, short e meia por baixo. */
export const CORPO_BASE: ParteBase[] = [
  { osso: "tronco", corpo: "tronco", parte: bloco("tronco", "tronco", [12, 11, 7], [0, 0.1925, 0], CAMISETA_BASE, "tecido", (g) => cortarArestas(g, 1, ["x", "z"])) },
  ...(["braco_e", "braco_d"] as const).flatMap((o): ParteBase[] => [
    { osso: o, corpo: "tronco", parte: bloco(o, "manga", [4, 3, 4], [0, -0.0175, 0], CAMISETA_BASE, "tecido") },
    { osso: o, corpo: "bracos", parte: bloco(o, "braco", [4, 5, 4], [0, -0.1575, 0], pele, "pele") },
  ]),
  ...(["mao_e", "mao_d"] as const).map((o): ParteBase => ({ osso: o, corpo: null, parte: bloco(o, "mao", [4, 3, 4], [0, -0.0525, 0], pele, "pele") })),
  { osso: "cabeca", corpo: "cabeca", parte: bloco("cabeca", "cabeca", [16, 16, 16], [0, 0.28, 0], pele, "pele", (g) => cortarArestas(g, 1)) },
  ...(["perna_e", "perna_d"] as const).flatMap((o): ParteBase[] => [
    { osso: o, corpo: null, parte: bloco(o, "short", [5, 2, 6], [0, -0.035, 0], SHORT_BASE, "tecido") },
    { osso: o, corpo: "pernas", parte: bloco(o, "perna", [5, 3, 5], [0, -0.1225, 0], pele, "pele") },
  ]),
  ...(["pe_e", "pe_d"] as const).map((o): ParteBase => ({
    osso: o,
    corpo: "pes",
    // meia com o bico de cima da frente arredondado
    parte: bloco(o, "pe", [5, 4, 7], [0, -0.07, 0.035], COR_MEIA_BASE, "tecido", (g) => {
      for (let x = 0; x < 5; x++) poe(g, x, 3, 6, 0);
    }),
  })),
];

/** Alturas (em voxels, de 1 a 3) da franja do cabelo base, uma por coluna (18). */
const FRANJA = [1, 2, 3, 2, 1, 2, 3, 3, 2, 1, 2, 3, 2, 1, 2, 3, 2, 1];

/** Cabelo base, quando o slot "cabelo" está vazio: capa (2 fileiras de cima da cabeça, sobra de 1 voxel em volta), franja de "dentes" e nuca. */
export const CABELO_BASE: Parte[] = (() => {
  const pal: Paleta = [];
  const tons = tonsDe(pal, "cabelo", [0, -1, 1]);
  // capa 18 × 8 × 18: a capa de 5 camadas em cima (y 3 a 7) e os dentes da franja pendurados na fileira da frente (y 0 a 2)
  const capa = grade(18, 8, 18);
  caixa(capa, 0, 3, 0, 18, 8, 18, tons[0]);
  for (let x = 0; x < 18; x++) for (let z = 0; z < 18; z++) if (x === 0 || x === 17 || z === 0 || z === 17) poe(capa, x, 7, z, 0); // aresta de cima comida
  for (let x = 0; x < 18; x++) for (let y = 3 - FRANJA[x]; y < 3; y++) poe(capa, x, y, 17, tons[0]);
  receita(capa, "cabelo", "corpo:cabelo:capa", tons[0], tons);
  const tras = grade(18, 8, 2);
  caixa(tras, 0, 0, 0, 18, 8, 2, tons[0]);
  receita(tras, "cabelo", "corpo:cabelo:tras", tons[0], tons);
  return [
    parteVoxel(capa, { t: V, centro: [0, 0.525, 0], pal, osso: "cabeca" }),
    parteVoxel(tras, { t: V, centro: [0, 0.35, -0.2975], pal, osso: "cabeca" }),
  ];
})();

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
