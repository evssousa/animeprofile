// Boneco do mundo otaku em voxel chibi (cubinhos de 3,5 cm, ~1,33 m, cabeça de 0,56): ossos com pivôs fixos, corpo base em JSON,
// slots de roupa e o visual guardado ("look"). Puro (sem three): o servidor valida, o 3D desenha.
// docs/plano-quarto-visual-qg.md, "Boneco do QG no rig de 12 ossos".
import { z } from "zod";
import { MECHAS } from "./cabelo";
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

/** Pivô de cada osso, relativo ao pai (metros). O boneco olha para +z; o lado esquerdo dele é +x. Grade de cubos grandes de 5 cm
 * (como na referência do dono): sapato 3 + perna 8 = quadril em 11; tronco 9; cabeça 8. */
export const PIVO: Record<Osso, [number, number, number]> = {
  raiz: [0, 0, 0],
  quadril: [0, 0.55, 0],
  tronco: [0, 0, 0],
  cabeca: [0, 0.5, 0],
  braco_e: [0.25, 0.4, 0],
  braco_d: [-0.25, 0.4, 0],
  mao_e: [0, -0.4, 0],
  mao_d: [0, -0.4, 0],
  perna_e: [0.1, 0, 0],
  perna_d: [-0.1, 0, 0],
  pe_e: [0, -0.35, 0],
  pe_d: [0, -0.35, 0],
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

/** Cabeça de 8 cubos de lado: centro (no osso cabeca) e lado; o rosto é um plano de pixels na frente dela. */
export const CABECA = { centro: [0, 0.2, 0] as [number, number, number], lado: 0.4 };
export const ALTURA_BONECO = 1.45;
export const ALTURA_QUADRIL = PIVO.quadril[1];
/** Lado do cubo do boneco, das roupas e dos acessórios (m); a mesma grade dos móveis. */
export const V = 0.05;
/** A textura do rosto tem 16 × 16 pixels (2 por cubo); as linhas das tabelas descem este tanto. */
export const DESLOCA_ROSTO = 1;

export type ParteBase = { osso: Osso; corpo: ParteDoCorpo | null; parte: Parte };

const pele = "pele";
const CAMISETA_BASE = "#f3eef6";
const SHORT_BASE = "#8f86a3";
export const COR_MEIA_BASE = "#ece8f0";

/** Parte de cubinhos de uma cor só, com a receita de tom; `n` em voxels, `centro` em metros no osso. */
function bloco(osso: Osso, nome: string, n: [number, number, number], centro: [number, number, number], cor: string, rec: Receita, ajusta?: (g: Grade) => void, ty?: number): Parte {
  const g = grade(...n);
  caixa(g, 0, 0, 0, n[0], n[1], n[2], 1);
  ajusta?.(g);
  const pal: Paleta = [];
  const tons = tonsDe(pal, cor, [0, -1, 1]);
  g.v = g.v.map((i) => (i ? tons[0] : 0));
  receita(g, rec, `corpo:${osso}:${nome}`, tons[0], tons);
  return parteVoxel(g, { t: V, ...(ty ? { ty } : {}), centro, pal, osso });
}

/** Corpo base (sem itens), na grade de cubos grandes da referência: cabeça 8 × 8 × 8 sem pescoço, tronco 6 × 9 × 4, braços 3 × 8,
 * pernas 3 × 8 e pés 3 × 3 × 5; camiseta, short e meia por baixo. Mãos e pés são blocos simples. */
export const CORPO_BASE: ParteBase[] = [
  { osso: "tronco", corpo: "tronco", parte: bloco("tronco", "tronco", [7, 9, 4], [0, 0.23125, 0], CAMISETA_BASE, "tecido", undefined, (V * 9.25) / 9) },
  ...(["braco_e", "braco_d"] as const).flatMap((o): ParteBase[] => [
    { osso: o, corpo: "tronco", parte: bloco(o, "manga", [3, 3, 4], [0, -0.025, 0], CAMISETA_BASE, "tecido") },
    { osso: o, corpo: "bracos", parte: bloco(o, "braco", [3, 6, 4], [0, -0.25, 0], pele, "pele") },
  ]),
  ...(["mao_e", "mao_d"] as const).map((o): ParteBase => ({ osso: o, corpo: null, parte: bloco(o, "mao", [3, 3, 3], [0, -0.075, 0], pele, "pele") })),
  { osso: "cabeca", corpo: "cabeca", parte: bloco("cabeca", "cabeca", [8, 8, 8], [0, 0.2, 0], pele, "pele") },
  { osso: "cabeca", corpo: "cabeca", parte: bloco("cabeca", "pescoco", [2, 1, 2], [0, -0.025, 0.025], pele, "pele") }, // pescoço fino: 1 cubo de altura e 2 de largura (alinhado à grade)
  // orelhas: cubos que saem dos lados da cabeça, na frente da lateral do cabelo
  ...[-1, 1].map((l): ParteBase => ({ osso: "cabeca", corpo: "cabeca", parte: bloco("cabeca", `orelha${l}`, [1, 3, 2], [l * 0.225, 0.175, 0.1], pele, "pele") })),
  ...(["perna_e", "perna_d"] as const).flatMap((o): ParteBase[] => [
    { osso: o, corpo: null, parte: bloco(o, "short", [3, 2, 4], [0, -0.05, 0], SHORT_BASE, "tecido") },
    { osso: o, corpo: "pernas", parte: bloco(o, "perna", [3, 5, 4], [0, -0.225, 0], pele, "pele") },
  ]),
  ...(["pe_e", "pe_d"] as const).map((o): ParteBase => ({
    osso: o,
    corpo: "pes",
    // pé reto, de bico para a frente (o calçado é 1 cubo maior)
    parte: bloco(o, "pe", [3, 4, 5], [0, -0.1, 0.025], COR_MEIA_BASE, "tecido"),
  })),
];

/** Cabelo base, quando o slot "cabelo" está vazio: bloco alto por cima, nuca, lateral comprida de um lado e curta do outro (as
 * orelhas ficam de fora) e franja com uma mecha que cai de um lado só, como na referência. Coordenadas da cabeça (cubos): x 0 a 7 (esquerda
 * para a direita de quem olha), y 0 a 7 (de baixo para cima), z 0 a 7 (de trás para a frente). */
export const CABELO_BASE: Parte[] = (() => {
  const pal: Paleta = [];
  const tons = tonsDe(pal, "cabelo", [0, -1, 1]);
  const [x0, x1, y0, y1, z0, z1] = [-1, 9, 1, 11, -1, 10];
  const g = grade(x1 - x0, y1 - y0, z1 - z0);
  const c = (a: number, b: number, d: number, e: number, f: number, h: number) => caixa(g, a - x0, b - y0, d - z0, e - x0, f - y0, h - z0, tons[0]);
  c(-1, 7, -1, 9, 9, 9); // miolo do cabelo: 1 cubo maior que a cabeça em volta e 1 de beiral na frente
  c(0, 9, 0, 8, 11, 9); // laje de cima, recuada 1 cubo (degrau)
  c(-1, 6, 8, 3, 7, 9); // franja do lado esquerdo, rente ao rosto
  c(-1, 6, -1, 0, 7, 8); // têmporas
  c(8, 6, -1, 9, 7, 8);
  c(3, 5, 8, 8, 7, 10); // mecha grossa da direita, 1 cubo à frente
  c(3, 4, 8, 4, 5, 9); // dente (entre os olhos) da franja
  c(-1, 3, -1, 9, 7, 0); // nuca (sobe até o miolo, sem vão)
  c(1, 1, -1, 6, 3, 0); // ponta da nuca, mais estreita
  c(-1, 2, -1, 0, 6, 5); // desce atrás da orelha (esquerda de quem olha)
  c(-1, 1, -1, 0, 2, 2); // e termina em degrau
  c(8, 4, -1, 9, 6, 5);
  c(6, 4, 8, 8, 5, 9); // segundo dente, na ponta da franja
  receita(g, "cabelo", "corpo:cabelo", tons[0], tons);
  return [parteVoxel(g, { t: V, centro: [((x0 + x1) / 2 - 4) * V, 0.2 + ((y0 + y1) / 2 - 4) * V, ((z0 + z1) / 2 - 4) * V], pal, osso: "cabeca" })];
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

export const OLHOS = ["redondo", "brilhante", "gato", "sonolento", "feliz", "decidido", "simples", "grande", "cilios", "afiado", "piscadinha", "estrela", "coracao", "tonto", "vazio"] as const;
export const SOBRANCELHAS = ["normal", "alta", "brava", "triste", "grossa", "fina", "desconfiada", "nenhuma"] as const;
export const BOCAS = ["sorriso", "aberta", "gatinho", "reta", "surpresa", "sorrisao", "lingua", "dentinho", "triste", "ondulada", "nenhuma"] as const;
/** Desenhos por cima do rosto: até 3 ao mesmo tempo. */
export const MARCAS = ["sardas", "pinta", "cicatriz", "curativo", "lagrima", "bigodes", "pintura", "coracao", "estrela"] as const;
export const MAX_MARCAS = 3;
export type Olhos = (typeof OLHOS)[number];
export type Sobrancelha = (typeof SOBRANCELHAS)[number];
export type Boca = (typeof BOCAS)[number];
export type Marca = (typeof MARCAS)[number];

export const ROTULO_OLHOS: Record<Olhos, string> = { redondo: "Redondos", brilhante: "Brilhantes", gato: "De gato", sonolento: "Sonolentos", feliz: "Felizes", decidido: "Decididos", simples: "Pontinhos", grande: "Grandes", cilios: "Com cílios", afiado: "Afiados", piscadinha: "Piscadinha", estrela: "Estrelas", coracao: "Corações", tonto: "Tontos", vazio: "Sem íris" };
export const ROTULO_SOBRANCELHA: Record<Sobrancelha, string> = { normal: "Normal", alta: "Surpresa", brava: "Brava", triste: "Triste", grossa: "Grossa", fina: "Fina", desconfiada: "Desconfiada", nenhuma: "Sem" };
export const ROTULO_BOCA: Record<Boca, string> = { sorriso: "Sorriso", aberta: "Risada", gatinho: "Gatinho", reta: "Séria", surpresa: "Surpresa", sorrisao: "Sorrisão", lingua: "Língua de fora", dentinho: "Dentinho", triste: "Triste", ondulada: "Ondulada", nenhuma: "Sem boca" };
export const ROTULO_MARCA: Record<Marca, string> = { sardas: "Sardas", pinta: "Pintinha", cicatriz: "Cicatriz", curativo: "Curativo", lagrima: "Lágrima", bigodes: "Bigodes de gato", pintura: "Pintura", coracao: "Coraçãozinho", estrela: "Estrelinha" };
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
      // opcionais: os visuais guardados antes deles continuam valendo
      corOlhos2: hex.optional(), // o olho da direita de quem olha
      corCabelo2: hex.optional(),
      mechas: z.enum(MECHAS).optional(),
      marcas: z.array(z.enum(MARCAS)).max(MAX_MARCAS).optional(),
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
    base: { pele: "#f7c6a3", olhos: "simples", corOlhos: "#2f5fd0", sobrancelha: "nenhuma", boca: "nenhuma", bochecha: false, corCabelo: "#6c4a38" },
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
  if (rnd() < 0.25) Object.assign(base, { mechas: escolher(MECHAS, rnd), corCabelo2: escolher(paletas.cabelo, rnd) });
  if (rnd() < 0.2) base.marcas = [escolher(MARCAS, rnd)];
  return look;
}
