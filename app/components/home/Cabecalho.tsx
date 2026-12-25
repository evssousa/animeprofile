// Título de seção da home: uma linha só, com o "ver mais" na ponta. `claro`: sobre fundo sempre escuro (Otaku TV, pódio).
import { Link } from "react-router";
import { ChevronRight } from "lucide-react";

export function Cabecalho({ id, titulo, to, link, claro = false, menor = false }: { id: string; titulo: string; to?: string; link?: string; claro?: boolean; menor?: boolean }) {
  return (
    <div className={`flex items-center justify-between gap-3 ${menor ? "mb-2" : "mb-3 sm:mb-4"}`}>
      <h2 id={id} className={`font-display leading-tight font-bold ${menor ? "text-xl" : "text-[1.45rem] min-[360px]:text-[1.6rem] sm:text-3xl"}`}>
        {titulo}
      </h2>
      {to && link && (
        <Link to={to} className={`inline-flex min-h-11 shrink-0 items-center gap-0.5 text-sm font-semibold hover:underline ${claro ? "text-[#ffb3a9]" : "text-link"}`}>
          {link} <ChevronRight className="size-4" aria-hidden />
        </Link>
      )}
    </div>
  );
}
