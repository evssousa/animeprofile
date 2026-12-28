// Post do blog (/blog/:username/:slug): a mesma página da matéria (capa atrás do título, índice na lateral), com quem escreveu em evidência.
import { useEffect, useState } from "react";
import { data, Link, redirect } from "react-router";
import { ChevronRight, Sparkles } from "lucide-react";
import type { Route } from "./+types/blog-post";
import { AdSlot } from "~/components/ads/AdSlot";
import { BlogAvatar, BlogTile, curtidas, TextoDoPost } from "~/components/blog";
import { BarraAcoes } from "~/components/blog/BarraAcoes";
import { CartaoAutor, ConviteBlog } from "~/components/blog/Partes";
import { Cabecalho } from "~/components/home/Cabecalho";
import { MobileRow, MobileRowItem } from "~/components/MobileRow";
import { AcoesMateria, FundoDaCapa, IndiceCelular } from "~/components/news/PartesMateria";
import { PILULA } from "~/components/news/Pecas";
import { Comentarios } from "~/components/comentarios/Comentarios";
import { Sidebar } from "~/components/sidebar";
import { textoComAnuncios } from "~/lib/anuncios-no-texto";
import { blogAuthorUrl, stripMarkdown } from "~/lib/blog";
import { tirarCapaRepetida } from "~/lib/capa-no-texto";
import { formatDateLong, formatDateTime, readingLabel, timeAgo } from "~/lib/format";
import { CONTEINER, PAGINA_SEM_TOPO } from "~/lib/layout";
import { routePath } from "~/lib/route-path";
import { seo } from "~/lib/seo";
import { SITE, absoluteUrl } from "~/lib/site";
import { blogAuthor, getBlogPost, relatedBlogPosts } from "~/server/blog/blog.server";
import { loadSidebar } from "~/server/sidebar.server";
import { comentariosDaMateria } from "~/server/comentarios/leitura.server";
import { recursosAbertos } from "~/server/loja/recursos.server";
import { portaoSistema } from "~/server/sistemas/sistemas.server";

export async function loader({ params, request }: Route.LoaderArgs) {
  await portaoSistema(request, "blog");
  const post = await getBlogPost(params.slug);
  if (!post) throw data(null, { status: 404 });
  // O endereço certo leva o username do autor; qualquer outro vai para ele (301).
  if (routePath(request) !== post.url) throw redirect(post.url, 301);
  const now = new Date();
  const [comments, related, side, autor] = await Promise.all([
    comentariosDaMateria(post.id, await recursosAbertos(request)),
    relatedBlogPosts(post, 4),
    loadSidebar("blog", { now, toc: post.toc, tocTitulo: "Neste post", excludeId: post.id }),
    blogAuthor(post.author.slug),
  ]);
  const label = <T extends { criadoEm: string }>(c: T) => ({ ...c, ago: timeAgo(c.criadoEm, now) });
  const { contentMd, ...rest } = post;
  return {
    post: { ...rest, html: tirarCapaRepetida(post.html, post.coverUrl).html, description: stripMarkdown(post.excerpt || contentMd || post.html.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim().slice(0, 158) },
    comments: { total: comments.total, raizes: comments.raizes.map((c) => ({ ...label(c), respostas: c.respostas.map(label) })) },
    related,
    side,
    autor: { bio: autor?.bio ?? null, posts: autor?.posts ?? 1 },
  };
}

export function meta({ loaderData: d }: Route.MetaArgs) {
  if (!d) return [{ title: "Post não encontrado | Anime Profile" }];
  const p = d.post;
  const canonical = p.promotedArticleSlug ? `/artigos/${p.promotedArticleSlug}` : undefined;
  return seo({
    title: p.title,
    description: p.description,
    path: p.url,
    canonical,
    type: "article",
    image: p.coverUrl,
    publishedTime: p.publishedAt,
    modifiedTime: p.updatedAt,
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "BlogPosting",
          headline: p.title,
          description: p.description,
          image: p.coverUrl ? [p.coverUrl] : undefined,
          datePublished: p.publishedAt,
          dateModified: p.updatedAt ?? p.publishedAt,
          mainEntityOfPage: absoluteUrl(canonical ?? p.url),
          inLanguage: "pt-BR",
          author: { "@type": "Person", name: p.author.name, url: absoluteUrl(blogAuthorUrl(p.author.slug)) },
          publisher: { "@type": "Organization", name: SITE.name, logo: { "@type": "ImageObject", url: absoluteUrl("/logo-192.png") } },
        },
        {
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Início", item: absoluteUrl("/") },
            { "@type": "ListItem", position: 2, name: "Blog", item: absoluteUrl("/blog") },
            { "@type": "ListItem", position: 3, name: p.title, item: absoluteUrl(p.url) },
          ],
        },
      ],
    },
  });
}

/** A largura da capa não está no banco (costuma ser de outro site): o navegador mede e o fundo passa de desfocado a nítido. */
function useLargura(src: string | null) {
  const [medida, setMedida] = useState<{ src: string; largura: number } | null>(null);
  useEffect(() => {
    if (!src) return;
    const img = new Image();
    img.onload = () => setMedida({ src, largura: img.naturalWidth });
    img.src = src;
    return () => {
      img.onload = null;
    };
  }, [src]);
  return medida?.src === src ? (medida?.largura ?? null) : null;
}

