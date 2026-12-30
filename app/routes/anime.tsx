// Ficha do anime: /animes/<id do AniList>, o mesmo endereço do site antigo.
import { useState } from "react";
import { data, Link } from "react-router";
import { ChevronRight, Play } from "lucide-react";
import type { Route } from "./+types/anime";
import { AdSlot } from "~/components/ads/AdSlot";
import { CartaoFicha, Cover, TopoFicha } from "~/components/anime";
import { BotoesAnime } from "~/components/BotoesAnime";
import { Cabecalho } from "~/components/home/Cabecalho";
import { useSistemas } from "~/components/layout/UserMenu";
import { FaixaFim } from "~/components/news/FaixaFim";
import { Capa, Detalhe, PILULA } from "~/components/news/Pecas";
import { Cena } from "~/components/recompensas/Bau";
import { FORMAT_PT, SEASON_PT, STATUS_PT, STREAMERS, airTime, diasAte, generoUrl, genrePt, quandoSai, resumoAnime, type StreamerKey } from "~/lib/anime";
import { formatDateLong } from "~/lib/format";
import { PAGINA } from "~/lib/layout";
import { seo } from "~/lib/seo";
import { absoluteUrl } from "~/lib/site";
import { getAnime, type AnimeFull } from "~/server/anime/anime.server";
import type { PaginaPersonagens } from "~/server/anime/characters.server";
import { canFetchRemote } from "~/server/anime/remote-guard.server";
import { latestPosts, type PostCard } from "~/server/content/posts.server";
import { albumForAnime } from "~/server/stickers/stickers.server";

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
  return { anime, news, album, agora: Date.now() };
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
  const { anime: a, news, album, agora } = loaderData;
  const outros = [a.titleEnglish !== a.title ? a.titleEnglish : null, a.titleNative !== a.title ? a.titleNative : null].filter(Boolean).join(", ");
  const fatos = [
    a.format && ["Formato", FORMAT_PT[a.format] ?? a.format],
    a.episodes && ["Episódios", String(a.episodes)],
    a.duration && ["Duração", a.format === "MOVIE" ? `${a.duration} min` : `${a.duration} min por episódio`],
    a.status && ["Situação", STATUS_PT[a.status] ?? a.status],
    a.season && a.seasonYear && ["Temporada", `${SEASON_PT[a.season]} de ${a.seasonYear}`],
    a.startDate && ["Estreia", formatDateLong(`${a.startDate}T12:00:00Z`)],
    a.studios.length > 0 && ["Estúdio", a.studios.join(", ")],
    a.score != null && ["Nota no AniList", `${a.score}%`],
    outros && ["Outros nomes", outros],
  ].filter(Boolean) as [string, string][];
  const vem = a.nextAiringAt && a.nextEpisode && Date.parse(a.nextAiringAt) > agora ? { ep: a.nextEpisode, em: a.nextAiringAt } : null;

  return (
    <article className={`${PAGINA} flex flex-col gap-9 pt-0! sm:gap-11 sm:pt-8!`}>
      <TopoFicha
        arte={a.banner}
        retrato={a.cover}
        cor={a.color}
        alt={`Pôster de ${a.title}`}
        voltar={{ to: "/animes", nome: "Animes" }}
        titulo={a.title}
        linhas={[resumoAnime(a), a.score != null && `Nota ${a.score}% no AniList`]}
        acoes={<BotoesAnime animeId={a.id} titulo={a.title} noAr={a.status === "RELEASING" || a.status === "NOT_YET_RELEASED"} />}
        pe={
          a.genres.length > 0 && (
            <ul aria-label="Gêneros" className="flex flex-wrap gap-2">
              {a.genres.slice(0, 5).map((g) => (
                <li key={g}>
                  <Link to={`${generoUrl(g)}#temporada`} rel="nofollow" className={PILULA}>
                    {genrePt(g)}
                  </Link>
                </li>
              ))}
            </ul>
          )
        }
      />

      <div className={`grid grid-cols-1 gap-3 sm:gap-4.5 ${vem ? "lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]" : ""}`}>
        {vem && <ProximoEpisodio {...vem} agora={agora} />}
        <OndeAssistir em={a.streamers} deitado={!vem} />
      </div>

      <div className="grid grid-cols-1 gap-9 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-10 xl:grid-cols-[minmax(0,1fr)_320px] xl:gap-13">
        <div className="flex min-w-0 flex-col gap-9 sm:gap-11">
          <Sinopse texto={a.synopsis} lang={a.synopsisLang} />
          {a.trailer && <Trailer id={a.trailer} title={a.title} />}
          {album && (
            <Link to={`/figurinhas/${album.slug}`} className="group flex items-center gap-4 rounded-3xl border border-line bg-surface p-4 shadow-card transition-colors hover:border-brand/40">
              {album.image && <img src={album.image} alt="" loading="lazy" className="h-20 w-14 shrink-0 rounded-lg object-cover" />}
              <span className="min-w-0 flex-1">
                <span className="block text-[0.8rem] font-bold text-link">Figurinhas</span>
                <span className="block font-display text-lg leading-tight font-bold">
                  Colecione o álbum de {album.name}: {album.total} figurinhas
                </span>
              </span>
              <ChevronRight className="size-5 shrink-0 text-ink-soft" aria-hidden />
            </Link>
          )}
          {news.length > 0 && <Noticias titulo={a.title} posts={news} />}
        </div>
        <aside>
          {/* Acompanha a rolagem, para não sobrar vazio embaixo (só onde ela cabe inteira na tela). */}
          <div className="[@media(min-height:680px)]:lg:sticky [@media(min-height:680px)]:lg:top-[calc(var(--altura-topo)+16px)]">
            <CartaoFicha fatos={fatos} fonte={`https://anilist.co/anime/${a.id}`} />
          </div>
        </aside>
      </div>

      {a.characters.length > 0 && <Personagens key={a.id} anime={a.id} itens={a.characters} />}
      <AdSlot slot="list" />
      <FaixaFim />
    </article>
  );
}

