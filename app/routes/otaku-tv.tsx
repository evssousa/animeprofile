// Otaku TV (/otaku-tv): vídeos de anime num lugar só (docs/plano-otaku-tv.md). Cabeçalho com a busca e as abas, sala escura com o
// player e "A seguir", e a grade embaixo. Abas: das matérias, trailers da temporada e aberturas/encerramentos.
// `/otaku-tv?v=<id do YouTube>` abre o vídeo (parado: só toca depois de um clique).
import { AdSlot } from "~/components/ads/AdSlot";
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams, type ShouldRevalidateFunctionArgs } from "react-router";
import { BOTAO_MARCA } from "~/components/base";
import { Cabecalho } from "~/components/home/Cabecalho";
import { FaixaFim } from "~/components/news/FaixaFim";
import { PageHeader } from "~/components/PageHeader";
import type { Route } from "./+types/otaku-tv";
import { AbasTv, EmptyStage, Fileira, fromTheme, fromVideo, GradeVideos, ListaMusicas, Palco, PlayerSkeleton, SearchForm, SearchInput, TypeSwitch, UpNext, useThemes, ytThumb, type TvItem, type TvTab } from "~/components/otaku-tv";
import { Pagination } from "~/components/posts";
import { PAGINA_SEM_TOPO } from "~/lib/layout";
import { seo } from "~/lib/seo";
import { absoluteUrl } from "~/lib/site";
import { cardHref, NO_TOPO, POR_PAGINA, upNext } from "~/lib/tv";
import { findVideo, listAnimeVideos, listShelves, listTrailers, type TvVideo } from "~/server/tv/tv.server";
import { portaoSistema } from "~/server/sistemas/sistemas.server";

const CORPO = `${PAGINA_SEM_TOPO} flex flex-col gap-9 sm:gap-11`;
const ID = /^[A-Za-z0-9_-]{11}$/;

export function links() {
  return [{ rel: "preconnect", href: "https://i.ytimg.com" }];
}

export async function loader({ request }: Route.LoaderArgs) {
  await portaoSistema(request, "otaku-tv");
  const url = new URL(request.url);
  const raw = url.searchParams.get("tab");
  const tab: TvTab = raw === "trailers" || raw === "musicas" ? raw : "materias";
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 80);
  const page = Math.max(1, Number(url.searchParams.get("pagina")) || 1);
  const v = url.searchParams.get("v") ?? "";

  const list = tab === "materias" ? await listAnimeVideos(q, page, POR_PAGINA) : tab === "trailers" ? await listTrailers(q, page, POR_PAGINA) : null;
  const shelves = tab === "materias" && page === 1 && !q ? await listShelves(12) : [];

  // O vídeo do link: o que está na lista ou nas fileiras; senão a matéria/trailer que o tem; senão um genérico (tocável).
  let selected: TvVideo | null = null;
  if (tab !== "musicas" && ID.test(v)) {
    selected = [...(list?.items ?? []), ...shelves.flatMap((s) => s.items)].find((x) => x.id === v) ?? (await findVideo(v));
    selected ??= { id: v, title: "Vídeo da Otaku TV", subtitle: "Otaku TV", badge: "Vídeo", date: null, excerpt: null, postUrl: null, animeId: null, animeUrl: null };
  }
  return { tab, q, list, shelves, selected, label: list && "label" in list ? String(list.label) : null };
}

/** Trocar só o vídeo (`v`) não refaz a lista: o clique no cartão é instantâneo e a lista não pisca. */
export function shouldRevalidate({ currentUrl, nextUrl, defaultShouldRevalidate }: ShouldRevalidateFunctionArgs) {
  const a = new URLSearchParams(currentUrl.search);
  const b = new URLSearchParams(nextUrl.search);
  a.delete("v");
  b.delete("v");
  return currentUrl.pathname === nextUrl.pathname && a.toString() === b.toString() ? false : defaultShouldRevalidate;
}

