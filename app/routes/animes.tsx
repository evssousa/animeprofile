// /animes: busca, capa da temporada, no ar hoje, top 10 da semana e a temporada atual por gênero (dados do AniList guardados no MySQL).
import { Form, Link, redirect } from "react-router";
import { ChevronRight, Search } from "lucide-react";
import type { Route } from "./+types/animes";
import { AdSlot } from "~/components/ads/AdSlot";
import { AnimePoster, CapaTemporada, PosterGrid, TopDez } from "~/components/anime";
import { AnimeTabs } from "~/components/AnimeTabs";
import { Cabecalho } from "~/components/home/Cabecalho";
import { NoAr } from "~/components/home/NoAr";
import { FaixaFim } from "~/components/news/FaixaFim";
import { LinhaFiltros } from "~/components/news/Listas";
import { PageHeader } from "~/components/PageHeader";
import { Pagination } from "~/components/posts";
import { FORMAT_PT, SEASON_PT, brDay, generoDoSlug, generoSlug, generoUrl, genrePt } from "~/lib/anime";
import { PAGINA_SEM_TOPO } from "~/lib/layout";
import { seo } from "~/lib/seo";
import { airingBetween, destaqueDaTemporada, generosDaTemporada, searchAnimes, seasonAnimes, trendingAnimes, type AnimeCard } from "~/server/anime/anime.server";

const PER_PAGE = 24; // múltiplo de 6, 4, 3 e 2: a última linha fecha em qualquer tela
const NO_AR = 8;
const GENEROS_A_VISTA = 5; // cabe numa linha no tablet

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 80);
  const page = Math.max(1, Math.floor(Number(url.searchParams.get("pagina"))) || 1);
  if (q.length >= 2) {
    let results: AnimeCard[] = [];
    let error = false;
    try {
      results = await searchAnimes(q);
    } catch {
      error = true;
    }
    return { mode: "busca" as const, q, results, error };
  }
  const slug = url.searchParams.get("genero");
  const genero = slug ? generoDoSlug(slug) : undefined;
  if (slug && !genero) throw redirect("/animes");
  const agora = Date.now();
  const start = new Date(`${brDay(new Date(agora))}T00:00:00-03:00`);
  const primeira = page === 1;
  const [capa, hoje, trending, season, generos] = await Promise.all([
    primeira ? destaqueDaTemporada() : null,
    primeira ? airingBetween(start, new Date(start.getTime() + 86400_000), NO_AR) : [],
    primeira ? trendingAnimes(10) : [],
    seasonAnimes(PER_PAGE, (page - 1) * PER_PAGE, undefined, genero),
    generosDaTemporada(),
  ]);
  return { mode: "lista" as const, q, agora, capa, hoje, trending, season, generos, genero: genero ?? null, page, pages: Math.max(1, Math.ceil(season.total / PER_PAGE)) };
}

export function meta({ loaderData: d }: Route.MetaArgs) {
  if (d?.mode === "busca") return seo({ title: `Animes: ${d.q}`, path: "/animes", noindex: true });
  const label = d ? `temporada de ${SEASON_PT[d.season.season].toLowerCase()} de ${d.season.year}` : "";
  // O filtro só reordena a mesma temporada: fora do Google, para não duplicar /animes.
  if (d?.genero) return seo({ title: `Animes de ${genrePt(d.genero)}`, description: `Animes de ${genrePt(d.genero)} da ${label} e onde assistir no Brasil.`, path: generoUrl(d.genero), noindex: true });
  return seo({
    title: d && d.page > 1 ? `Animes: página ${d.page}` : "Animes",
    description: `Animes da ${label}, os episódios que saem hoje, os mais comentados da semana e onde assistir no Brasil.`,
    path: d && d.page > 1 ? `/animes?pagina=${d.page}` : "/animes",
  });
}

/** Um campo só: a lupa é o botão. */
const Busca = ({ q }: { q: string }) => (
  <Form method="get" action="/animes" role="search" className="relative">
    <input type="search" name="q" key={q} defaultValue={q} aria-label="Buscar anime" placeholder="Buscar anime pelo nome" enterKeyHint="search" className="h-12 w-full rounded-full bg-sunken pr-5 pl-12 text-ink placeholder:text-ink-soft" />
    <button type="submit" aria-label="Buscar" className="absolute inset-y-0 left-1 grid w-11 cursor-pointer place-items-center rounded-full text-ink-soft hover:text-link">
      <Search className="size-5" aria-hidden />
    </button>
  </Form>
);

