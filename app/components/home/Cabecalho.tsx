// Título de seção da home: uma linha só, com o "ver mais" na ponta. `claro`: sobre fundo sempre escuro (Otaku TV, pódio).
import type { ReactNode } from "react";
import { Link } from "react-router";
import { ChevronRight } from "lucide-react";

export const LINK_SECAO = "inline-flex min-h-11 shrink-0 items-center gap-0.5 text-sm font-semibold text-link hover:underline";

export function Cabecalho({ id, titulo, to, link, claro = false, menor = false, longo = false, children }: { id: string; titulo: string; to?: string; link?: string; claro?: boolean; menor?: boolean; /** Título comprido: letra um pouco menor no celular, para caber com o link. */ longo?: boolean; /** Botões na ponta, no lugar do link (use LINK_SECAO). */ children?: ReactNode }) {
  return (
    <div className={`flex items-center justify-between gap-3 ${menor ? "mb-2" : "mb-3 sm:mb-4"}`}>
      <h2 id={id} className={`font-display leading-tight font-bold ${menor ? "text-xl" : longo ? "text-[1.4rem] sm:text-3xl" : "text-[1.45rem] min-[360px]:text-[1.6rem] sm:text-3xl"}`}>
        {titulo}
      </h2>
      {to && link && (
        <Link to={to} className={`inline-flex min-h-11 shrink-0 items-center gap-0.5 text-sm font-semibold hover:underline ${claro ? "text-[#ffb3a9]" : "text-link"}`}>
          {link} <ChevronRight className="size-4" aria-hidden />
        </Link>
      )}
      {children}
    </div>
  );
}