/** Contagem até o próximo episódio. `agora` vem do servidor, para o HTML sair igual ao do navegador. */
export function ProximoEpisodio({ ep, em, agora }: { ep: number; em: string; agora: number }) {
  const seguir = useSistemas()("animes-listas").visivel;
  const dias = diasAte(em, agora);
  return (
    <Cena aria-label="Próximo episódio" className="cena--lado flex items-center gap-4.5 p-5 [--raio-x:12%] sm:gap-8 sm:px-8 sm:py-6.5">
      <div className="shrink-0 -rotate-4 rounded-[18px] bg-white px-4 pt-2.5 pb-2 text-center text-[#7d1f1b] shadow-[0_10px_22px_rgb(0_0_0/.35)] sm:rounded-3xl sm:px-6 sm:pt-4 sm:pb-3">
        <b className={`block font-display leading-none font-extrabold ${dias > 0 ? "text-[38px] sm:text-6xl" : "text-[28px] sm:text-5xl"}`}>{dias > 0 ? dias : airTime(em)}</b>
        <span className="text-xs font-bold sm:text-sm">{dias > 1 ? "dias" : dias === 1 ? "dia" : "hoje"}</span>
      </div>
      <div className="min-w-0">
        <h2 className="font-display text-[1.45rem] leading-tight font-bold sm:text-3xl xl:text-4xl">Episódio {ep}</h2>
        <p className="mt-1.5 text-sm text-[#ffdcd2] sm:text-base">
          {quandoSai(em, agora).replace(/^./, (l) => l.toUpperCase())}.{seguir && " Toque em Seguir para receber o aviso."}
        </p>
      </div>
    </Cena>
  );
}

const OndeAssistir = ({ em, deitado }: { em: StreamerKey[]; deitado: boolean }) => (
  <section aria-labelledby="onde-assistir" className={`rounded-[28px] border border-line bg-surface px-5 py-4.5 shadow-card ${deitado ? "sm:flex sm:flex-wrap sm:items-center sm:gap-x-8 sm:gap-y-3" : ""}`}>
    <h2 id="onde-assistir" className="font-display text-xl font-bold">
      Onde assistir
    </h2>
    {em.length ? (
      <ul className={`flex flex-wrap gap-x-7 gap-y-3 max-sm:mt-3 ${deitado ? "" : "mt-3 lg:flex-col"}`}>
        {em.map((s) => (
          <li key={s} className="flex items-center gap-3 font-semibold">
            <span className="grid size-9.5 shrink-0 place-items-center rounded-xl font-display text-lg font-extrabold" style={{ backgroundColor: STREAMERS[s].color, color: STREAMERS[s].texto }} aria-hidden>
              {STREAMERS[s].label[0]}
            </span>
            {STREAMERS[s].label}
          </li>
        ))}
      </ul>
    ) : (
      <p className={`text-[0.9rem] text-ink-soft ${deitado ? "max-sm:mt-1.5" : "mt-1.5"}`}>Ainda sem streaming oficial no Brasil.</p>
    )}
  </section>
);

const LONGA = 280; // mais ou menos 6 linhas no celular

/** No celular a sinopse longa vem recolhida; o texto inteiro está no HTML. */
export function Sinopse({ texto, lang }: { texto: string | null; lang: AnimeFull["synopsisLang"] }) {
  const [aberta, setAberta] = useState(false);
  const recolhe = !aberta && (texto?.length ?? 0) > LONGA;
  return (
    <section aria-labelledby="sinopse">
      <Cabecalho id="sinopse" titulo="Sinopse" />
      {texto ? (
        <>
          {lang === "en" && <p className="mb-2 text-sm text-ink-soft">Ainda sem tradução: sinopse original, em inglês.</p>}
          <p lang={lang === "en" ? "en" : undefined} className={`text-[1.05rem] leading-[1.7] whitespace-pre-line ${recolhe ? "max-sm:line-clamp-6" : ""}`}>
            {texto}
          </p>
          {recolhe && (
            <button type="button" onClick={() => setAberta(true)} className="min-h-11 cursor-pointer font-bold text-link hover:underline sm:hidden">
              Ler tudo
            </button>
          )}
        </>
      ) : (
        <p className="text-ink-soft">Este anime ainda não tem sinopse.</p>
      )}
    </section>
  );
}