export function meta({ loaderData: d, location }: Route.MetaArgs) {
  const tab = d?.tab ?? "materias";
  const titles: Record<TvTab, string> = { materias: "Otaku TV: vídeos e trailers de anime", trailers: "Trailers de anime da temporada", musicas: "Aberturas e encerramentos de anime" };
  const v = new URLSearchParams(location.search).get("v");
  const pool: TvVideo[] = d ? [...(d.list?.items ?? []), ...d.shelves.flatMap((s) => s.items), ...(d.selected ? [d.selected] : [])] : [];
  const current = v ? pool.find((x) => x.id === v) : null;
  const first = d?.list?.items[0];
  const path = tab === "materias" ? "/otaku-tv" : `/otaku-tv?tab=${tab}`;
  const itemList = (d?.list?.items ?? []).slice(0, 20).flatMap((x, i) => {
    const target = tab === "trailers" ? x.animeUrl : x.postUrl;
    return target ? [{ "@type": "ListItem", position: i + 1, url: absoluteUrl(target), name: x.title }] : [];
  });
  return seo({
    title: current ? `${current.title} · Otaku TV` : titles[tab],
    description: current?.excerpt || "Trailers, vídeos das matérias e aberturas e encerramentos dos animes, num lugar só.",
    path,
    image: current ? ytThumb(current.id) : first ? ytThumb(first.id) : null,
    noindex: Boolean(d?.q) || (d?.list?.page ?? 1) > 1,
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        { "@type": "CollectionPage", name: "Otaku TV", url: absoluteUrl(path), inLanguage: "pt-BR", ...(itemList.length ? { mainEntity: { "@type": "ItemList", itemListElement: itemList } } : {}) },
        {
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Início", item: absoluteUrl("/") },
            { "@type": "ListItem", position: 2, name: "Otaku TV", item: absoluteUrl("/otaku-tv") },
          ],
        },
      ],
    },
  });
}

/** Quando a troca de vídeo veio de um clique nesta visita, rola até o player se ele estiver fora da tela. */
function useScrollToPlayer(trigger: string | null) {
  useEffect(() => {
    if (!trigger) return;
    const el = document.getElementById("player");
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.top < 0 || r.bottom > window.innerHeight) el.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [trigger]);
}