export default function BlogPost({ loaderData }: Route.ComponentProps) {
  const { post, comments, related, side, autor } = loaderData;
  const cat = post.categories[0];
  const largura = useLargura(post.coverUrl);
  return (
    <article>
      <header className="relative isolate">
        {post.coverUrl && <FundoDaCapa src={post.coverUrl} largura={largura} />}
        <div className={`${CONTEINER} pb-7 sm:pb-9 ${post.coverUrl ? "pt-36 sm:pt-44 lg:pt-52" : "pt-8 sm:pt-10"}`}>
          <nav aria-label="Você está em" className={`flex w-fit max-w-full flex-wrap items-center gap-x-1.5 text-sm ${post.coverUrl ? "mb-3 rounded-full bg-paper/85 px-3.5 text-ink" : "text-ink-soft"}`}>
            <Link to="/blog" className="inline-flex min-h-9 items-center hover:text-ink">
              Blog
            </Link>
            {cat && (
              <>
                <ChevronRight className="size-3.5" aria-hidden />
                <Link to={`/blog/categoria/${cat.slug}`} className="inline-flex min-h-9 items-center font-bold text-link hover:underline">
                  {cat.name}
                </Link>
              </>
            )}
          </nav>
          <h1 className="mt-1 max-w-[26ch] font-display text-[1.7rem] leading-[1.1] font-bold text-balance min-[360px]:text-3xl sm:text-4xl lg:text-5xl">{post.title}</h1>
          {post.excerpt && <p className="mt-3.5 max-w-[62ch] text-[1.05rem] leading-relaxed text-ink sm:text-lg">{post.excerpt}</p>}
          <div className="mt-6 flex max-w-[52rem] items-center gap-3.5">
            <BlogAvatar src={post.author.avatarUrl} name={post.author.name} size="size-14 text-xl" />
            <div className="min-w-0 flex-1 text-[0.8rem] leading-snug text-ink-soft">
              <Link to={post.author.url} className="inline-flex min-h-6 max-w-full items-center text-base font-bold text-ink hover:underline">
                <span className="truncate">{post.author.name}</span>
              </Link>
              <time dateTime={post.publishedAt ?? undefined} className="block">
                {formatDateTime(post.publishedAt)}
              </time>
              <span className="block">{[readingLabel(post.readingMinutes), curtidas(post)].filter(Boolean).join(", ")}</span>
            </div>
            <AcoesMateria url={absoluteUrl(post.url)} title={post.title} />
          </div>
        </div>
      </header>

      <div className={`${PAGINA_SEM_TOPO} flex flex-col gap-10 pt-2 sm:gap-12`}>
        <div className="grid grid-cols-1 gap-9 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-10">
          <div className="flex min-w-0 flex-col gap-6">
            {post.promotedArticleSlug && (
              <p className="flex flex-wrap items-center gap-x-2 rounded-2xl bg-brand-soft px-4 py-3 text-[15px] font-semibold">
                <Sparkles className="size-4 text-brand dark:text-glow" aria-hidden />
                Este post virou artigo oficial do site.
                <Link to={`/artigos/${post.promotedArticleSlug}`} className="text-link underline underline-offset-4">
                  Ler o artigo
                </Link>
              </p>
            )}
            <IndiceCelular itens={post.toc} titulo="Neste post" />
            {/* anúncio no meio do texto, cortando só entre parágrafos de primeiro nível */}
            <TextoDoPost key={post.id}>
              {textoComAnuncios(post.html, "article").map((p, i) =>
                "anuncio" in p ? <AdSlot key={`ad-${i}`} slot="inArticle" /> : <div key={i} className="prose-ap prose-materia max-w-none" dangerouslySetInnerHTML={{ __html: p.html }} />,
              )}
            </TextoDoPost>

            <BarraAcoes postId={post.id} autor={{ nome: post.author.name, slug: post.author.slug }} postHref={post.url} />
            <CartaoAutor autor={{ ...post.author, ...autor }} />
            <AdSlot slot="endOfArticle" />

            {post.tags.length > 0 && (
              <nav className="flex flex-wrap gap-2" aria-label="Assuntos">
                {post.tags.map((t) => (
                  <Link key={t.slug} to={`/blog/tag/${t.slug}`} className={PILULA}>
                    #{t.name}
                  </Link>
                ))}
              </nav>
            )}
            <p className="text-sm leading-relaxed text-ink-soft">
              Publicado em {formatDateLong(post.publishedAt)}. Este texto é de quem assina e não representa a redação do Anime Profile.{" "}
              <Link to="/contato" className="font-semibold text-link underline underline-offset-4 logado:hidden!">
                Denunciar este post
              </Link>
            </p>
            <Comentarios lista={comments} postId={post.id} url={post.url} />
          </div>
          <Sidebar blocks={side} label="Mais do Blog" anuncio />
        </div>

        {related.length > 0 && (
          <section aria-labelledby="relacionados">
            <Cabecalho id="relacionados" titulo="Mais do Blog" to="/blog" link="Ver tudo" />
            <MobileRow label="Mais do Blog" className="sm:grid-cols-2 lg:grid-cols-4">
              {related.map((p) => (
                <MobileRowItem key={p.id}>
                  <BlogTile post={p} />
                </MobileRowItem>
              ))}
            </MobileRow>
          </section>
        )}
        <ConviteBlog />
      </div>
    </article>
  );
}
