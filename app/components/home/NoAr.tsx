// "No ar hoje": linha do tempo dos episódios do dia. O que já saiu fica apagado e o próximo ganha destaque com o tempo que falta.
// `agora` vem do loader (o HTML do servidor e o do navegador saem iguais) e passa a andar no navegador.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router";
import { falta } from "~/components/economia/checkin/util";
import { airTime } from "~/lib/anime";
import type { AiringItem } from "~/server/anime/anime.server";
import { Cabecalho } from "./Cabecalho";

/** Duração de um episódio de TV: até lá, "Passando agora". */
const EPISODIO_MS = 24 * 60_000;
const inicio = (it: AiringItem) => Date.parse(it.airingAt);

/** Posição do episódio em destaque: o que está passando ou o próximo; -1 se todos já saíram. */
export const proximoNoAr = (itens: AiringItem[], agora: number) => itens.findIndex((it) => inicio(it) + EPISODIO_MS > agora);

export function NoAr({ itens, agora: doServidor }: { itens: AiringItem[]; agora: number }) {
  const [agora, setAgora] = useState(doServidor);
  const faixa = useRef<HTMLOListElement>(null);
  const prox = proximoNoAr(itens, agora);
  useEffect(() => {
    setAgora(Date.now());
    const t = setInterval(() => setAgora(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  // No celular a faixa já abre no próximo, com um pedacinho do anterior à vista. Só mexe na rolagem da faixa, nunca na da página.
  useEffect(() => {
    const f = faixa.current;
    const li = f?.children[prox] as HTMLElement | undefined;
    if (f && li) f.scrollLeft = li.offsetLeft - 28;
  }, [prox]);
  const colunas = itens.map((_, i) => (i === prox ? "minmax(0,2.5fr)" : "minmax(0,1fr)")).join(" ");
  return (
    <section aria-labelledby="no-ar">
      <Cabecalho id="no-ar" titulo="No ar hoje" to="/animes/calendario" link="Semana inteira" />
      <ol
        ref={faixa}
        style={{ "--colunas": colunas } as CSSProperties}
        className="relative -mx-4 grid grid-flow-col justify-start gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:-mx-8 sm:px-8 lg:-mx-14 lg:px-14 xl:mx-0 xl:grid-flow-row xl:grid-cols-(--colunas) xl:justify-stretch xl:gap-3.5 xl:overflow-visible xl:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {itens.map((it, i) => {
          const destaque = i === prox;
          const saiu = prox === -1 || i < prox;
          return (
            <li key={`${it.anime.id}-${it.episode}`} className={`group relative pt-8 ${destaque ? "w-64 min-[360px]:w-70 xl:w-auto" : "w-26 xl:w-auto"}`}>
              <span aria-hidden className="absolute top-2.5 left-0 -right-3 h-0.5 bg-line xl:-right-3.5 group-last:right-0" />
              <time dateTime={it.airingAt} className={`absolute top-0 left-0 bg-paper pr-2 font-display text-[15px] leading-[22px] font-bold tabular-nums ${destaque ? "text-link" : saiu ? "text-ink-soft" : ""}`}>
                {airTime(it.airingAt)}
              </time>
              {destaque ? (
                <div className="flex h-39 items-center gap-3.5 overflow-hidden rounded-[18px] border-2 border-brand bg-surface pr-3 xl:h-auto">
                  <Capa it={it} className="h-full w-26 xl:aspect-[2/3] xl:h-auto xl:w-28" />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-link">{inicio(it) <= agora ? "Passando agora" : `Em ${falta(it.airingAt, agora)}`}</p>
                    <h3 className="my-1 font-display text-lg leading-tight font-bold">
                      <Link to={it.anime.url} className="line-clamp-3 after:absolute after:inset-0 hover:underline">
                        {it.anime.title}
                      </Link>
                    </h3>
                    <p className="text-xs text-ink-soft">Episódio {it.episode}</p>
                  </div>
                </div>
              ) : (
                <>
                  <Capa it={it} className={`aspect-[2/3] w-full rounded-[14px] ${saiu ? "opacity-50 saturate-[.35]" : ""}`} />
                  <h3 className={`mt-2 font-sans text-[13px] leading-snug font-semibold ${saiu ? "text-ink-soft" : ""}`}>
                    <Link to={it.anime.url} className="line-clamp-2 after:absolute after:inset-0 hover:underline">
                      {it.anime.title}
                    </Link>
                  </h3>
                  <p className="text-xs text-ink-soft">{saiu ? "Já saiu" : `Ep. ${it.episode}`}</p>
                </>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

const Capa = ({ it, className }: { it: AiringItem; className: string }) =>
  it.anime.cover ? <img src={it.anime.cover} alt="" loading="lazy" decoding="async" className={`shrink-0 object-cover ${className}`} style={{ backgroundColor: it.anime.color ?? undefined }} /> : <span className={`block shrink-0 bg-sunken ${className}`} aria-hidden />;
