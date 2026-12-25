// "Top sequências", como no antigo: as 5 maiores sequências vivas, em um cartão próprio.
import { Link } from "react-router";
import { CARTAO } from "~/components/base";
import { AvatarMoldura } from "~/components/visual/AvatarMoldura";
import { NomeVisual } from "~/components/visual/NomeVisual";
import { linkFiltros } from "~/lib/ranking";
import type { TopSequencia } from "~/server/ranking/sequencias.server";
import { nf, plural } from "./util";

export function TopSequencias({ linhas }: { linhas: TopSequencia[] }) {
  if (!linhas.length) return null;
  return (
    <section aria-labelledby="titulo-top" className={`${CARTAO} rounded-3xl p-4 sm:p-6`}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="titulo-top" className="font-display text-xl font-bold">
          Top sequências
        </h2>
        <Link to={linkFiltros({ metrica: "checkin", periodo: "geral", escopo: "todos" })} className="inline-flex min-h-8 shrink-0 items-center text-sm font-semibold text-brand hover:underline dark:text-glow">
          Ver ranking
        </Link>
      </div>
      <ol className="mt-3 grid grid-cols-1 gap-1 lg:grid-cols-5 lg:gap-2">
        {linhas.map((l) => (
          <li key={l.username} className="min-w-0">
            <Link to={`/u/${l.username}`} className={`flex min-h-14 items-center gap-3 rounded-xl px-3 py-2 transition-colors ${l.voce ? "bg-brand-soft" : "bg-sunken/70 hover:bg-sunken"}`}>
              <AvatarMoldura src={l.avatar} nome={l.nome} tamanho={36} moldura={l.visual?.moldura} />
              <span className="min-w-0 flex-1">
                <span className="flex min-w-0 text-sm font-semibold">
                  <NomeVisual nome={l.nome} visual={l.visual ?? undefined} tamanhoEmblema={14} />
                </span>
                <span className="block text-xs text-ink-soft tabular-nums">
                  {l.posicao}º · <b className="text-ink">{nf.format(l.dias)}</b> {plural(l.dias, "dia", "dias")}
                  {l.voce && " · você"}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
