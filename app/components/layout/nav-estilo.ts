// Estilo único dos itens de menu (lateral do site e painel /admin). Classes por extenso: o Tailwind precisa enxergar cada uma.
export const ROTULO_GRUPO = "px-3 pb-2 text-[11px] font-semibold tracking-[0.18em] text-ink-soft/70 uppercase";
export const RAIL_TEXTO = "lg:sr-only xl:not-sr-only xl:mini:sr-only";
export const RAIL_ITEM = "lg:justify-center lg:px-0 xl:justify-start xl:px-3 xl:mini:justify-center xl:mini:px-0";

const BASE = "group relative flex items-center gap-3 rounded-lg px-3 text-sm font-medium focus-visible:outline-offset-[-2px] motion-safe:transition-colors motion-safe:duration-150";
const ATIVO = "bg-gradient-brand shadow-glow";
const NORMAL = "text-ink/85 hover-soft hover:text-ink";

/** `toque`: 44 px (gaveta do celular); senão 40 px. */
export const classeItem = (ativo: boolean, toque = false) => `${BASE} ${toque ? "h-11" : "h-10"} ${ativo ? ATIVO : NORMAL}`;
export const classeIcone = (ativo: boolean) => `size-[18px] shrink-0 ${ativo ? "" : "text-ink-soft group-hover:text-ink"}`;
