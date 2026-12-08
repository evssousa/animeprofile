// Pedaços compartilhados da tela de check-in: formatação, nomes e cores do baú, tempo que falta.
import type { NivelBau } from "~/lib/economia/regras";

export const nf = new Intl.NumberFormat("pt-BR");

export const NOME_BAU: Record<NivelBau, string> = { comum: "comum", bom: "bom", incomum: "incomum", raro: "raro", lendario: "lendário" };

/** Pílula do baú por nível (cores dos tokens; raro usa o roxo do site antigo). */
export const ESTILO_BAU: Record<NivelBau, string> = {
  comum: "bg-sunken text-ink-soft",
  bom: "bg-info-soft text-info",
  incomum: "bg-ok-soft text-ok",
  raro: "bg-[#efeafe] text-[#6d4fd6] dark:bg-[#2a2140] dark:text-[#c8b6ff]",
  lendario: "bg-coin-soft text-coin",
};

export function falta(proxima: string, agora: number) {
  const min = Math.max(0, Math.ceil((Date.parse(proxima) - agora) / 60_000));
  return min >= 60 ? `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")} min` : `${min} min`;
}

export const plural = (n: number, um: string, varios: string) => (n === 1 ? um : varios);
