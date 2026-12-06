// Estilo único dos itens de menu (lateral do site e painel /admin). Classes por extenso: o Tailwind precisa enxergar cada uma.
export const ROTULO_GRUPO = "px-3 pb-1 text-[0.7rem] font-bold tracking-[0.12em] text-ink-soft uppercase";
export const RAIL_TEXTO = "lg:sr-only xl:not-sr-only xl:mini:sr-only";
export const RAIL_ITEM = "lg:justify-center lg:px-0 xl:justify-start xl:px-3 xl:mini:justify-center xl:mini:px-0";

const BASE = "group relative flex items-center gap-3 rounded-xl px-3 text-[0.95rem] font-semibold focus-visible:outline-offset-[-2px] motion-safe:transition-colors motion-safe:duration-150";
const ATIVO = "bg-brand-soft text-brand before:absolute before:inset-y-2.5 before:left-0 before:w-[3px] before:rounded-full before:bg-brand dark:text-glow";
const NORMAL = "text-ink hover:bg-sunken";

/** `toque`: 44 px (gaveta do celular); senão 40 px. */
export const classeItem = (ativo: boolean, toque = false) => `${BASE} ${toque ? "h-11" : "h-10"} ${ativo ? ATIVO : NORMAL}`;
export const classeIcone = (ativo: boolean) => `size-5 shrink-0 ${ativo ? "" : "text-ink-soft group-hover:text-ink"}`;
