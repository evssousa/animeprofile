// Peças do menu Animes: pôster, Top 10, linha de episódio do calendário, streaming, capa da temporada e o topo das fichas.
import type { ReactNode } from "react";
import { Link } from "react-router";
import { Selo } from "~/components/base";
import { FORMAT_PT, STREAMERS, airTime, genrePt, quandoSai, type StreamerKey } from "~/lib/anime";
import type { AiringItem, AnimeCard } from "~/server/anime/anime.server";

export function Cover({ src, color, className }: { src: string | null; color?: string | null; className: string }) {
  return src ? (
    <img src={src} alt="" loading="lazy" decoding="async" className={`${className} object-cover`} style={{ backgroundColor: color ?? undefined }} />
  ) : (
    <span className={`block ${className} bg-[linear-gradient(160deg,#2b2b2b,#0d0d0d)]`} aria-hidden />
  );
}

/** Onde assistir numa linha: bolinha na cor do serviço e o nome do primeiro. */
export const Streaming = ({ em }: { em: StreamerKey[] }) =>
  em[0] ? (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap text-ink-soft">
      <span className="size-2 shrink-0 rounded-[3px]" style={{ backgroundColor: STREAMERS[em[0]].color }} aria-hidden />
      {STREAMERS[em[0]].label}
    </span>
  ) : null;

export const SelosStreaming = ({ em, className = "" }: { em: StreamerKey[]; className?: string }) =>
  em.length > 0 ? (
    <ul aria-label="Onde assistir" className={`flex flex-wrap gap-1.5 ${className}`}>
      {em.map((s) => (
        <li key={s} className="rounded-lg px-2.5 py-1 text-[0.8rem] font-bold" style={{ backgroundColor: STREAMERS[s].color, color: STREAMERS[s].texto }}>
          {STREAMERS[s].label}
        </li>
      ))}
    </ul>
  ) : null;

/** Pôster com título e detalhes curtos (grades de temporada, busca, listas). `streaming`: mostra onde assistir embaixo. */
export function AnimePoster({ anime, detail, streaming = false }: { anime: Pick<AnimeCard, "url" | "title" | "cover" | "color" | "score" | "format" | "genres" | "streamers">; detail?: string; streaming?: boolean }) {
  const meta = detail ?? [anime.format ? (FORMAT_PT[anime.format] ?? anime.format) : null, anime.genres[0] ? genrePt(anime.genres[0]) : null].filter(Boolean).join(", ");
  return (
    <article className="group relative min-w-0">
      <div className="relative overflow-hidden rounded-[14px] sm:rounded-[18px]">
        <Cover src={anime.cover} color={anime.color} className="aspect-[2/3] w-full transition-transform duration-300 group-hover:scale-[1.03]" />
        {anime.score != null && <span className="absolute top-1.5 right-1.5 rounded-lg bg-night/85 px-1.5 py-0.5 text-xs font-bold text-white">{anime.score}%</span>}
      </div>
      <h3 className="mt-2 font-sans text-sm leading-snug font-semibold sm:text-[15px]">
        <Link to={anime.url} className="line-clamp-2 after:absolute after:inset-0 hover:underline">
          {anime.title}
        </Link>
      </h3>
      {meta && <p className="mt-0.5 text-xs text-ink-soft">{meta}</p>}
      {streaming && <Streaming em={anime.streamers} />}
    </article>
  );
}

/** `estreita`: ao lado de uma coluna lateral, 4 por linha em vez de 6. */
export function PosterGrid({ children, como: Como = "div", estreita = false }: { children: ReactNode; como?: "div" | "ul"; estreita?: boolean }) {
  return <Como className={`grid grid-cols-3 gap-x-3 gap-y-5.5 max-[350px]:grid-cols-2 sm:grid-cols-4 sm:gap-x-4.5 sm:gap-y-7.5 ${estreita ? "" : "lg:grid-cols-6"}`}>{children}</Como>;
}

