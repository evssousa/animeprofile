// Página inicial (docs/design.md): destaque, seu dia (ou convite), pessoas para conhecer, no ar hoje, notícias, temporada, Otaku TV, artigos, quiz, blog, figurinhas,
// o que dá para fazer aqui (com o pódio) e dúvidas. As peças ficam em components/home. Seção sem conteúdo ou de sistema fechado some.
import { lazy, Suspense } from "react";
import { useLocation } from "react-router";
import { useSistemas } from "~/components/layout/UserMenu";
import { AdSlot } from "~/components/ads/AdSlot";
import type { Route } from "./+types/home";
import { AnimePoster } from "~/components/anime";
import { destaquesPagos } from "~/server/content/destaques-pagos.server";
import { SEASON_PT, brDay } from "~/lib/anime";
import { seo } from "~/lib/seo";
import { SITE } from "~/lib/site";
import type { SistemaId } from "~/lib/sistemas";
import { QuizCard } from "~/components/quiz/Cartao";
import { BlogTile } from "~/components/blog";
import { MobileRow, MobileRowItem } from "~/components/MobileRow";
import { Cabecalho } from "~/components/home/Cabecalho";
import { Figurinhas, OtakuTv, RankingDoMes } from "~/components/home/Colecao";
import { Duvidas, OQueFazer } from "~/components/home/Fecho";
import { Artigos, Destaque, Noticias } from "~/components/home/Materias";
import { NoAr } from "~/components/home/NoAr";
import { Pessoas } from "~/components/home/Pessoas";
import { Convite, SeuDia } from "~/components/home/SeuDia";
import { airingBetween, seasonAnimes } from "~/server/anime/anime.server";
import { latestTvVideos } from "~/server/tv/tv.server";
import { listQuizzes } from "~/server/quiz/quiz.server";
import { sistemasPublicos } from "~/server/sistemas/sistemas.server";
import { latestBlogWithCover } from "~/server/blog/blog.server";
import { lerConfig } from "~/server/economia/config.server";
import { podioDoMes } from "~/server/economia/podio.server";
import { collectionTeaser } from "~/server/stickers/stickers.server";
import { latestPosts, mostRead, mostReadSince, trendingTags } from "~/server/content/posts.server";
import { PAGINA } from "~/lib/layout";

const LIDOS = 5;
/** Só baixa em /boas-vindas (esta mesma página, com a janela por cima). */
const BoasVindas = lazy(() => import("~/components/boas-vindas/BoasVindas").then((m) => ({ default: m.BoasVindas })));
const naChegada = (caminho: string) => /^\/boas-vindas\/?$/.test(caminho);

export async function loader() {
  // Destaque do dia: as 3 últimas matérias publicadas (notícia ou artigo), na ordem de publicação. Só pula as sem imagem.
  const featured = (await latestPosts({}, 10)).filter((p) => p.image).slice(0, 3);
  const exclude = featured.map((p) => p.id);
  const dayStart = new Date(`${brDay(new Date())}T00:00:00-03:00`);
  // Sistemas desligados não aparecem na home e nem consultam o banco (docs/plano-sistemas-interruptores.md). Igual para todos.
  const abertos = await sistemasPublicos();
  const tem = (id: SistemaId) => abertos.includes(id);
  const [news, articles, lidosMes, tags, airing, season, tv, quizzes, blog, teaser, podio, pagos, cfg] = await Promise.all([
    latestPosts({ type: "news", excludeIds: exclude }, 6),
    // Artigos sem tirar os da capa: um artigo novo vai para a capa grande e, se fosse tirado daqui, sumiria da seção Artigos.
    latestPosts({ type: "article" }, 5),
    mostReadSince(30, LIDOS),
    trendingTags(12),
    airingBetween(dayStart, new Date(dayStart.getTime() + 86400_000), 8),
    seasonAnimes(8),
    tem("otaku-tv") ? latestTvVideos(5) : Promise.resolve([] as Awaited<ReturnType<typeof latestTvVideos>>),
    tem("quiz") ? listQuizzes({ order: "novos", limit: 4 }) : Promise.resolve([] as Awaited<ReturnType<typeof listQuizzes>>),
    tem("blog") ? latestBlogWithCover(6) : Promise.resolve([] as Awaited<ReturnType<typeof latestBlogWithCover>>),
    tem("figurinhas") ? collectionTeaser() : Promise.resolve(null),
    podioDoMes(),
    destaquesPagos(),
    tem("figurinhas") ? lerConfig().catch(() => null) : Promise.resolve(null),
  ]);
  // Destaques pagos (marcados como publicidade): o do dia vira o cartão grande; o card entra nas notícias ou nos artigos.
  const { principal, home: card } = pagos;
  if (principal) featured.splice(0, 0, principal);
  featured.length = Math.min(featured.length, 3);
  if (card?.type === "news") news.splice(2, 0, card);
  if (news.length > 6) news.length = 6;
  // O 1º artigo é o cartão grande da seção: o pago entra na 2ª posição de "Mais artigos", nunca no grande.
  if (card?.type === "article") articles.splice(2, 0, card);
  if (articles.length > 5) articles.length = 5;
  // Mês com poucas matérias: a lista completa de sempre, sem dizer "do mês".
  const doMes = lidosMes.length === LIDOS;
  const lidos = doMes ? lidosMes : await mostRead(LIDOS);
  const chances = cfg && { comum: cfg["sorteio.peso_comum"], raro: cfg["sorteio.peso_raro"], epico: cfg["sorteio.peso_epico"], lendario: cfg["sorteio.peso_lendario"] };
  return { featured, news, articles, lidos, lidosTitulo: doMes ? "Mais lidos do mês" : "Mais lidos", tags, airing, season, tv, quizzes, blog, teaser, chances, podio, agora: Date.now() };
}

