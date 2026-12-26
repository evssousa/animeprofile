// Categorias, coleções e cores do mundo otaku (painel e, depois, loja). docs/plano-quarto-otaku.md.

export const CATEGORIAS_MOVEL = [
  { id: "mascote", rotulo: "Mascotes" },
  { id: "cama", rotulo: "Camas" },
  { id: "mesa", rotulo: "Mesas" },
  { id: "cadeira", rotulo: "Cadeiras" },
  { id: "sofa", rotulo: "Sofás e pufes" },
  { id: "estante", rotulo: "Estantes" },
  { id: "colecao", rotulo: "Coleção" },
  { id: "tapete", rotulo: "Tapetes" },
  { id: "luz", rotulo: "Luzes" },
  { id: "planta", rotulo: "Plantas" },
  { id: "eletronico", rotulo: "Eletrônicos" },
  { id: "decoracao", rotulo: "Decoração" },
  { id: "poster", rotulo: "Pôsteres" },
  { id: "parede", rotulo: "Parede" },
] as const;
export type CategoriaMovel = (typeof CATEGORIAS_MOVEL)[number]["id"];

export const SLOTS = [
  { id: "cabelo", rotulo: "Cabelo" },
  { id: "cabeca", rotulo: "Cabeça" },
  { id: "rosto", rotulo: "Rosto" },
  { id: "cima", rotulo: "Cima" },
  { id: "baixo", rotulo: "Baixo" },
  { id: "inteiro", rotulo: "Inteiro" },
  { id: "calcado", rotulo: "Calçado" },
  { id: "pescoco", rotulo: "Pescoço" },
  { id: "costas", rotulo: "Costas" },
  { id: "mao", rotulo: "Mão" },
] as const;
export type Slot = (typeof SLOTS)[number]["id"];

export const COLECOES = [
  { id: "escola", rotulo: "Escola" },
  { id: "ninja", rotulo: "Ninja" },
  { id: "festival", rotulo: "Festival" },
  { id: "idol", rotulo: "Idol" },
  { id: "mecha", rotulo: "Mecha" },
  { id: "magia", rotulo: "Magia" },
  { id: "cafe", rotulo: "Café" },
] as const;
export type Colecao = (typeof COLECOES)[number]["id"];

export const STATUS_ITEM = ["draft", "active", "hidden"] as const;
export type StatusItem = (typeof STATUS_ITEM)[number];
export const ROTULO_STATUS: Record<StatusItem, string> = { draft: "Rascunho", active: "À venda", hidden: "Escondido" };

export const rotuloCategoria = (id: string) => CATEGORIAS_MOVEL.find((c) => c.id === id)?.rotulo ?? id;
export const rotuloSlot = (id: string | null) => SLOTS.find((c) => c.id === id)?.rotulo ?? id ?? "";
export const rotuloColecao = (id: string | null) => COLECOES.find((c) => c.id === id)?.rotulo ?? id ?? "";

/** Paletas prontas do quarto (chão e paredes). */
export const PALETA_CHAO = ["#efe6d6", "#e8c9a0", "#b07a54", "#f1e4d0", "#9aa5b1", "#c8e6c9", "#e8c3d0", "#a9d8f4", "#c98e64", "#8a5a3c", "#5a3f8a", "#2b2f63", "#3f2a3a"];
export const PALETA_PAREDE = ["#c9c9d1", "#fbe3ea", "#dbeafe", "#e0f2e9", "#fff3c4", "#e9ddff", "#f7f5f0", "#f4a6c1", "#c47a5e", "#3f6fa8", "#4a3f78", "#c2352b", "#2b2147"];

/** Pele (12) e cabelo (24, anime) do boneco. */
export const PALETA_PELE = ["#ffe3d3", "#fcd5bf", "#f7c6a3", "#eab38a", "#dca27a", "#c98e64", "#b57a52", "#9c6644", "#845436", "#6b432b", "#ffe9e0", "#f2d0c4"];
/** Peles de fantasia (fada, duende, fantasma): escolhidas à mão, fora do sorteio. */
export const PELES_FANTASIA = ["#cdb7f2", "#a8d8f0", "#a9d99a", "#f7b3cb", "#c9cdd6", "#e8705f", "#f2d16b", "#6f7fb8"];
export const PALETA_CABELO = ["#2b2b2b", "#5a3b2a", "#8b5a2b", "#d9a066", "#f2d16b", "#fff1a8", "#f4a6c1", "#e75480", "#c2352b", "#ff8c42", "#7ac74f", "#2e8b57", "#4fb3e8", "#2f5fd0", "#6a4fc4", "#b388eb", "#ffffff", "#c0c0c0", "#9aa5b1", "#ff6f91", "#00b8a9", "#ffd166", "#3a2a3a", "#8ecae6"];

/** Cor de seleção (brilho da peça e da parte escolhidas). Visual do QG: sem contorno. */
export const COR_SELECAO = "#ff9a90";

export type Luz = "dia" | "tarde" | "noite";
