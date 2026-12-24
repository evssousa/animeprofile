// Ficha do anime: /animes/<id do AniList>, o mesmo endereço do site antigo.
import { AdSlot } from "~/components/ads/AdSlot";
import { BotoesAnime } from "~/components/BotoesAnime";
import { useState } from "react";
import { data, Link } from "react-router";
import { Play } from "lucide-react";
import type { Route } from "./+types/anime";
import { PostCard } from "~/components/posts";
import {
  FORMAT_PT,
  SEASON_PT,
  STATUS_PT,
  STREAMERS,
  airTime,
  brDayLabel,
  genrePt,
} from "~/lib/anime";
import { formatDateLong } from "~/lib/format";
import { seo } from "~/lib/seo";
import { absoluteUrl } from "~/lib/site";
import { getAnime } from "~/server/anime/anime.server";
import { canFetchRemote } from "~/server/anime/remote-guard.server";
import { latestPosts } from "~/server/content/posts.server";
import { albumForAnime } from "~/server/stickers/stickers.server";
import { CONTEINER, PAGINA } from "~/lib/layout";

export async function loader({ params, request }: Route.LoaderArgs) {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) throw data(null, { status: 404 });
  let anime;
  try {
    anime = await getAnime(id, { remote: canFetchRemote(request) });
  } catch {
    // AniList fora do ar, ou ficha ainda não guardada e sem cota para buscar agora: "volte daqui a pouco".
    throw data(null, { status: 503, headers: { "Retry-After": "120" } });
  }
  if (!anime) throw data(null, { status: 404 });
  const [news, album] = await Promise.all([
    latestPosts({ anilistId: id }, 4),
    albumForAnime(id).catch(() => null),
  ]);
  return { anime, news, album };
}

export function meta({ loaderData: d }: Route.MetaArgs) {
  if (!d) return [{ title: "Anime não encontrado | Anime Profile" }];
  const a = d.anime;
  const desc = a.synopsis
    ? a.synopsis.replace(/\s+/g, " ").slice(0, 155)
    : `${a.title}: episódios, onde assistir, personagens e notícias.`;
  return seo({
    title: `${a.title}: onde assistir, episódios e personagens`,
    description: desc,
    path: a.url,
    image: a.banner ?? a.cover,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": a.format === "MOVIE" ? "Movie" : "TVSeries",
      name: a.title,
      alternateName: [a.titleEnglish, a.titleNative].filter(Boolean),
      image: a.cover ?? undefined,
      description: a.synopsis ?? undefined,
      genre: a.genres.map(genrePt),
      startDate: a.startDate ?? undefined,
      numberOfEpisodes: a.episodes ?? undefined,
      url: absoluteUrl(a.url),
      ...(a.score != null
        ? {
            aggregateRating: {
              "@type": "AggregateRating",
              ratingValue: a.score,
              bestRating: 100,
              worstRating: 0,
              ratingCount: Math.max(1, a.popularity),
            },
          }
        : {}),
    },
  });
}

