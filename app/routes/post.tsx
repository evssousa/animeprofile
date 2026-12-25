// Página da matéria: /noticias/<slug> e /artigos/<slug>, os mesmos endereços do site antigo.
// Se o tipo do endereço não bater (artigo aberto em /noticias), redireciona para o certo.
import { useSistemas } from "~/components/layout/UserMenu";
import { MobileRow, MobileRowItem } from "~/components/MobileRow";
import { useCronometroMissao } from "~/lib/missoes/use-cronometro-missao";
import { medir } from "~/analytics/gtag";
import { data, Link, redirect } from "react-router";
import { ChevronRight } from "lucide-react";
import type { Route } from "./+types/post";
import { Cabecalho } from "~/components/home/Cabecalho";
import { Comentarios } from "~/components/comentarios/Comentarios";
import { FaixaFim } from "~/components/news/FaixaFim";
import { AcoesMateria, CartaoAnime, FotoDaCapa, IndiceCelular, type AnimeDaMateria } from "~/components/news/PartesMateria";
import { Capa, Detalhe, PILULA } from "~/components/news/Pecas";
import { SeloPublicidade } from "~/components/posts";
import { Sidebar } from "~/components/sidebar";
import { formatDateTime, readingLabel, timeAgo } from "~/lib/format";
import { routePath } from "~/lib/route-path";
import { marcarLinksPatrocinados } from "~/lib/patrocinio";
import { seo } from "~/lib/seo";
import { SITE, absoluteUrl } from "~/lib/site";
import { comentariosDaMateria } from "~/server/comentarios/leitura.server";
import { abertosNaMateria } from "~/patrocinado/comentarios.server";
import { BotaoAnunciante } from "~/components/patrocinado/BotaoAnunciante";
import { destaquesPagos, sortear } from "~/server/content/destaques-pagos.server";
import { recursosAbertos } from "~/server/loja/recursos.server";
import { getPost, latestPosts, relatedPosts, withToc } from "~/server/content/posts.server";
import { acharAnimePorNomes, getAnime, type AnimeFull } from "~/server/anime/anime.server";
import { animeParaCard, injetarCardsAnime } from "~/server/anime/card-html.server";
import { AdSlot } from "~/components/ads/AdSlot";
import { textoComAnuncios } from "~/lib/anuncios-no-texto";
import { tirarCapaRepetida } from "~/lib/capa-no-texto";
import { loadSidebar } from "~/server/sidebar.server";
import { splitLongParagraphs } from "~/server/robot/html";
import { youtubeIds } from "~/server/tv/tv.server";
import { PAGINA } from "~/lib/layout";

