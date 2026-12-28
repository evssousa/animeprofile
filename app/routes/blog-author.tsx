// Blog de um autor (/blog/u/:username). Filtros ?categoria= e ?tag= no servidor.
import { data, Link } from "react-router";
import { Rss } from "lucide-react";
import type { Route } from "./+types/blog-author";
import { BrilhoTopo } from "~/components/BrilhoTopo";
import { BOTAO_SECUNDARIO, Eyebrow } from "~/components/base";
import { BlogAvatar, BlogVazio, GradeBlog, quantosPosts } from "~/components/blog";
import { ConviteBlog } from "~/components/blog/Partes";
import { useSistemas } from "~/components/layout/UserMenu";
import { LinhaFiltros } from "~/components/news/Listas";
import { Pagination } from "~/components/posts";
import { blogAuthorUrl } from "~/lib/blog";
import { seo } from "~/lib/seo";
import { absoluteUrl } from "~/lib/site";
import { blogAuthor, listBlogPosts } from "~/server/blog/blog.server";
import { portaoSistema } from "~/server/sistemas/sistemas.server";
import { CONTEINER, PAGINA_SEM_TOPO } from "~/lib/layout";

export async function loader({ params, request }: Route.LoaderArgs) {
  await portaoSistema(request, "blog");
  const author = await blogAuthor(params.username);
  if (!author) throw data(null, { status: 404 });
  const url = new URL(request.url);
  const categoria = url.searchParams.get("categoria") ?? "";
  const tag = url.searchParams.get("tag") ?? "";
  const page = Math.max(1, Number(url.searchParams.get("pagina")) || 1);
  const list = await listBlogPosts({ authorSlug: author.slug, categorySlug: categoria || undefined, tagSlug: tag || undefined }, page, 12);
  return { author, list, categoria, tag };
}

export function meta({ loaderData: d }: Route.MetaArgs) {
  if (!d) return [{ title: "Autor não encontrado | Anime Profile" }];
  const a = d.author;
  const path = blogAuthorUrl(a.slug);
  return seo({
    title: `Blog de ${a.name}`,
    description: `Posts de @${a.slug} no blog do Anime Profile.`,
    path,
    image: a.avatar_url,
    noindex: a.posts === 0 || Boolean(d.categoria || d.tag),
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        { "@type": "ProfilePage", mainEntity: { "@type": "Person", name: a.name, url: absoluteUrl(path), ...(a.avatar_url ? { image: a.avatar_url } : {}) } },
        { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Início", item: absoluteUrl("/") }, { "@type": "ListItem", position: 2, name: "Blog", item: absoluteUrl("/blog") }, { "@type": "ListItem", position: 3, name: a.name, item: absoluteUrl(path) }] },
      ],
    },
  });
}

export default function BlogAuthor({ loaderData }: Route.ComponentProps) {
  const { author: a, list, categoria, tag } = loaderData;
  const perfil = useSistemas()("perfil").visivel;
  const base = blogAuthorUrl(a.slug);
  const filtro = categoria ? `${base}?categoria=${categoria}` : tag ? `${base}?tag=${tag}` : base;
  return (
    <>
      <header className={`relative ${CONTEINER} pt-8 pb-8 sm:pt-10`}>
        <BrilhoTopo />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-8">
          <BlogAvatar src={a.avatar_url} name={a.name} size="size-24 text-4xl sm:size-36 sm:text-6xl" />
          <div className="min-w-0">
            <Eyebrow>Blog da comunidade</Eyebrow>
            <h1 className="mt-2 font-display text-3xl leading-tight font-bold text-balance break-words md:text-4xl">{a.name}</h1>
            <p className="mt-1 text-ink-soft">
              @{a.slug}, {quantosPosts(a.posts)}
              {a.leituras > 1 && `, ${a.leituras.toLocaleString("pt-BR")} leituras`}
            </p>
            {a.bio && <p className="mt-3 max-w-[60ch] text-[1.05rem] leading-relaxed whitespace-pre-line text-pretty">{a.bio}</p>}
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
              {perfil && (
                <Link to={`/u/${a.slug}`} className={BOTAO_SECUNDARIO}>
                  Ver perfil
                </Link>
              )}
              <a href={`${base}/rss.xml`} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-ink">
                <Rss className="size-4" aria-hidden /> Assinar por RSS
              </a>
            </div>
          </div>
        </div>
      </header>
      <div className={`${PAGINA_SEM_TOPO} flex flex-col gap-7 sm:gap-9`}>
        {a.categories.length > 1 && (
          <LinhaFiltros rotulo="Filtrar posts" atual={filtro} fixos={[{ nome: "Todos", to: base }]} itens={a.categories.map((c) => ({ nome: c.name, to: `${base}?categoria=${c.slug}` }))} aVista={4} parado />
        )}
        {list.items.length ? <GradeBlog posts={list.items} semAutor /> : <BlogVazio>{categoria || tag ? "Nenhum post nesse filtro." : "Ainda não publicou nada no Blog."}</BlogVazio>}
        <Pagination page={list.page} pages={list.pages} basePath={base} query={{ ...(categoria ? { categoria } : {}), ...(tag ? { tag } : {}) }} />
        <ConviteBlog />
      </div>
    </>
  );
}