/** Vindo da home (`state.play`), o vídeo já toca; link aberto de fora ou recarregado mostra o pôster parado. */
function useArrivedToPlay() {
  const loc = useLocation();
  const navigate = useNavigate();
  const [arrived] = useState(() => Boolean((loc.state as { play?: boolean } | null)?.play));
  useEffect(() => {
    if (arrived) navigate(`${loc.pathname}${loc.search}`, { replace: true, state: null, preventScrollReset: true });
    // só na primeira vez: limpa o `state` para o recarregar não tocar sozinho
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return arrived;
}

export default function OtakuTv({ loaderData }: Route.ComponentProps) {
  return loaderData.tab === "musicas" ? <MusicPage /> : <VideoPage data={loaderData} />;
}

function VideoPage({ data }: { data: Route.ComponentProps["loaderData"] }) {
  const { tab, q, list, shelves, selected, label } = data;
  const [params] = useSearchParams();
  const v = params.get("v");
  const arrived = useArrivedToPlay();

  const items = (list?.items ?? []).map(fromVideo);
  const fileiras = shelves.map((s) => ({ ...s, items: s.items.map(fromVideo) }));
  const pool = [...items, ...fileiras.flatMap((s) => s.items)];
  const initial = selected ? fromVideo(selected) : null;
  const current: TvItem | null = v ? (pool.find((i) => i.src === v) ?? (initial && initial.src === v ? initial : null)) : (items[0] ?? null);
  const [playId, setPlayId] = useState<string | null>(() => (arrived ? (current?.key ?? null) : null));
  useScrollToPlayer(playId);

  const trailers = tab === "trailers";
  const inicio = trailers ? "/otaku-tv?tab=trailers" : "/otaku-tv";
  const lista = { hrefFor: (i: TvItem) => cardHref({ tab, q, pagina: list?.page ?? 1 }, i.src), onPick: (i: TvItem) => setPlayId(i.key), activeKey: current?.key ?? null };
  // Os primeiros ficam no player e na fila, e a grade começa depois deles: nada se repete nem muda de lugar ao trocar de vídeo.
  const fila = items.slice(0, NO_TOPO).filter((i) => i.key !== current?.key);
  const grade = items.slice(NO_TOPO);

  return (
    <>
      <PageHeader
        label="Otaku TV"
        title={trailers ? `Trailers de ${label?.toLowerCase()}` : "Dá o play"}
        intro={trailers ? "Veja o trailer antes de escolher o que assistir, com o streaming de cada anime no Brasil." : "Os vídeos das nossas matérias, do mais novo para o mais antigo."}
        lado={<SearchForm tab={tab} q={q} placeholder={trailers ? "Buscar trailer" : "Buscar vídeo"} />}
      >
        <AbasTv atual={tab} />
      </PageHeader>
      <div className={CORPO}>
        {q && items.length > 0 && (
          <p className="-mb-4 text-ink-soft">
            {list!.total === 1 ? "1 vídeo" : `${list!.total} vídeos`} para “{q}”.{" "}
            <Link to={inicio} className="inline-flex min-h-6 items-center font-semibold text-link hover:underline">
              Limpar busca
            </Link>
          </p>
        )}
        {current ? (
          <Palco
            item={current}
            playing={playId === current.key}
            onPlay={() => setPlayId(current.key)}
            shareUrl={absoluteUrl(cardHref({ tab }, current.src))}
            fila={fila.length > 0 && <UpNext items={fila} titulo={q ? "Também na busca" : undefined} hrefFor={lista.hrefFor} onPick={lista.onPick} />}
          />
        ) : (
          <EmptyStage
            text={q ? `Nenhum vídeo encontrado para “${q}”.` : trailers ? `Os trailers de ${label?.toLowerCase()} ainda não chegaram.` : "Nenhum vídeo por aqui ainda."}
            action={
              <Link to={q ? inicio : trailers ? "/otaku-tv" : "/otaku-tv?tab=trailers"} className={BOTAO_MARCA}>
                {q ? "Limpar busca" : trailers ? "Ver os vídeos das matérias" : "Ver os trailers da temporada"}
              </Link>
            }
          />
        )}

        {grade.length > 0 && (
          <section aria-labelledby="lista">
            <Cabecalho id="lista" titulo={trailers ? "Mais trailers" : "Mais vídeos"} />
            <GradeVideos items={grade} {...lista} />
          </section>
        )}
        {list && list.pages > 1 && <Pagination page={list.page} pages={list.pages} basePath="/otaku-tv" query={{ ...(trailers ? { tab } : {}), ...(q ? { q } : {}) }} />}
        <AdSlot slot="list" />
        {fileiras.map((s) => (
          <Fileira key={s.slug} slug={s.slug} nome={s.name} items={s.items} {...lista} />
        ))}
        <FaixaFim />
      </div>
    </>
  );
}

function MusicPage() {
  const t = useThemes();
  const all = t.items.map(fromTheme);
  const [pick, setPick] = useState<string | null>(null);
  const [playId, setPlayId] = useState<string | null>(null);
  const current = all.find((i) => i.key === pick) ?? all[0] ?? null;
  useScrollToPlayer(playId);
  const onPick = (i: TvItem) => {
    setPick(i.key);
    setPlayId(i.key);
  };
  const buscando = t.term.length >= 2;

  return (
    <>
      <PageHeader label="Otaku TV" title="Aberturas e encerramentos" intro={`As músicas de ${t.label.toLowerCase()}, com o vídeo original. A busca acha as de qualquer anime.`} lado={<SearchInput value={t.q} onChange={t.setQ} placeholder="Buscar pelo nome do anime" />}>
        <AbasTv atual="musicas" />
      </PageHeader>
      <div className={CORPO}>
        {t.state === "loading" ? (
          <PlayerSkeleton text={`Carregando as músicas de ${buscando ? `“${t.term}”` : t.label.toLowerCase()}. Esse serviço é lento: pode levar uns segundos.`} />
        ) : t.state === "error" ? (
          <EmptyStage
            text="Não consegui carregar as músicas agora."
            detalhe="O serviço que guarda os vídeos (AnimeThemes) está fora do ar ou lento. O resto do site funciona normalmente."
            action={
              <button type="button" onClick={t.retry} className={`${BOTAO_MARCA} cursor-pointer`}>
                Tentar de novo
              </button>
            }
          />
        ) : current ? (
          <Palco item={current} playing={playId === current.key} onPlay={() => setPlayId(current.key)} shareUrl={null} fila={all.length > 1 && <UpNext items={upNext(all, current.key, 5)} hrefFor={null} onPick={onPick} />} />
        ) : (
          <EmptyStage text={buscando ? `Nenhuma música encontrada para “${t.term}”.` : "Nenhuma música por aqui ainda."} />
        )}

        {t.state === "ok" && (
          <section aria-labelledby="lista" className="flex flex-col gap-3">
            <h2 id="lista" className="sr-only">
              {buscando ? `Músicas de “${t.term}”` : `Músicas de ${t.label.toLowerCase()}`}
            </h2>
            <TypeSwitch value={t.type} onChange={t.setType} />
            <ListaMusicas items={all} onPick={onPick} activeKey={current?.key ?? null} />
            {t.hasMore && (
              <button type="button" onClick={t.loadMore} className="mt-3 h-12 cursor-pointer rounded-full bg-sunken px-8 font-semibold hover:text-link sm:self-center">
                Carregar mais
              </button>
            )}
            <p className="mt-2 text-sm text-ink-soft">
              Fonte:{" "}
              <a href="https://animethemes.moe" target="_blank" rel="noreferrer" className="inline-flex min-h-6 items-center font-semibold text-link underline">
                AnimeThemes.moe
              </a>
            </p>
          </section>
        )}
        <AdSlot slot="list" />
        <FaixaFim />
      </div>
    </>
  );
}
