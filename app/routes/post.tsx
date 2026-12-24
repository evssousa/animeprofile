// Página da matéria: /noticias/<slug> e /artigos/<slug>, os mesmos endereços do site antigo.
// Se o tipo do endereço não bater (artigo aberto em /noticias), redireciona para o certo.
import { useSistemas } from "~/components/layout/UserMenu";
import { MobileRow, MobileRowItem } from "~/components/MobileRow";
import { useCronometroMissao } from "~/lib/missoes/use-cronometro-missao";
import { medir } from "~/analytics/gtag";
import { data, Link, redirect } from "react-router";
import type { Route } from "./+types/post";
import { CapaGrande } from "~/components/CapaGrande";
import { BotaoSalvar } from "~/components/BotaoSalvar";
import { Comentarios } from "~/components/comentarios/Comentarios";
import { ShareBar } from "~/components/post-extras";
import { Sidebar } from "~/components/sidebar";
import { PostCard } from "~/components/posts";
import { formatDateLong, formatDateTime, readingLabel, timeAgo } from "~/lib/format";
import { routePath } from "~/lib/route-path";
import { marcarLinksPatrocinados } from "~/lib/patrocinio";
import { seo } from "~/lib/seo";
import { SITE, absoluteUrl } from "~/lib/site";
import { isSideImage, isWideImage, SIDE_MAX_ZOOM } from "~/lib/images";
import { getAnime } from "~/server/anime/anime.server";
import { comentariosDaMateria } from "~/server/comentarios/leitura.server";
import { abertosNaMateria } from "~/patrocinado/comentarios.server";
import { BotaoAnunciante } from "~/components/patrocinado/BotaoAnunciante";
import { destaquesPagos, sortear } from "~/server/content/destaques-pagos.server";
import { recursosAbertos } from "~/server/loja/recursos.server";
import { getPost, relatedPosts, withToc } from "~/server/content/posts.server";
import { acharAnimePorNomes, type AnimeFull } from "~/server/anime/anime.server";
import { animeCardHtml, animeParaCard, injetarCardsAnime } from "~/server/anime/card-html.server";
import { AdSlot } from "~/components/ads/AdSlot";
import { textoComAnuncios } from "~/lib/anuncios-no-texto";
import { loadSidebar } from "~/server/sidebar.server";
import { splitLongParagraphs } from "~/server/robot/html";
import { youtubeIds } from "~/server/tv/tv.server";
import { CONTEINER, PAGINA } from "~/lib/layout";