const Noticias = ({ titulo, posts }: { titulo: string; posts: PostCard[] }) => (
  <section aria-labelledby="noticias-anime">
    <Cabecalho id="noticias-anime" titulo={`Notícias de ${titulo}`} />
    <ul className="-mt-2 divide-y divide-line">
      {posts.map((p) => (
        <li key={p.id} className="group relative flex items-center gap-3.5 py-3 sm:gap-5">
          <Capa src={p.image} largura={320} className="aspect-[16/10] w-26 shrink-0 rounded-xl sm:w-36" />
          <div className="min-w-0">
            <h3 className="font-sans text-[15px] leading-snug font-semibold sm:text-lg">
              <Link to={p.url} className="line-clamp-3 after:absolute after:inset-0 group-hover:underline">
                {p.title}
              </Link>
            </h3>
            <Detalhe p={p} />
          </div>
        </li>
      ))}
    </ul>
  </section>
);

/** A ficha traz os 12 primeiros; "Mostrar mais" busca os outros, 24 por vez. No celular, a fila que desliza vira grade ao abrir. */
function Personagens({ anime, itens }: { anime: number; itens: AnimeFull["characters"] }) {
  const [lista, setLista] = useState(itens);
  const [paginas, setPaginas] = useState(0);
  const [temMais, setTemMais] = useState(itens.length >= 12);
  const [situacao, setSituacao] = useState<"parado" | "buscando" | "erro">("parado");
  const mais = async () => {
    setSituacao("buscando");
    const r = await fetch(`/api/personagens?anime=${anime}&pagina=${paginas + 1}`).then((x) => (x.ok ? (x.json() as Promise<PaginaPersonagens>) : null)).catch(() => null);
    if (!r) return setSituacao("erro");
    // A primeira página repete os 12 que já estão na tela.
    setLista((antes) => [...new Map([...antes, ...r.itens].map((p) => [p.id, p])).values()]);
    setPaginas(paginas + 1);
    setTemMais(r.temMais);
    setSituacao("parado");
  };
  const caixa = paginas
    ? "grid grid-cols-3 gap-x-3 gap-y-6"
    : "-mx-4 grid auto-cols-[132px] grid-flow-col gap-x-3 gap-y-7 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:auto-cols-auto sm:grid-flow-row sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden";
  return (
    <section aria-labelledby="personagens">
      <Cabecalho id="personagens" titulo="Personagens" />
      <ul className={`${caixa} sm:grid-cols-4 sm:gap-x-4.5 sm:gap-y-7 lg:grid-cols-6`}>
        {lista.map((c) => (
          <li key={c.id} className="group relative min-w-0">
            <span className="block overflow-hidden rounded-[18px]">
              <Cover src={c.image} className="aspect-[3/4] w-full object-top transition-transform duration-300 group-hover:scale-105" />
            </span>
            <h3 className="mt-2 font-sans text-[15px] leading-tight font-semibold [overflow-wrap:anywhere]">
              <Link to={`/animes/personagem/${c.id}`} className="line-clamp-2 after:absolute after:inset-0 hover:underline">
                {c.name}
              </Link>
            </h3>
            <p className="mt-0.5 text-xs text-ink-soft">{c.role}</p>
            {c.voice && (
              <p className="mt-2 flex items-center gap-2 text-xs leading-tight text-ink-soft">
                {c.voice.image && <img src={c.voice.image} alt="" loading="lazy" className={`size-7 shrink-0 rounded-full object-cover ${paginas ? "max-sm:hidden" : ""}`} />}
                <span className="min-w-0">Voz de {c.voice.name}</span>
              </p>
            )}
          </li>
        ))}
      </ul>
      {temMais && (
        <div className="mt-6 grid justify-items-center gap-2">
          <button type="button" onClick={() => void mais()} disabled={situacao === "buscando"} className="min-h-11 rounded-full bg-sunken px-6 font-semibold hover:text-link disabled:opacity-60">
            {situacao === "buscando" ? "Carregando…" : "Mostrar mais"}
          </button>
          {situacao === "erro" && <p role="alert" className="text-sm text-ink-soft">Não deu para carregar agora. Tente de novo em um minuto.</p>}
        </div>
      )}
    </section>
  );
}

/** Trailer: mostra a capa do YouTube e só carrega o player ao clicar (página mais leve). */
function Trailer({ id: bruto, title }: { id: string; title: string }) {
  const id = bruto.trim(); // alguns vêm do AniList com um espaço no fim
  const [playing, setPlaying] = useState(false);
  return (
    <section aria-labelledby="trailer">
      <Cabecalho id="trailer" titulo="Trailer" />
      <div className="relative aspect-video overflow-hidden rounded-3xl bg-night">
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
            className="group absolute inset-0 cursor-pointer"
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
