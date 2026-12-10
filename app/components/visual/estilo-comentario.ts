// Estilo do comentário: classes do invólucro por forma (escritas por inteiro para o Tailwind enxergar) e a cor nas variáveis
// --com (tema escuro) e --com-claro (tema claro). O `-mx-3 px-3` mantém o texto alinhado com os comentários sem estilo.
import type { CSSProperties } from "react";
import { ehFormaComentario } from "~/lib/visual-registro";

const BARRA = "-mx-3 px-3 py-2.5 rounded-r-xl border-l-[3px] border-[var(--com-claro)] dark:border-[var(--com)]";
/** Base das formas feitas em app.css (`ap-com-*`): margem negativa e folga que mantêm o texto alinhado, mais a cor do tema (`--b`). */
const B = "ap-com -mx-3 px-3 py-2.5";
const CLASSES = {
  barra: BARRA,
  contorno: "-mx-3 px-3 py-2.5 rounded-xl border border-[color-mix(in_oklab,var(--com-claro)_55%,transparent)] dark:border-[color-mix(in_oklab,var(--com)_55%,transparent)]",
  realce: `${BARRA} bg-[color-mix(in_oklab,var(--com-claro)_7%,transparent)] dark:bg-[color-mix(in_oklab,var(--com)_9%,transparent)]`,
  // As formas abaixo usam `--b` (a cor do tema atual, posta pela classe `ap-com` em app.css).
  neon: "ap-com -mx-3 px-3 py-2.5 rounded-xl border border-[var(--b)] shadow-[0_0_14px_color-mix(in_oklab,var(--b)_40%,transparent),inset_0_0_10px_color-mix(in_oklab,var(--b)_12%,transparent)]",
  pulso: "ap-com ap-com-pulso -mx-3 px-3 py-2.5 rounded-xl border border-[var(--b)]",
  manga: "ap-com -mx-3 mr-1 mb-1 px-3 py-2.5 rounded-md border-2 border-ink shadow-[4px_4px_0_var(--b)]",
  nevoa: "ap-com -mx-3 px-3 py-2.5 rounded-r-xl border-l-[3px] border-[var(--b)] bg-gradient-to-r from-[color-mix(in_oklab,var(--b)_20%,transparent)] to-transparent",
  aspas: "ap-com relative overflow-hidden -mx-3 px-3 py-2.5 rounded-xl border border-[color-mix(in_oklab,var(--b)_35%,transparent)] bg-[color-mix(in_oklab,var(--b)_6%,transparent)] before:pointer-events-none before:absolute before:-top-3 before:right-3 before:font-display before:text-7xl before:leading-none before:text-[var(--b)] before:opacity-25 before:content-['”']",
  balao: `${B} ap-com-balao`, reticula: `${B} ap-com-reticula`, acao: `${B} ap-com-acao`, kawaii: `${B} ap-com-kawaii`, dupla: `${B} ap-com-dupla`,
  fita: `${B} ap-com-fita`, cantos: `${B} ap-com-cantos`, vidro: `${B} ap-com-vidro`, brilho: `${B} ap-com-brilho`, estrelas: `${B} ap-com-estrelas`, arco: `${B} ap-com-arco`,
  pontilhado: "ap-com -mx-3 px-3 py-2.5 rounded-xl border-2 border-dashed border-[color-mix(in_oklab,var(--b)_70%,transparent)]",
} as const;

export type EstiloComentario = { forma: string; cor: string; corClara: string | null };

/** Classes e variáveis do invólucro; sem estilo (ou forma desconhecida) devolve null. */
export function estiloComentario(e?: EstiloComentario | null): { className: string; style: CSSProperties } | null {
  if (!e || !ehFormaComentario(e.forma)) return null;
  return { className: CLASSES[e.forma], style: { "--com": e.cor, "--com-claro": e.corClara ?? e.cor } as CSSProperties };
}