export async function loader({ params, request }: Route.LoaderArgs) {
  const post = await getPost(params.slug);
  if (!post) throw data(null, { status: 404 });
  const path = routePath(request);
  if (path !== post.url) throw redirect(post.url, 301);
  // A capa fica só atrás do título (cabeçalho). No corpo, o primeiro item só é um vídeo, quando a matéria tem.
  // Parágrafos longos (as matérias do robô antigo vinham em blocos de 150+ palavras) viram parágrafos de 2 a 3 frases.
  const comCards = await injetarCardsAnime(post.html); // cards de anime colocados no texto pelo editor
  let { html, toc } = withToc(splitLongParagraphs(comCards));
  if (post.patrocinio) html = marcarLinksPatrocinados(html);
  // Vídeo no começo do texto: vai ANTES da matéria, em largura total.
  let video: string | null = null;
  const lead = html.match(/^\s*(<div class="aspect-video[^"]*">\s*<iframe[\s\S]*?<\/iframe>\s*<\/div>)/i);
  if (lead) {
    video = lead[1];
    html = html.slice(lead[0].length).trimStart();
  }

  // Barra lateral (como no site antigo): anime da matéria, destaque, últimas, comentários, índice e em alta
  // (docs/plano-sidebars.md). O anime vem só do banco (sem buscar no AniList), para a matéria abrir rápido.
  const now = new Date();
  const anime = post.anilistId ? await getAnime(post.anilistId, { remote: false }).catch(() => null) : null;
  const comentariosPagos = post.patrocinio ? await abertosNaMateria(post.id) : false;
  const [related, comments, sidebar] = await Promise.all([
    relatedPosts(post, 4),
    // Matéria paga só tem comentários se o anunciante abriu.
    post.patrocinio && !comentariosPagos ? { total: 0, raizes: [] } : comentariosDaMateria(post.id, await recursosAbertos(request)),
    loadSidebar("materia", { now, type: post.type, excludeId: post.id, anilistId: post.anilistId, anime, toc }),
  ]);
  // Destaques pagos só nas matérias da redação (a paga nunca mostra anúncio de outro).
  let lateralDaPagina = sidebar;
  let relacionadas = related;
  if (!post.patrocinio) {
    const pagos = await destaquesPagos();
    const lateral = sortear(pagos.laterais, post.id);
    if (lateral) {
      const bloco = { key: "destaque" as const, kind: "publi" as const, post: lateral };
      const i = sidebar.findIndex((b) => b.key === "destaque");
      const depoisDoAnime = sidebar.findIndex((b) => b.key === "anime") + 1;
      lateralDaPagina = i >= 0 ? sidebar.map((b, n) => (n === i ? bloco : b)) : [...sidebar.slice(0, depoisDoAnime), bloco, ...sidebar.slice(depoisDoAnime)];
    }
    const extra = sortear(
      pagos.leiaTambem.filter((p) => p.id !== lateral?.id),
      post.id,
    );
    if (extra) relacionadas = [...related.slice(0, 3), extra];
  }
  const labelComentario = <T extends { criadoEm: string }>(c: T) => ({ ...c, ago: timeAgo(c.criadoEm, now) });
  // Card "Sobre o anime" no fim da matéria (quando ela é sobre um anime), a não ser que o texto já tenha o card desse anime.
  // Quem não tem anime ligado (anilist_id) pode ter um com o mesmo nome da palavra-chave ou de uma tag; e o anime que ainda não tem ficha
  // no banco é buscado no AniList (que guarda para as próximas visitas).
  let paraCard: AnimeFull | null = anime;
  if (!paraCard && post.anilistId) paraCard = await animeParaCard(post.anilistId);
  if (!paraCard && post.type === "news" && !post.patrocinio) {
    const idPorNome = await acharAnimePorNomes([post.focusKeyword ?? "", ...post.tags.map((t) => t.name)]).catch(() => null);
    if (idPorNome) paraCard = await animeParaCard(idPorNome);
  }
  const animeCard = paraCard && !html.includes(`data-anime-card-render="${paraCard.id}"`) ? animeCardHtml(paraCard) : null;
  return {
    post: { ...post, html },
    animeCard,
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
  const { post, related, video, sidebar, comments, comentariosPagos, animeCard } = loaderData;
  const anuncie = useSistemas()("anuncie").visivel;
  const section = post.type === "news" ? { label: "Notícias", to: "/noticias?tipo=noticias" } : { label: "Artigos", to: "/artigos" };
  useCronometroMissao("ler_materia", post.id, !post.patrocinio); // Missões: só no navegador de quem está logado
  return (
    <article>
      <header className="relative isolate overflow-hidden border-b border-line">
        {post.image && (isWideImage(post) || !isSideImage(post)) && (
          <>
            {/* Capa larga ocupa o topo todo; capa pequena demais vira fundo desfocado (esticada, ficaria pixelada). */}
            <CapaGrande src={post.image} borrada={!isWideImage(post)} className={`absolute inset-0 -z-20 size-full object-cover ${isWideImage(post) ? "opacity-70" : "scale-110 opacity-60 blur-2xl"}`} />
            <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-paper via-paper/80 to-paper/30" />
          </>
        )}
        {post.image && !isWideImage(post) && isSideImage(post) && (
          <>
            {/* Capa média (480 a 1279 px): nítida no lado direito, sem esticar até a largura da tela; o degradê leva ao título.
                Capa pequena ganha uma área mais estreita (no máximo 1,5x a largura dela) para não ficar borrada. */}
            <CapaGrande src={post.image} style={{ maxWidth: Math.min(1040, Math.round((post.imageWidth ?? 0) * SIDE_MAX_ZOOM)) }} className="absolute inset-y-0 right-0 -z-20 h-full w-full object-cover opacity-70 md:w-[62%] md:opacity-90" />
            <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-paper via-paper/80 to-paper/30 md:bg-gradient-to-r md:from-paper md:from-[38%] md:via-paper/70 md:via-[55%] md:to-paper/10" />
            <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 hidden h-24 bg-gradient-to-t from-paper to-transparent md:block" />
          </>
        )}
        <div className={`${CONTEINER} pt-6 pb-8 sm:pt-10 sm:pb-10 lg:pt-16`}>
        {post.patrocinio && (
          <p className="mb-2 text-xs text-ink-soft">
            <span className="font-bold text-ink">PUBLICIDADE</span> · conteúdo pago por {post.patrocinio.nome}
            {anuncie && (
              <>
                {" "}
                ·{" "}
                <Link to="/anuncie#como-funciona" className="-my-3 inline-block py-3 underline underline-offset-4 hover:text-ink">
                  como funciona
                </Link>
              </>
            )}
          </p>
        )}
        <nav aria-label="Você está em" className="flex flex-wrap items-center gap-2 text-sm text-ink-soft">
          <Link to="/" className="inline-flex min-h-11 items-center hover:text-ink">
            Início
          </Link>
          <span aria-hidden>/</span>
          <Link to={section.to} className="inline-flex min-h-11 items-center hover:text-ink">
            {section.label}
          </Link>
          {post.category && (
            <>
              <span aria-hidden>/</span>
              <Link to={`/categoria/${post.category.slug}`} className="inline-flex min-h-11 items-center font-semibold text-link hover:underline">
                {post.category.name}
              </Link>
            </>
          )}
        </nav>
        <h1 className="mt-2 max-w-[28ch] font-display text-3xl leading-tight font-bold text-balance md:text-5xl">{post.title}</h1>
        {post.excerpt && <p className="mt-4 max-w-[64ch] text-base leading-relaxed text-ink-soft sm:text-lg">{post.excerpt}</p>}
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm text-ink-soft">
          {post.patrocinio && <span className="font-semibold text-ink">Publicidade · {post.patrocinio.nome}</span>}
          {!post.patrocinio && post.author && (
            <Link to={post.author.url} className="flex items-center gap-2.5 font-semibold text-ink hover:underline">
              {post.author.avatar ? (
                <img src={post.author.avatar} alt="" className="size-9 rounded-full object-cover" />
              ) : (
                <span className="grid size-9 place-items-center rounded-full bg-gradient-brand font-bold">{post.author.name[0]}</span>
              )}
              {post.author.name}
            </Link>
          )}
          <time dateTime={post.publishedAt ?? undefined}>{formatDateTime(post.publishedAt)}</time>
          <span>{readingLabel(post.readingMinutes)}</span>
        </div>
        </div>
      </header>

      <div className={PAGINA}>
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <div className="mb-8">
            <div className="flex flex-wrap items-center gap-3">
              <ShareBar url={absoluteUrl(post.url)} title={post.title} />
              <BotaoSalvar postId={post.id} />
            </div>
          </div>
          {video && <div className="prose-ap mb-8 max-w-none" dangerouslySetInnerHTML={{ __html: video }} />}
          {/* o texto é cortado em parágrafos de primeiro nível para o anúncio do meio entrar sem quebrar o HTML (spoiler, lista, citação) */}
          {(post.patrocinio ? [{ html: post.html }] : textoComAnuncios(post.html, post.type)).map((p, i) =>
            "anuncio" in p ? <AdSlot key={`ad-${i}`} slot="inArticle" /> : <div key={i} className="prose-ap max-w-none" dangerouslySetInnerHTML={{ __html: p.html }} />,
          )}
          {post.patrocinio?.botao && <BotaoAnunciante url={post.patrocinio.botao.url} label={post.patrocinio.botao.label} />}
          {animeCard && <div className="prose-ap mt-8 max-w-none" dangerouslySetInnerHTML={{ __html: animeCard }} />}
          <AdSlot slot="endOfArticle" />

          {post.tags.length > 0 && (
            <div className="mt-12 flex flex-wrap gap-2" aria-label="Assuntos">
              {post.tags.map((t) => (
                <Link key={t.slug} to={`/tag/${t.slug}`} className="rounded-full border border-line bg-surface px-3.5 py-2.5 text-[0.85rem] font-semibold text-ink-soft hover:text-ink">
                  #{t.name}
                </Link>
              ))}
            </div>
          )}

          {!post.patrocinio && post.author && (
            <aside className="mt-10 flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-surface p-5 shadow-card">
              {post.author.avatar ? (
                <img src={post.author.avatar} alt="" className="size-14 rounded-full object-cover" />
              ) : (
                <span className="grid size-14 place-items-center rounded-full bg-gradient-brand text-xl font-bold">{post.author.name[0]}</span>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-[0.8rem] font-bold text-brand dark:text-glow">Escrito por</p>
                <p className="font-display text-lg font-bold">{post.author.name}</p>
                {post.authorBio && <p className="mt-1 text-[0.9rem] text-ink-soft">{post.authorBio}</p>}
              </div>
              <Link to={post.author.url} className="rounded-full border border-line px-4 py-2.5 text-sm font-semibold hover:bg-sunken">
                Ver perfil
              </Link>
            </aside>
          )}

          <p className="mt-8 text-[0.85rem] text-ink-soft">
            Publicado em {formatDateLong(post.publishedAt)}. Encontrou um erro?{" "}
            <Link to="/contato" className="font-semibold text-link underline">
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
            className="mt-16 border-t border-line pt-12"
            onClickCapture={(e) => {
              const href = (e.target as HTMLElement).closest("a")?.getAttribute("href");
              if (href) medir("select_content", { content_type: "leia_tambem", item_id: href });
            }}
          >
            <h2 id="relacionadas" className="font-display text-2xl font-bold">
              Leia também
            </h2>
            <MobileRow label="Leia também" className="mt-6 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((p) => (
                <MobileRowItem key={p.id}>
                  <PostCard post={p} hover={false} />
                </MobileRowItem>
              ))}
            </MobileRow>
          </section>
        )}
      </div>
    </article>
  );
}