/** Top 10: número, capa, nome e onde assistir. Colunas de 5: no celular rola de lado, no computador ficam as duas à vista. */
export function TopDez({ itens }: { itens: AnimeCard[] }) {
  return (
    <ol className="-mx-4 grid snap-x scroll-pl-4 auto-cols-[min(82vw,310px)] grid-flow-col grid-rows-[repeat(5,auto)] gap-x-4.5 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:auto-cols-fr md:gap-x-11 md:overflow-visible md:px-0 [&::-webkit-scrollbar]:hidden">
      {itens.map((a, i) => (
        <li key={a.id} className={`group relative grid snap-start grid-cols-[34px_54px_minmax(0,1fr)] items-center gap-3 py-2.5 md:grid-cols-[52px_60px_minmax(0,1fr)] md:gap-4 ${(i + 1) % 5 && i < itens.length - 1 ? "border-b border-line" : ""}`}>
          <span className="text-center font-display text-[31px] leading-none font-extrabold tracking-tighter text-link md:text-[42px]" aria-hidden>
            {i + 1}
          </span>
          <Cover src={a.cover} color={a.color} className="aspect-[2/3] w-full rounded-[10px]" />
          <div className="min-w-0">
            <h3 className="mb-1 font-sans text-[15px] leading-snug font-semibold md:text-[17px]">
              <Link to={a.url} className="line-clamp-2 after:absolute after:inset-0 hover:underline">
                <span className="sr-only">{i + 1}º lugar: </span>
                {a.title}
              </Link>
            </h3>
            <Streaming em={a.streamers} />
          </div>
        </li>
      ))}
    </ol>
  );
}

export const nomeEpisodio = (it: AiringItem) => (it.ate ? `Episódios ${it.episode} a ${it.ate}` : `Episódio ${it.episode}`);

/** Episódio no calendário: hora, capa, título e onde assistir. `saiu` esmaece a linha. */
export function LinhaEpisodio({ item, saiu }: { item: AiringItem; saiu: boolean }) {
  return (
    <li className="group relative grid grid-cols-[52px_50px_minmax(0,1fr)] items-center gap-3 border-b border-line py-2.5 md:grid-cols-[64px_58px_minmax(0,1fr)] md:gap-4 md:py-3">
      <time dateTime={item.airingAt} className={`font-display text-lg font-bold tabular-nums md:text-[22px] ${saiu ? "text-ink-soft" : ""}`}>
        {airTime(item.airingAt)}
      </time>
      <Cover src={item.anime.cover} color={item.anime.color} className={`aspect-[2/3] w-full rounded-[10px] ${saiu ? "opacity-55 saturate-[.35]" : ""}`} />
      <div className="min-w-0">
        <h3 className={`font-sans text-[15px] leading-snug font-semibold md:text-base ${saiu ? "text-ink-soft" : ""}`}>
          <Link to={item.anime.url} className="line-clamp-2 after:absolute after:inset-0 hover:underline">
            {item.anime.title}
          </Link>
        </h3>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-ink-soft">
          {nomeEpisodio(item)} <Streaming em={item.anime.streamers} />
        </p>
      </div>
    </li>
  );
}

/** Capa de /animes: arte larga no computador, pôster no celular. É a maior imagem da página (LCP). */
export function CapaTemporada({ anime: a, agora }: { anime: AnimeCard & { banner: string }; agora: number }) {
  const vem = a.nextAiringAt && Date.parse(a.nextAiringAt) > agora ? a.nextAiringAt : null;
  return (
    <article className="group relative -mx-4 flex min-h-[min(108vw,460px)] flex-col justify-end overflow-hidden bg-night text-white sm:mx-0 sm:min-h-[400px] sm:rounded-[28px]">
      <picture className="contents">
        <source media="(max-width: 639px)" srcSet={a.cover ?? a.banner} />
        <img src={a.banner} alt="" fetchPriority="high" decoding="async" className="absolute inset-0 size-full object-cover object-[50%_20%] transition-transform duration-500 group-hover:scale-[1.03] sm:object-[50%_40%]" />
      </picture>
      <div className="absolute inset-0 bg-[linear-gradient(transparent_20%,rgb(10_5_6/.74)_62%,rgb(10_5_6/.95))] sm:bg-[linear-gradient(90deg,rgb(10_5_6/.92),rgb(10_5_6/.55)_48%,transparent_80%)]" aria-hidden />
      <div className="z-1 px-4 pt-20 pb-5 sm:p-8">
        <Selo className="bg-gradient-brand">Em alta na temporada</Selo>
        <h2 className="mt-2.5 max-w-[17em] font-display text-[1.65rem] leading-[1.1] font-bold text-balance min-[360px]:text-3xl sm:text-4xl xl:text-[2.75rem]">
          <Link to={a.url} className="line-clamp-4 after:absolute after:inset-0">
            {a.title}
          </Link>
        </h2>
        {vem && (
          <p className="mt-2.5 text-sm text-[#e6dcdc] sm:text-base">
            Episódio {a.nextEpisode} {quandoSai(vem, agora)}
          </p>
        )}
        <SelosStreaming em={a.streamers} className="mt-3" />
      </div>
    </article>
  );
}

