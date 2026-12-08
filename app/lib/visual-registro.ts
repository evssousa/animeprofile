// Registro dos valores visuais da personalização (docs/plano-loja-personalizacao.md). O banco guarda só uma CHAVE; o que ela significa
// (cores, recortes, classes) mora aqui, em lista fechada: nada do banco vira CSS sem passar por este arquivo. Puro, sem React.
import type { TipoLoja } from "./loja/regras";

type Tons = { brand: string; soft: string; link: string; glow: string };
/** Paleta de destaque: as 4 cores que o perfil troca (botão, fundo suave, link e brilho), uma versão por tema. `brand-ink` segue branco. */
export type Paleta = { nome: string; claro: Tons; escuro: Tons };

export const PALETAS = {
  sakura: { nome: "Sakura", claro: { brand: "#be185d", soft: "#fce7f3", link: "#be185d", glow: "#f9a8d4" }, escuro: { brand: "#db2777", soft: "#2a1220", link: "#f472b6", glow: "#f472b6" } },
  oceano: { nome: "Oceano", claro: { brand: "#1d5fc2", soft: "#e8f0fc", link: "#1d5fc2", glow: "#7fb0f5" }, escuro: { brand: "#2f6fd6", soft: "#17233a", link: "#79a8f2", glow: "#79a8f2" } },
  esmeralda: { nome: "Esmeralda", claro: { brand: "#047857", soft: "#e6f6ef", link: "#047857", glow: "#6ee7b7" }, escuro: { brand: "#047857", soft: "#10261d", link: "#34d399", glow: "#34d399" } },
  ametista: { nome: "Ametista", claro: { brand: "#6d28d9", soft: "#f1eafd", link: "#6d28d9", glow: "#c4b5fd" }, escuro: { brand: "#7c3aed", soft: "#1f1733", link: "#a78bfa", glow: "#a78bfa" } },
  ambar: { nome: "Âmbar", claro: { brand: "#b45309", soft: "#fdf3dc", link: "#9a4a08", glow: "#fcd34d" }, escuro: { brand: "#a85208", soft: "#2e2412", link: "#f0b04a", glow: "#f0b04a" } },
  turquesa: { nome: "Turquesa", claro: { brand: "#0f766e", soft: "#e6f7f5", link: "#0f766e", glow: "#5eead4" }, escuro: { brand: "#0d7d74", soft: "#102826", link: "#2dd4bf", glow: "#2dd4bf" } },
  grafite: { nome: "Grafite", claro: { brand: "#374151", soft: "#eef0f3", link: "#374151", glow: "#9ca3af" }, escuro: { brand: "#4b5563", soft: "#1f2329", link: "#cbd5e1", glow: "#cbd5e1" } },
} as const satisfies Record<string, Paleta>;
export type ChavePaleta = keyof typeof PALETAS;
export const ehPaleta = (c: unknown): c is ChavePaleta => typeof c === "string" && Object.hasOwn(PALETAS, c);

/** Variáveis `--p-*` que o `[data-paleta]` do app.css lê (as 8 cores da paleta). */
export function variaveisPaleta(chave: string): Record<string, string> | undefined {
  if (!ehPaleta(chave)) return undefined;
  const p = PALETAS[chave];
  return {
    "--p-brand-c": p.claro.brand, "--p-soft-c": p.claro.soft, "--p-link-c": p.claro.link, "--p-glow-c": p.claro.glow,
    "--p-brand-e": p.escuro.brand, "--p-soft-e": p.escuro.soft, "--p-link-e": p.escuro.link, "--p-glow-e": p.escuro.glow,
  };
}

const luz = (hex: string) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
/** Razão de contraste WCAG entre dois `#rrggbb`. */
export function contraste(a: string, b: string): number {
  const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

/** Registro de cada tipo que guarda uma chave. Tipo sem registro (moldura, cor, emblema e os que ainda não chegaram) não é validado aqui. */
const REGISTROS: Partial<Record<TipoLoja, Record<string, unknown>>> = { destaque: PALETAS };

/** A chave do item existe no registro do tipo? Tipo sem registro vale. */
export function chaveValida(tipo: TipoLoja, chave: string | undefined): boolean {
  const r = REGISTROS[tipo];
  return !r || (typeof chave === "string" && Object.hasOwn(r, chave));
}
