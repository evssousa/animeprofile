import type { ElementType, ReactNode } from "react";
import { PAGINA, PAGINA_SEM_TOPO } from "~/lib/layout";

/** Contêiner padrão das páginas. `semTopo`: logo depois de um PageHeader ou de uma faixa de capa. */
export function Pagina({ children, semTopo = false, className = "", as: Tag = "div" }: { children: ReactNode; semTopo?: boolean; className?: string; as?: ElementType }) {
  return <Tag className={`${semTopo ? PAGINA_SEM_TOPO : PAGINA} ${className}`.trim()}>{children}</Tag>;
}
