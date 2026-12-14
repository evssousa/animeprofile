// Regras puras das telas de loja do painel (docs/plano-painel-molduras-emblemas-receita.md): abas, situação na Loja e
// validação do formulário. Datas do formulário estão no horário de Brasília e vão para o banco em UTC.

import { ICONES_EMBLEMA } from "../visual";

export const CATEGORIAS = ["comum", "especial", "animada", "evento"] as const;
export const RARIDADES = ["raro", "epico", "lendario"] as const;
export const MOEDAS = ["coins", "rubis"] as const;

export const ABAS_MOLDURA = [
  { id: "comum", rotulo: "Comuns" },
  { id: "especial", rotulo: "Especiais" },
  { id: "animada", rotulo: "Animadas" },
  { id: "evento", rotulo: "Eventos" },
  { id: "nivel", rotulo: "Por nível" },
] as const;
export type AbaMoldura = (typeof ABAS_MOLDURA)[number]["id"];

export const abaDaMoldura = (m: { categoria: string; nivel: number | null }): AbaMoldura =>
  m.nivel != null ? "nivel" : ((CATEGORIAS as readonly string[]).includes(m.categoria) ? (m.categoria as AbaMoldura) : "comum");

/** Prêmio de evento e de nível não se vende, então não tem o interruptor "À venda". */
export const vendavel = (aba: AbaMoldura) => aba !== "evento" && aba !== "nivel";

export type Periodo = "aberto" | "agendado" | "encerrado";
const utc = (s: string) => Date.parse(s.replace(" ", "T") + "Z");

export function periodo(de: string | null, ate: string | null, agora = Date.now()): Periodo {
  if (de && utc(de) > agora) return "agendado";
  if (ate && utc(ate) <= agora) return "encerrado";
  return "aberto";
}

export const emPromocao = (preco: number | null, ate: string | null, agora = Date.now()) => preco != null && !!ate && utc(ate) > agora;

/** UTC do banco → valor de um campo datetime-local, no horário de Brasília (UTC−3, sem horário de verão). */
export const paraCampo = (s: string | null) => (s ? new Date(utc(s) - 3 * 3_600_000).toISOString().slice(0, 16) : "");

export type DadosMoldura = {
  label: string; anime: string; description: string; category: (typeof CATEGORIAS)[number]; tier: (typeof RARIDADES)[number]; currency: (typeof MOEDAS)[number];
  image_url: string; scale: number; offset_x: number; offset_y: number; rotation: number;
  price: number; level_required: number | null; sort_order: number; available_from: Date | null; available_until: Date | null; promo_price: number | null; promo_until: Date | null;
};

/** Leitores dos campos do formulário; cada um anota o próprio erro em `erros`. */
function leitor(f: Record<string, unknown>) {
  const erros: Record<string, string> = {};
  const texto = (k: string, min: number, max: number) => {
    const v = String(f[k] ?? "").trim();
    if (v.length < min || v.length > max) erros[k] = min ? `De ${min} a ${max} letras.` : `Até ${max} letras.`;
    return v;
  };
  const inteiro = (k: string, min: number, max: number) => {
    const v = String(f[k] ?? "").trim();
    const n = Number(v);
    if (!v || !Number.isInteger(n) || n < min || n > max) erros[k] = `Número inteiro de ${min.toLocaleString("pt-BR")} a ${max.toLocaleString("pt-BR")}.`;
    return n;
  };
  const opcional = (k: string, min: number, max: number) => (String(f[k] ?? "").trim() ? inteiro(k, min, max) : null);
  // Faixas mais largas que os controles da tela: as molduras importadas não podem travar ao salvar.
  const numero = (k: string, min: number, max: number) => {
    const v = String(f[k] ?? "").trim();
    const n = Number(v);
    if (!v || !Number.isFinite(n) || n < min || n > max) erros[k] = `De ${min} a ${max}.`;
    return n;
  };
  const data = (k: string) => {
    const v = String(f[k] ?? "").trim();
    if (!v) return null;
    const d = new Date(`${v}:00-03:00`);
    if (Number.isNaN(d.getTime())) erros[k] = "Data inválida.";
    return d;
  };
  const opcao = <T extends string>(k: string, lista: readonly T[]) => {
    const v = String(f[k] ?? "") as T;
    if (!lista.includes(v)) erros[k] = "Escolha uma opção.";
    return v;
  };
  return { erros, texto, inteiro, opcional, numero, data, opcao };
}