export async function loader({ params, request }: Route.LoaderArgs) {
  const post = await getPost(params.slug);
  if (!post) throw data(null, { status: 404 });
  const path = routePath(request);
  if (path !== post.url) throw redirect(post.url, 301);
  // Parágrafos longos (as matérias do robô antigo vinham em blocos de 150+ palavras) viram parágrafos de 2 a 3 frases.
  const comCards = await injetarCardsAnime(post.html); // cards de anime colocados no texto pelo editor
  let { html, toc } = withToc(splitLongParagraphs(comCards));
  if (post.patrocinio) html = marcarLinksPatrocinados(html);
  // Vídeo no começo do texto: vai para o topo, no lugar da capa.
  let video: string | null = null;
  const lead = html.match(/^\s*(<div class="aspect-video[^"]*">\s*<iframe[\s\S]*?<\/iframe>\s*<\/div>)/i);
  if (lead) {
    video = lead[1];
    html = html.slice(lead[0].length).trimStart();
  }
  const semCapa = video || post.patrocinio ? { html, legenda: null } : tirarCapaRepetida(html, post.image);
  html = semCapa.html;

  // O anime vem só do banco (sem buscar no AniList), para a matéria abrir rápido.
  const now = new Date();
  const anime = post.anilistId ? await getAnime(post.anilistId, { remote: false }).catch(() => null) : null;
  const comentariosPagos = post.patrocinio ? await abertosNaMateria(post.id) : false;
  const [parecidas, comments, sidebar, guia] = await Promise.all([
    relatedPosts(post, 14),
    // Matéria paga só tem comentários se o anunciante abriu.
    post.patrocinio && !comentariosPagos ? { total: 0, raizes: [] } : comentariosDaMateria(post.id, await recursosAbertos(request)),
    loadSidebar("materia", { now, type: post.type, excludeId: post.id, toc }),
    post.anilistId ? latestPosts({ anilistId: post.anilistId, excludeIds: [post.id] }, 3) : [],
  ]);
  // "Leia também" não repete o que a página já mostra (mais lidas da lateral e "Mais sobre" do anime).
  const naPagina = new Set([...guia.map((p) => p.id), ...sidebar.flatMap((b) => (b.kind === "posts" ? b.items.map((p) => p.id) : []))]);
  const novas = parecidas.filter((p) => !naPagina.has(p.id));
  let relacionadas = [...novas, ...parecidas.filter((p) => naPagina.has(p.id))].slice(0, 4);
  // Destaques pagos só nas matérias da redação (a paga nunca mostra anúncio de outro).
  let lateralDaPagina = sidebar;
  if (!post.patrocinio) {
    const pagos = await destaquesPagos();
    const lateral = sortear(pagos.laterais, post.id);
    if (lateral) lateralDaPagina = [{ key: "destaque" as const, kind: "publi" as const, post: lateral }, ...sidebar];
    const extra = sortear(
      pagos.leiaTambem.filter((p) => p.id !== lateral?.id),
      post.id,
    );
    if (extra) relacionadas = [...relacionadas.slice(0, 3), extra];
  }
  const labelComentario = <T extends { criadoEm: string }>(c: T) => ({ ...c, ago: timeAgo(c.criadoEm, now) });
  // Cartão do anime no fim da matéria (quando ela é sobre um anime), a não ser que o texto já tenha o card dele: aí ficam só as outras matérias.
  // Quem não tem anime ligado (anilist_id) pode ter um com o mesmo nome da palavra-chave ou de uma tag; e o anime que ainda não tem ficha
  // no banco é buscado no AniList (que guarda para as próximas visitas).
  let paraCard: AnimeFull | null = anime;
  if (!paraCard && post.anilistId) paraCard = await animeParaCard(post.anilistId);
  if (!paraCard && post.type === "news" && !post.patrocinio) {
    const idPorNome = await acharAnimePorNomes([post.focusKeyword ?? "", ...post.tags.map((t) => t.name)]).catch(() => null);
    if (idPorNome) paraCard = await animeParaCard(idPorNome);
  }
  const noTexto = paraCard && html.includes(`data-anime-card-render="${paraCard.id}"`);
  const cartao: AnimeDaMateria | null =
    paraCard && !noTexto
      ? {
          id: paraCard.id,
          url: paraCard.url,
          title: paraCard.title,
          cover: paraCard.cover,
          format: paraCard.format,
          episodes: paraCard.episodes,
          status: paraCard.status,
          studio: paraCard.studios[0] ?? null,
          streamers: paraCard.streamers,
          proximo: paraCard.nextAiringAt && paraCard.nextEpisode ? { ep: paraCard.nextEpisode, em: paraCard.nextAiringAt } : null,
        }
      : null;
  return {
    post: { ...post, html },
    toc,
    legendaCapa: semCapa.legenda,
    anime: cartao,
    guia: guia.map((p) => ({ url: p.url, title: p.title })),
    related: relacionadas,
    video,
    // Vídeo do YouTube que a matéria mostra (o do topo, senão o primeiro do texto): vira VideoObject no JSON-LD.
    videoId: youtubeIds(video ?? "")[0] ?? youtubeIds(html)[0] ?? null,
    sidebar: lateralDaPagina,
    comentariosPagos,
    comments: { total: comments.total, raizes: comments.raizes.map((c) => ({ ...labelComentario(c), respostas: c.respostas.map(labelComentario) })) },
  };
}

export function meta({ loaderData: d }: Route.MetaArgs) {
  if (!d) return [{ title: "Matéria não encontrada | Anime Profile" }];
  const p = d.post;
  return seo({
    title: p.title,
    description: p.excerpt,
    path: p.url,
    type: "article",
    image: p.image,
    publishedTime: p.publishedAt,
    modifiedTime: p.updatedAt,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": p.type === "news" && !p.patrocinio ? "NewsArticle" : "Article",
      headline: p.title,
      description: p.excerpt ?? undefined,
      image: p.image ? [p.image] : undefined,
      datePublished: p.publishedAt,
      dateModified: p.updatedAt ?? p.publishedAt,
      mainEntityOfPage: absoluteUrl(p.url),
      author: p.patrocinio
        ? { "@type": "Organization", name: p.patrocinio.nome }
        : p.author
        ? { "@type": "Person", name: p.author.name, url: absoluteUrl(p.author.url), ...(p.isAi ? { disambiguatingDescription: "Autor de IA, com revisão da redação" } : {}) }
        : { "@type": "Organization", name: SITE.name },
      publisher: { "@type": "Organization", name: SITE.name, logo: { "@type": "ImageObject", url: absoluteUrl("/logo-192.png") } },
      keywords: p.tags.map((t) => t.name).join(", ") || undefined,
      // Vídeo marcado aqui, na matéria (onde ele é conteúdo), e não na lista da Otaku TV. uploadDate = data da matéria.
      video: d.videoId
        ? {
            "@type": "VideoObject",
            name: p.title,
            description: p.excerpt || p.title,
            thumbnailUrl: [`https://i.ytimg.com/vi/${d.videoId}/hqdefault.jpg`],
            uploadDate: p.publishedAt,
            embedUrl: `https://www.youtube.com/embed/${d.videoId}`,
            url: absoluteUrl(p.url),
          }
        : undefined,
    },
  });
}