export default function Animes({ loaderData: d }: Route.ComponentProps) {
  return (
    <>
      <PageHeader label="Animes" title="O que assistir agora" intro="Temporada atual, episódios de hoje e os animes que todo mundo está comentando, com onde assistir no Brasil." lado={<Busca q={d.q} />}>
        <AnimeTabs />
      </PageHeader>
      <div className={`${PAGINA_SEM_TOPO} flex flex-col gap-9 sm:gap-11`}>
        {d.mode === "busca" ? <Resultados d={d} /> : <Lista d={d} />}
        <FaixaFim />
      </div>
    </>
  );
}

type Dados = Route.ComponentProps["loaderData"];

function Resultados({ d }: { d: Extract<Dados, { mode: "busca" }> }) {
  return (
    <section aria-labelledby="resultados">
      <Cabecalho id="resultados" titulo={`Resultados para “${d.q}”`} to="/animes" link="Ver a temporada" />
      {d.error ? (
        <p className="text-ink-soft">A busca de animes está fora do ar agora. Tente de novo em alguns minutos.</p>
      ) : d.results.length === 0 ? (
        <p className="text-ink-soft">Nenhum anime encontrado com esse nome. Tente o nome em japonês ou em inglês.</p>
      ) : (
        <PosterGrid>
          {d.results.map((a) => (
            <AnimePoster key={a.id} anime={a} streaming detail={[a.format && (FORMAT_PT[a.format] ?? a.format), a.seasonYear].filter(Boolean).join(", ")} />
          ))}
        </PosterGrid>
      )}
    </section>
  );
}

function Lista({ d }: { d: Extract<Dados, { mode: "lista" }> }) {
  const atual = d.genero ? generoUrl(d.genero) : "/animes";
  return (
    <>
      {d.capa && <CapaTemporada anime={d.capa} agora={d.agora} />}
      {d.page === 1 &&
        (d.hoje.length > 0 ? (
          <NoAr itens={d.hoje} agora={d.agora} />
        ) : (
          <p className="text-ink-soft">
            Nenhum episódio novo hoje.{" "}
            <Link to="/animes/calendario" className="inline-flex items-center font-semibold text-link hover:underline">
              Ver a semana <ChevronRight className="size-4" aria-hidden />
            </Link>
          </p>
        ))}
      {d.trending.length > 0 && (
        <section aria-labelledby="em-alta">
          <Cabecalho id="em-alta" titulo="Top 10 da semana" />
          <TopDez itens={d.trending} />
        </section>
      )}
      <section aria-labelledby="temporada" className="flex scroll-mt-20 flex-col gap-5 sm:gap-6">
        <div>
          <Cabecalho id="temporada" titulo={`Animes de ${SEASON_PT[d.season.season].toLowerCase()} ${d.season.year}`} />
          {d.generos.length > 1 && <LinhaFiltros rotulo="Filtrar por gênero" atual={atual} fixos={[{ nome: "Todos", to: "/animes" }]} itens={d.generos.map((g) => ({ nome: genrePt(g), to: generoUrl(g) }))} aVista={GENEROS_A_VISTA} parado={d.page === 1} />}
        </div>
        {d.season.items.length ? (
          <PosterGrid>
            {d.season.items.map((a) => (
              <AnimePoster key={a.id} anime={a} streaming />
            ))}
          </PosterGrid>
        ) : (
          <p className="text-ink-soft">{d.genero ? `Nenhum anime de ${genrePt(d.genero)} nesta temporada.` : "A lista da temporada está sendo atualizada. Volte em alguns minutos."}</p>
        )}
        <AdSlot slot="list" />
        <Pagination page={d.page} pages={d.pages} basePath="/animes" query={d.genero ? { genero: generoSlug(d.genero) } : {}} />
        <p className="text-[0.85rem] text-ink-soft">
          Dados de animes:{" "}
          <a href="https://anilist.co" className="font-semibold text-link underline" target="_blank" rel="noreferrer">
            AniList
          </a>
          . Sinopses traduzidas pela redação do Anime Profile.
        </p>
      </section>
    </>
  );
}