export function meta({ location }: Route.MetaArgs) {
  if (naChegada(location.pathname)) return [{ title: "Boas-vindas | Anime Profile" }, { name: "robots", content: "noindex, nofollow" }];
  return seo({
    title: SITE.homeTitle,
    description: "Notícias de anime, artigos, coleção de figurinhas e comunidade otaku em português.",
    path: "/",
  });
}

export default function Home({ loaderData }: Route.ComponentProps) {
  const { featured, news, articles, lidos, lidosTitulo, tags, airing, season, tv, quizzes, blog, teaser, chances, podio, agora } = loaderData;
  const sistemas = useSistemas();
  const cadastro = sistemas("cadastro").visivel;
  const chegada = naChegada(useLocation().pathname);
  const comPodio = podio.length === 3;
  const comFigurinhas = Boolean(teaser && teaser.stickers > 0);
  return (
    <div className={`${PAGINA} flex flex-col gap-9 sm:gap-12`}>
      {chegada && <Suspense><BoasVindas /></Suspense>}
      {featured.length > 0 && <Destaque posts={featured} />}
      <SeuDia />
      {!chegada && sistemas("amigos").visivel && <Pessoas />}
      <Convite cadastro={cadastro} figurinhas={comFigurinhas} />
      {airing.length > 0 && <NoAr itens={airing} agora={agora} />}
      {news.length > 0 && <Noticias posts={news} lidos={lidos} lidosTitulo={lidosTitulo} tags={tags} />}

      {season.items.length > 0 && (
        <section aria-labelledby="temporada">
          <Cabecalho id="temporada" titulo={`${SEASON_PT[season.season]} ${season.year}`.replace(/^./, (l) => l.toUpperCase())} to="/animes#temporada" link="Ver temporada" />
          <MobileRow label="Animes da temporada" className="sm:grid-cols-4 lg:grid-cols-8">
            {season.items.map((a) => (
              <MobileRowItem key={a.id} poster>
                <AnimePoster anime={a} />
              </MobileRowItem>
            ))}
          </MobileRow>
        </section>
      )}

      {!chegada && <AdSlot slot="list" />}

      {tv.length > 0 && <OtakuTv videos={tv} />}
      {articles.length > 0 && <Artigos posts={articles} />}

      {quizzes.length > 0 && (
        <section aria-labelledby="quiz">
          <Cabecalho id="quiz" titulo="Quiz" to="/quiz" link="Ver todos" />
          <MobileRow label="Quizzes" className="sm:grid-cols-2 lg:grid-cols-4">
            {quizzes.map((q) => (
              <MobileRowItem key={q.id}>
                <QuizCard quiz={q} />
              </MobileRowItem>
            ))}
          </MobileRow>
        </section>
      )}

      {blog.length > 0 && (
        <section aria-labelledby="blog">
          <Cabecalho id="blog" titulo="Blog da comunidade" to="/blog" link="Ver tudo" />
          <MobileRow label="Posts do blog" className="sm:grid-cols-2 lg:grid-cols-3">
            {blog.map((p) => (
              <MobileRowItem key={p.id}>
                <BlogTile post={p} />
              </MobileRowItem>
            ))}
          </MobileRow>
        </section>
      )}

      {teaser && comFigurinhas && <Figurinhas teaser={teaser} chances={chances} />}
      <OQueFazer capas={season.items.flatMap((a) => (a.cover ? [a.cover] : []))} ranking={comPodio ? <RankingDoMes itens={podio} /> : undefined} />
      <Duvidas />

      {!chegada && <AdSlot slot="multiplex" />}
    </div>
  );
}