export default function Post({ loaderData }: Route.ComponentProps) {
  const { post, related, video, sidebar, comments, comentariosPagos, anime, guia, toc, legendaCapa } = loaderData;
  const anuncie = useSistemas()("anuncie").visivel;
  const section = post.type === "news" ? { label: "Notícias", to: "/noticias?tipo=noticias" } : { label: "Artigos", to: "/artigos" };
  useCronometroMissao("ler_materia", post.id, !post.patrocinio); // Missões: só no navegador de quem está logado
  return (
    <article className={`${PAGINA} flex flex-col gap-10 sm:gap-12`}>
      <div className="grid grid-cols-1 gap-9 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-10">
        <div className="flex min-w-0 flex-col gap-6">
          <header>
            {post.patrocinio && (
              <p className="mb-2 text-sm text-ink-soft">
                <SeloPublicidade tamanho="md" /> Conteúdo pago por {post.patrocinio.nome}
                {anuncie && (
                  <>
                    .{" "}
                    <Link to="/anuncie#como-funciona" className="-my-3 inline-block py-3 underline underline-offset-4 hover:text-ink">
                      Como funciona
                    </Link>
                  </>
                )}
              </p>
            )}
            <nav aria-label="Você está em" className="flex flex-wrap items-center gap-x-1.5 text-sm text-ink-soft">
              <Link to={section.to} className="inline-flex min-h-9 items-center hover:text-ink">
                {section.label}
              </Link>
              {post.category && (
                <>
                  <ChevronRight className="size-3.5" aria-hidden />
                  <Link to={`/categoria/${post.category.slug}`} className="inline-flex min-h-9 items-center font-bold text-link hover:underline">
                    {post.category.name}
                  </Link>
                </>
              )}
            </nav>
            <h1 className="mt-1 font-display text-[1.7rem] leading-[1.12] font-bold text-balance min-[360px]:text-3xl sm:text-4xl xl:text-[2.6rem]">{post.title}</h1>
            {post.excerpt && <p className="mt-3 text-[1.05rem] leading-relaxed text-ink-soft sm:text-lg">{post.excerpt}</p>}
            <div className="mt-5 flex items-center gap-3 border-y border-line py-3">
              {!post.patrocinio && post.author && <FotoAutor autor={post.author} />}
              <div className="min-w-0 flex-1 text-[0.8rem] leading-snug text-ink-soft">
                {post.patrocinio ? (
                  <p className="text-[15px] font-bold text-ink">{post.patrocinio.nome}</p>
                ) : (
                  post.author && (
                    <Link to={post.author.url} className="inline-flex min-h-6 items-center text-[15px] font-bold text-ink hover:underline">
                      {post.author.name}
                    </Link>
                  )
                )}
                <time dateTime={post.publishedAt ?? undefined} className="block">
                  {formatDateTime(post.publishedAt)}
                </time>
                <span className="block">{readingLabel(post.readingMinutes)}</span>
              </div>
              <AcoesMateria postId={post.id} url={absoluteUrl(post.url)} title={post.title} />
            </div>
          </header>

          {/* No celular a foto (ou o vídeo) vem antes do título, de ponta a ponta. Na matéria paga, o aviso de publicidade vem sempre primeiro. */}
          {video ? (
            <div className={`prose-ap max-w-none ${post.patrocinio ? "" : "max-lg:order-first"}`} dangerouslySetInnerHTML={{ __html: video }} />
          ) : (
            post.image && <FotoDaCapa src={post.image} largura={post.imageWidth} legenda={legendaCapa} className={`max-sm:-mx-4 ${post.patrocinio ? "" : "max-lg:order-first max-sm:-mt-8"}`} />
          )}

          <IndiceCelular itens={toc} />

          <div>
            {/* o texto é cortado em parágrafos de primeiro nível para o anúncio do meio entrar sem quebrar o HTML (spoiler, lista, citação) */}
            {(post.patrocinio ? [{ html: post.html }] : textoComAnuncios(post.html, post.type)).map((p, i) =>
              "anuncio" in p ? <AdSlot key={`ad-${i}`} slot="inArticle" /> : <div key={i} className="prose-ap prose-materia max-w-none" dangerouslySetInnerHTML={{ __html: p.html }} />,
            )}
            {post.patrocinio?.botao && <BotaoAnunciante url={post.patrocinio.botao.url} label={post.patrocinio.botao.label} />}
          </div>

          <CartaoAnime anime={anime} mais={guia} />
          <AdSlot slot="endOfArticle" />

          {post.tags.length > 0 && (
            <nav className="flex flex-wrap gap-2" aria-label="Assuntos">
              {post.tags.map((t) => (
                <Link key={t.slug} to={`/tag/${t.slug}`} className={PILULA}>
                  #{t.name}
                </Link>
              ))}
            </nav>
          )}

          <p className="text-sm leading-relaxed text-ink-soft">
            {!post.patrocinio && post.author && (
              <>
                Escrito por{" "}
                <Link to={post.author.url} className="font-semibold text-link underline underline-offset-4">
                  {post.author.name}
                </Link>
                .{" "}
              </>
            )}
            Encontrou um erro?{" "}
            <Link to="/contato" className="font-semibold text-link underline underline-offset-4">
              Peça uma correção
            </Link>
            .
          </p>

          {(!post.patrocinio || comentariosPagos) && <Comentarios lista={comments} postId={post.id} url={post.url} pago={comentariosPagos} />}
        </div>

        <Sidebar blocks={sidebar} label="Mais do Anime Profile" anuncio />
      </div>

      {related.length > 0 && (
        <section
          aria-labelledby="relacionadas"
          onClickCapture={(e) => {
            const href = (e.target as HTMLElement).closest("a")?.getAttribute("href");
            if (href) medir("select_content", { content_type: "leia_tambem", item_id: href });
          }}
        >
          <Cabecalho id="relacionadas" titulo="Leia também" />
          <MobileRow label="Leia também" className="sm:grid-cols-2 lg:grid-cols-4">
            {related.map((p) => (
              <MobileRowItem key={p.id}>
                <div className="group relative">
                  <span className="block overflow-hidden rounded-2xl">
                    <Capa src={p.image} largura={640} className="aspect-[16/10] w-full transition-transform duration-500 group-hover:scale-[1.03]" />
                  </span>
                  {p.patrocinador ? <Detalhe p={p} /> : p.category && <p className="mt-2 text-xs font-bold text-link">{p.category.name}</p>}
                  <h3 className="mt-0.5 font-sans text-[15px] leading-snug font-semibold">
                    <Link to={p.url} className="line-clamp-3 after:absolute after:inset-0 group-hover:underline">
                      {p.title}
                    </Link>
                  </h3>
                </div>
              </MobileRowItem>
            ))}
          </MobileRow>
        </section>
      )}
      <FaixaFim />
    </article>
  );
}

const FotoAutor = ({ autor }: { autor: { name: string; avatar: string | null } }) =>
  autor.avatar ? (
    <img src={autor.avatar} alt="" className="size-11 shrink-0 rounded-full object-cover" />
  ) : (
    <span className="grid size-11 shrink-0 place-items-center rounded-full bg-gradient-brand font-bold" aria-hidden>
      {autor.name[0]}
    </span>
  );
