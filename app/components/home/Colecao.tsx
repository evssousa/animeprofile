// Fim da home: Otaku TV (sala sempre escura, com a cor do vídeo no fundo), figurinhas e o pódio do mês.
import { Link } from "react-router";
import { Play } from "lucide-react";
import { Carta } from "~/components/Carta";
import { ytThumb } from "~/components/otaku-tv";
import { Podio } from "~/components/ranking/Podio";
import { Cena } from "~/components/recompensas/Bau";
import { mini } from "~/lib/images";
import type { PodioItem } from "~/server/economia/podio.server";
import type { collectionTeaser } from "~/server/stickers/stickers.server";
import type { latestTvVideos } from "~/server/tv/tv.server";
import { Cabecalho } from "./Cabecalho";

const FAIXA = "flex snap-x scroll-pl-4 gap-3 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

export function OtakuTv({ videos }: { videos: Awaited<ReturnType<typeof latestTvVideos>> }) {
  const [main, ...rest] = videos;
  const href = (id: string) => `/otaku-tv?v=${id}`;
  return (
    <section aria-labelledby="otaku-tv" className="relative isolate -mx-4 overflow-hidden bg-[#0b0809] px-4 pt-5 pb-6 text-[#f5f0f0] sm:mx-0 sm:rounded-[32px] sm:p-8">
      <img src={ytThumb(main.id, "mq")} alt="" aria-hidden loading="lazy" className="absolute -top-1/4 -left-1/4 -z-1 size-full object-cover opacity-40 blur-[60px] saturate-150" />
      <Cabecalho id="otaku-tv" titulo="Otaku TV" to="/otaku-tv" link="Ver vídeos" claro />
      <div className={`grid grid-cols-1 gap-3.5 lg:gap-5.5 ${rest.length ? "lg:grid-cols-[minmax(0,1fr)_290px]" : ""}`}>
        <article className="group relative grid grid-cols-1 self-start overflow-hidden rounded-[18px] shadow-[0_20px_60px_rgb(0_0_0/0.6)] ring-1 ring-white/12">
          {/* A miniatura do YouTube é 4:3 com faixas pretas em cima e embaixo; o corte em 16:9 tira as faixas. */}
          <img src={ytThumb(main.id)} alt="" loading="lazy" className="col-start-1 row-start-1 aspect-video w-full object-cover" />
          <span aria-hidden className="absolute inset-x-0 top-1/3 bottom-0 bg-[linear-gradient(transparent,rgb(0_0_0/.9))]" />
          <span aria-hidden className="absolute top-[36%] left-1/2 grid size-13 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-[#111] transition-transform group-hover:scale-105 sm:top-[45%] sm:size-19">
            <Play className="ml-1 size-6 fill-current sm:size-7" />
          </span>
          <h3 className="z-1 col-start-1 row-start-1 self-end px-4 pb-3.5 font-display text-base leading-tight font-bold sm:px-6 sm:pb-5 sm:text-2xl">
            <Link to={href(main.id)} state={{ play: true }} className="line-clamp-2 after:absolute after:inset-0">
              {main.title}
            </Link>
          </h3>
        </article>
        <ul className={`${FAIXA} -mx-4 px-4 sm:mx-0 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-0 lg:grid-cols-1 lg:content-between`}>
          {rest.map((v) => (
            <li key={v.id} className="group relative w-45 shrink-0 snap-start sm:w-auto lg:flex lg:items-center lg:gap-3">
              <img src={ytThumb(v.id)} alt="" loading="lazy" className="aspect-video w-full rounded-xl object-cover lg:w-33 lg:shrink-0" />
              <h3 className="mt-1.5 font-sans text-[13px] leading-snug font-semibold text-[#ddd3d3] lg:mt-0">
                <Link to={href(v.id)} state={{ play: true }} className="line-clamp-2 after:absolute after:inset-0 group-hover:underline lg:line-clamp-3">
                  {v.title}
                </Link>
              </h3>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Leque da vitrine: posição e giro de cada figurinha (a lendária fica na frente, maior). */
const LEQUE: Record<string, string> = {
  comum: "left-0 top-[20%] w-[33%] -rotate-[13deg] z-[1]",
  raro: "left-[19%] top-[5%] w-[34%] -rotate-[5deg] z-[2]",
  epico: "right-0 top-[15%] w-[34%] rotate-[12deg] z-[2]",
  lendario: "left-[40%] top-[8%] w-[38%] rotate-[3deg] z-[3]",
};

export function Figurinhas({ teaser }: { teaser: Awaited<ReturnType<typeof collectionTeaser>> }) {
  return (
    <section aria-labelledby="colecao" className="overflow-hidden rounded-3xl border border-line bg-surface p-4 shadow-card sm:p-6.5">
      <Cabecalho id="colecao" titulo="Figurinhas" to="/figurinhas" link="Ver álbuns" />
      <div className="grid grid-cols-1 items-center gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:gap-7">
        {teaser.vitrine.length > 0 && (
          <div className="relative mx-auto aspect-[4/2.6] w-full max-w-85" aria-hidden>
            {teaser.vitrine.map((f) => (
              <div key={f.rarity} className={`absolute drop-shadow-[0_12px_20px_rgba(0,0,0,.4)] ${LEQUE[f.rarity]}`}>
                <Carta raridade={f.rarity} nome={f.name} anime={f.album} src={f.image} foil="anima" />
              </div>
            ))}
          </div>
        )}
        <ul className={`${FAIXA} -mx-4 px-4 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-3.5 sm:overflow-visible sm:px-0`}>
          {teaser.albuns.map((a) => (
            <li key={a.slug} className="group relative w-23 shrink-0 snap-start sm:w-auto">
              <span className="block overflow-hidden rounded-xl bg-sunken">
                {a.image ? (
                  <img src={mini(a.image, 320)} alt="" loading="lazy" decoding="async" className="aspect-[3/4] w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none sm:aspect-square" />
                ) : (
                  <span className="grid aspect-[3/4] w-full place-items-center bg-[linear-gradient(150deg,#5c1f1a,#141414_70%)] font-display text-4xl font-bold text-white/60 sm:aspect-square" aria-hidden>
                    {a.name.trim()[0]?.toUpperCase()}
                  </span>
                )}
              </span>
              <h3 className="mt-1.5 truncate font-sans text-[13px] font-semibold">
                <Link to={`/figurinhas/${a.slug}`} className="after:absolute after:inset-0 group-hover:underline">
                  {a.name}
                </Link>
              </h3>
              <p className={`text-xs ${a.slug === teaser.featured?.slug ? "font-bold text-link" : "text-ink-soft"}`}>{a.slug === teaser.featured?.slug ? "Da semana" : `${a.total} ${a.total === 1 ? "figurinha" : "figurinhas"}`}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Top 3 do mês por XP, no pódio do ranking. A home só o mostra com 3 contas. */
export function RankingDoMes({ itens }: { itens: PodioItem[] }) {
  return (
    <Cena aria-label="Ranking do mês" className="cena--podio flex flex-col">
      <div className="px-4 pt-3.5">
        <Cabecalho id="top3" titulo="Ranking do mês" to="/ranking?p=mes" link="Ver" claro menor />
      </div>
      <div className="mt-auto">
        <Podio linhas={itens.map((i) => ({ username: i.username, nome: i.nome, avatar: i.avatar, nivel: i.nivel, valor: i.xp, posicao: i.posicao, voce: false }))} visuais={{}} un={() => "XP"} />
      </div>
    </Cena>
  );
}
