// Estilo do comentário: classes do invólucro por forma (escritas por inteiro para o Tailwind enxergar) e a cor nas variáveis
// --com (tema escuro) e --com-claro (tema claro). O `-mx-3 px-3` mantém o texto alinhado com os comentários sem estilo.
import type { CSSProperties } from "react";
import { ehFormaComentario } from "~/lib/visual-registro";

const BARRA = "-mx-3 px-3 py-2.5 rounded-r-xl border-l-[3px] border-[var(--com-claro)] dark:border-[var(--com)]";
const CLASSES = {
  barra: BARRA,
  contorno: "-mx-3 px-3 py-2.5 rounded-xl border border-[color-mix(in_oklab,var(--com-claro)_55%,transparent)] dark:border-[color-mix(in_oklab,var(--com)_55%,transparent)]",
  realce: `${BARRA} bg-[color-mix(in_oklab,var(--com-claro)_7%,transparent)] dark:bg-[color-mix(in_oklab,var(--com)_9%,transparent)]`,
} as const;

export type EstiloComentario = { forma: string; cor: string; corClara: string | null };

/** Classes e variáveis do invólucro; sem estilo (ou forma desconhecida) devolve null. */
export function estiloComentario(e?: EstiloComentario | null): { className: string; style: CSSProperties } | null {
  if (!e || !ehFormaComentario(e.forma)) return null;
  return { className: CLASSES[e.forma], style: { "--com": e.cor, "--com-claro": e.corClara ?? e.cor } as CSSProperties };
}