/** Período e promoção, iguais para moldura e emblema. */
function conferirPeriodo(d: { price: number; promo_price: number | null; promo_until: Date | null; available_from: Date | null; available_until: Date | null }, erros: Record<string, string>) {
  if (d.available_from && d.available_until && d.available_until <= d.available_from) erros.available_until = "O fim precisa ser depois do começo.";
  if (d.promo_price != null) {
    if (d.promo_price >= d.price) erros.promo_price = "A promoção precisa ser menor que o preço.";
    if (!d.promo_until) erros.promo_until = "Diga até quando vale a promoção.";
  } else d.promo_until = null;
}

export function validarMoldura(f: Record<string, unknown>): { ok: true; dados: DadosMoldura } | { ok: false; erros: Record<string, string> } {
  const { erros, texto, inteiro, opcional, numero, data, opcao } = leitor(f);
  const dados: DadosMoldura = {
    label: texto("label", 2, 80),
    anime: texto("anime", 0, 80),
    description: texto("description", 0, 500),
    category: opcao("category", CATEGORIAS),
    tier: opcao("tier", RARIDADES),
    currency: opcao("currency", MOEDAS),
    image_url: String(f.image_url ?? "").trim(),
    scale: numero("scale", 20, 400),
    offset_x: numero("offset_x", -100, 100),
    offset_y: numero("offset_y", -100, 100),
    rotation: numero("rotation", -360, 360),
    price: inteiro("price", 0, 1_000_000),
    level_required: opcional("level_required", 1, 100),
    sort_order: inteiro("sort_order", -100_000, 100_000),
    available_from: data("available_from"),
    available_until: data("available_until"),
    promo_price: opcional("promo_price", 0, 1_000_000),
    promo_until: data("promo_until"),
  };
  if (!/^(\/|https:\/\/)\S{1,500}$/.test(dados.image_url)) erros.image_url = "Envie a imagem da moldura.";
  conferirPeriodo(dados, erros);
  return Object.keys(erros).length ? { ok: false, erros } : { ok: true, dados };
}

export const ID_MOLDURA = /^[a-z0-9-]{3,60}$/;

export type DadosCosmetico = {
  label: string; value: string; tint: string; category: (typeof CATEGORIAS)[number]; currency: (typeof MOEDAS)[number]; price: number;
  level_required: number | null; sort_order: number; available_from: Date | null; available_until: Date | null; promo_price: number | null; promo_until: Date | null;
};

/** Emblema de nick: o ícone só pode ser um dos que o site sabe desenhar. */
export function validarCosmetico(f: Record<string, unknown>): { ok: true; dados: DadosCosmetico } | { ok: false; erros: Record<string, string> } {
  const { erros, texto, inteiro, opcional, data, opcao } = leitor(f);
  const dados: DadosCosmetico = {
    label: texto("label", 2, 80),
    value: opcao("value", Object.keys(ICONES_EMBLEMA)),
    tint: String(f.tint ?? "").trim(),
    category: opcao("category", CATEGORIAS),
    currency: opcao("currency", MOEDAS),
    price: inteiro("price", 0, 1_000_000),
    level_required: opcional("level_required", 1, 100),
    sort_order: inteiro("sort_order", -100_000, 100_000),
    available_from: data("available_from"),
    available_until: data("available_until"),
    promo_price: opcional("promo_price", 0, 1_000_000),
    promo_until: data("promo_until"),
  };
  if (!/^#[0-9a-f]{6}$/i.test(dados.tint)) erros.tint = "Use o formato #rrggbb.";
  conferirPeriodo(dados, erros);
  return Object.keys(erros).length ? { ok: false, erros } : { ok: true, dados };
}

/** O check-in procura este emblema pelo nome (marco de 365 dias). */
export const NOME_PROTEGIDO = "Um ano de Anime Profile";

export type DadosPersonalizado = { name: string; description: string | null; emoji: string | null; image_url: string | null };

export function validarPersonalizado(f: Record<string, unknown>): { ok: true; dados: DadosPersonalizado } | { ok: false; erros: Record<string, string> } {
  const { erros, texto } = leitor(f);
  const name = texto("name", 2, 60);
  const description = texto("description", 0, 500) || null;
  const emoji = String(f.emoji ?? "").trim() || null;
  const image_url = String(f.image_url ?? "").trim() || null;
  if (emoji && emoji.length > 16) erros.emoji = "Só um emoji.";
  if (image_url && !/^(\/|https:\/\/)\S{1,500}$/.test(image_url)) erros.image_url = "Imagem inválida.";
  if (!emoji && !image_url) erros.emoji = "Ponha um emoji ou envie uma imagem.";
  return Object.keys(erros).length ? { ok: false, erros } : { ok: true, dados: { name, description, emoji, image_url } };
}