/**
 * Topo das fichas (anime e personagem): arte nítida, retrato por cima da borda e o título fora da arte. Sem arte larga, o próprio retrato
 * desfocado faz o fundo, mais baixo. `acoes` fica à direita do título quando há espaço; `pe` são as pílulas embaixo dele.
 */
export function TopoFicha({ arte, retrato, cor, alt, voltar, titulo, linhas, acoes, pe }: { arte: string | null; retrato: string | null; cor?: string | null; alt: string; voltar: { to: string; nome: string }; titulo: string; linhas: (string | null | false | undefined)[]; acoes?: ReactNode; pe?: ReactNode }) {
  return (
    <header>
      <div className={`relative -mx-4 overflow-hidden bg-night sm:mx-0 sm:rounded-[28px] ${arte ? "aspect-[2/1] sm:aspect-auto sm:h-64 xl:h-75" : "h-36 sm:h-44"}`} style={{ backgroundColor: cor ?? undefined }}>
        {arte ? (
          <img src={arte} alt="" fetchPriority="high" decoding="async" className="absolute inset-0 size-full object-cover object-[50%_25%]" />
        ) : (
          retrato && <img src={retrato} alt="" decoding="async" className="absolute inset-0 size-full scale-110 object-cover opacity-70 blur-2xl" />
        )}
      </div>
      <div className={`relative grid items-start gap-x-4 sm:grid-cols-[170px_minmax(0,1fr)] sm:gap-x-7 sm:px-8 xl:grid-cols-[200px_minmax(0,1fr)_auto] ${retrato ? "grid-cols-[92px_minmax(0,1fr)] min-[360px]:grid-cols-[112px_minmax(0,1fr)]" : "grid-cols-1"}`}>
        {retrato && (
          <img src={retrato} alt={alt} fetchPriority="high" className="-mt-16 aspect-[2/3] w-full rounded-2xl border-4 border-paper bg-paper object-cover sm:row-span-3 sm:-mt-27 sm:rounded-[22px] sm:border-6 xl:row-span-2 xl:-mt-32" />
        )}
        <div className="min-w-0 pt-3 sm:pt-5">
          <Link to={voltar.to} className="-my-1 inline-block max-w-full truncate py-1 text-sm font-bold text-link hover:underline">
            {voltar.nome}
          </Link>
          <h1 className="font-display text-[1.6rem] leading-[1.08] font-bold text-balance break-words min-[360px]:text-3xl xl:text-[2.75rem]">{titulo}</h1>
          {linhas.filter(Boolean).map((l) => (
            <p key={String(l)} className="mt-1.5 text-sm text-ink-soft sm:text-base">
              {l}
            </p>
          ))}
        </div>
        {acoes && <div className="col-span-full mt-4 sm:col-span-1 sm:col-start-2 xl:col-start-3 xl:row-start-1 xl:mt-7">{acoes}</div>}
        {pe && <div className="col-span-full mt-4 sm:col-span-1 sm:col-start-2 xl:col-span-2">{pe}</div>}
      </div>
    </header>
  );
}

/** Cartão "Ficha": pares de nome e valor, com o crédito no fim. */
export function CartaoFicha({ fatos, fonte }: { fatos: [string, string][]; fonte: string }) {
  return (
    <section aria-labelledby="ficha" className="rounded-3xl border border-line bg-surface px-5 pt-4.5 pb-1 shadow-card">
      <h2 id="ficha" className="mb-1.5 font-display text-xl font-bold">
        Ficha
      </h2>
      <dl className="divide-y divide-line text-sm">
        {fatos.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 py-2.5">
            <dt className="shrink-0 text-ink-soft">{k}</dt>
            <dd className="min-w-0 text-right font-semibold break-words">{v}</dd>
          </div>
        ))}
      </dl>
      <a href={fonte} target="_blank" rel="noreferrer" className="flex min-h-11 items-center border-t border-line text-sm font-bold text-link hover:underline">
        Ver no AniList
      </a>
    </section>
  );
}