export default function Anime({ loaderData }: Route.ComponentProps) {
  const { anime: a, news, album } = loaderData;
  const facts = [
    a.format && ["Formato", FORMAT_PT[a.format] ?? a.format],
    a.episodes && ["Episódios", String(a.episodes)],
    a.duration && ["Duração", `${a.duration} min por episódio`],
    a.status && ["Situação", STATUS_PT[a.status] ?? a.status],
    a.season &&
      a.seasonYear && ["Temporada", `${SEASON_PT[a.season]} ${a.seasonYear}`],
    a.startDate && ["Estreia", formatDateLong(`${a.startDate}T12:00:00Z`)],
    a.studios.length > 0 && ["Estúdio", a.studios.join(", ")],
    a.score != null && ["Nota no AniList", `${a.score}%`],
  ].filter(Boolean) as [string, string][];

  return (
    <article>
      <header className="relative overflow-hidden border-b border-line">
        {(a.banner || a.cover) && (
          <picture>
            {/* no celular, o pôster desfocado (já baixado) no lugar da capa larga, que atrasava a página */}
            {a.banner && a.cover && <source media="(max-width: 639px)" srcSet={a.cover} />}
            <img
              src={a.banner ?? a.cover!}
              alt=""
              className={`absolute inset-0 size-full object-cover ${!a.banner ? "scale-110 opacity-25 blur-2xl" : a.cover ? "opacity-30 max-sm:scale-110 max-sm:opacity-25 max-sm:blur-2xl" : "opacity-30"}`}
            />
          </picture>
        )}
        <div
          className="absolute inset-0 bg-gradient-to-t from-paper via-paper/60 to-paper/20"
          aria-hidden
        />
        <div className={`${CONTEINER} relative flex flex-wrap items-end gap-8 pt-8 pb-12 sm:pt-12`}>
          {a.cover && (
            <img
              src={a.cover}
              alt={`Pôster de ${a.title}`}
              fetchPriority="high"
              className="w-[150px] shrink-0 rounded-2xl border border-line shadow-card sm:w-[200px]"
            />
          )}
          <div className="min-w-0 flex-[1_1_320px]">
            <nav
              aria-label="Você está em"
              className="flex gap-2 text-sm text-ink-soft"
            >
              <Link to="/animes" className="-my-0.5 py-0.5 hover:text-ink">
                Animes
              </Link>
              <span aria-hidden>/</span>
              <span className="truncate">{a.title}</span>
            </nav>
            <h1 className="mt-3 font-display text-3xl leading-tight font-bold text-balance md:text-5xl">
              {a.title}
            </h1>
            {(a.titleEnglish || a.titleNative) && (
              <p className="mt-2 text-ink-soft">
                {[
                  a.titleEnglish !== a.title ? a.titleEnglish : null,
                  a.titleNative,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            )}
            <div className="mt-5 flex flex-wrap gap-2 text-[0.8rem] font-bold">
              {a.genres.slice(0, 5).map((g) => (
                <span
                  key={g}
                  className="rounded-full border border-line bg-surface/80 px-3 py-1.5 font-semibold text-ink-soft"
                >
                  {genrePt(g)}
                </span>
              ))}
            </div>
            {a.nextAiringAt && a.nextEpisode && (
              <p className="mt-5 inline-flex flex-wrap items-center gap-2 rounded-full bg-gradient-brand px-4 py-2 text-sm font-semibold shadow-glow">
                Episódio {a.nextEpisode}: {brDayLabel(a.nextAiringAt)}, às{" "}
                {airTime(a.nextAiringAt)}
              </p>
            )}
            <BotoesAnime animeId={a.id} noAr={a.status === "RELEASING" || a.status === "NOT_YET_RELEASED"} />
          </div>
        </div>
      </header>

      <div className={`${PAGINA} flex flex-col gap-12`}>
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="flex min-w-0 flex-col gap-12">
            {album && (
              <Link
                to={`/figurinhas/${album.slug}`}
                className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-4 shadow-card transition hover:border-brand/40"
              >
                {album.image && (
                  <img
                    src={album.image}
                    alt=""
                    className="h-20 w-14 rounded-lg object-cover"
                  />
                )}
                <span>
                  <span className="block text-[11px] font-bold tracking-[0.22em] text-brand uppercase dark:text-glow">
                    Figurinhas
                  </span>
                  <span className="block font-display font-bold">
                    Colecione o álbum de {album.name}: {album.total} figurinhas
                  </span>
                </span>
              </Link>
            )}
            <section aria-labelledby="sinopse">
              <h2 id="sinopse" className="font-display text-2xl font-bold">
                Sinopse
              </h2>
              {a.synopsis ? (
                <>
                  {a.synopsisLang === "en" && (
                    <p className="mt-2 text-[0.85rem] text-ink-soft">
                      Ainda sem tradução: sinopse original, em inglês.
                    </p>
                  )}
                  <div className="prose-ap mt-3 whitespace-pre-line">
                    {a.synopsis}
                  </div>
                </>
              ) : (
                <p className="mt-3 text-ink-soft">
                  Este anime ainda não tem sinopse.
                </p>
              )}
            </section>

            {a.trailer && <Trailer id={a.trailer} title={a.title} />}

            {news.length > 0 && (
              <section aria-labelledby="noticias-anime">
                <h2
                  id="noticias-anime"
                  className="font-display text-2xl font-bold"
                >
                  Notícias sobre {a.title}
                </h2>
                <div className="mt-5 grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2">
                  {news.map((p) => (
                    <PostCard key={p.id} post={p} />
                  ))}
                </div>
              </section>
            )}
          </div>

          <aside className="flex flex-col gap-6">
            <section
              aria-labelledby="onde-assistir"
              className="rounded-2xl border border-line bg-surface p-5 shadow-card"
            >
              <h2 id="onde-assistir" className="font-display text-lg font-bold">
                Onde assistir
              </h2>
              {a.streamers.length ? (
                <ul className="mt-3 flex flex-wrap gap-2">
                  {a.streamers.map((s) => (
                    <li
                      key={s}
                      className="rounded-full px-3 py-1.5 text-[0.85rem] font-bold"
                      style={{ backgroundColor: STREAMERS[s].color, color: STREAMERS[s].texto }}
                    >
                      {STREAMERS[s].label}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-[0.9rem] text-ink-soft">
                  Ainda sem streaming oficial no Brasil.
                </p>
              )}
            </section>
            <section
              aria-labelledby="ficha"
              className="rounded-2xl border border-line bg-surface p-5 shadow-card"
            >
              <h2 id="ficha" className="font-display text-lg font-bold">
                Ficha
              </h2>
              <dl className="mt-3 flex flex-col gap-2.5 text-[0.9rem]">
                {facts.map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4">
                    <dt className="text-ink-soft">{k}</dt>
                    <dd className="text-right font-semibold">{v}</dd>
                  </div>
                ))}
              </dl>
              <a
                href={`https://anilist.co/anime/${a.id}`}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-block py-1 text-[0.85rem] font-semibold text-link underline"
              >
                Ver no AniList
              </a>
            </section>
          </aside>
        </div>

        {a.characters.length > 0 && (
          <section aria-labelledby="personagens">
            <h2 id="personagens" className="font-display text-2xl font-bold">
              Personagens
            </h2>
            <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {a.characters.map((c) => (
                <li key={c.id} className="group relative flex flex-col">
                  <div className="aspect-[3/4] overflow-hidden rounded-xl border border-line bg-sunken">
                    {c.image && (
                      <img
                        src={c.image}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        width={230}
                        height={310}
                        className="size-full object-cover object-top motion-safe:transition-transform motion-safe:duration-300 group-hover:scale-105"
                      />
                    )}
                  </div>
                  <p className="mt-2.5 line-clamp-2 leading-tight font-bold">
                    <Link
                      to={`/animes/personagem/${c.id}`}
                      className="after:absolute after:inset-0 hover:underline"
                    >
                      {c.name}
                    </Link>
                  </p>
                  <p className="text-[0.7rem] font-semibold tracking-wider text-ink-soft uppercase">
                    {c.role}
                  </p>
                  {c.voice && (
                    <div className="mt-2.5 flex min-w-0 items-center gap-2">
                      {c.voice.image && (
                        <img
                          src={c.voice.image}
                          alt=""
                          loading="lazy"
                          className="size-8 shrink-0 rounded-full object-cover"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-[0.8rem] leading-tight font-semibold">
                          {c.voice.name}
                        </p>
                        <p className="text-[0.7rem] leading-tight text-ink-soft">
                          Dublagem japonesa
                        </p>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
        <AdSlot slot="list" />
      </div>
    </article>
  );
}

/** Trailer: mostra a capa do YouTube e só carrega o player ao clicar (página mais leve). */
function Trailer({ id: bruto, title }: { id: string; title: string }) {
  const id = bruto.trim(); // alguns vêm do AniList com um espaço no fim
  const [playing, setPlaying] = useState(false);
  return (
    <section aria-labelledby="trailer">
      <h2 id="trailer" className="font-display text-2xl font-bold">
        Trailer
      </h2>
      <div className="relative mt-4 aspect-video overflow-hidden rounded-2xl border border-line bg-night shadow-card">
        {playing ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1`}
            title={`Trailer de ${title}`}
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
            className="absolute inset-0 size-full"
          />
        ) : (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            className="group absolute inset-0"
            aria-label={`Assistir ao trailer de ${title}`}
          >
            <img
              src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`}
              alt=""
              loading="lazy"
              className="size-full object-cover opacity-80"
            />
            <span className="absolute top-1/2 left-1/2 grid size-[72px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-night shadow-lg transition-transform group-hover:scale-105">
              <Play className="ml-1 size-7 fill-current" aria-hidden />
            </span>
          </button>
        )}
      </div>
    </section>
  );
}
