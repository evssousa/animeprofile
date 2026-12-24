// Blog de um autor (/blog/u/:username). Filtros ?categoria= e ?tag= no servidor.
import { AdSlot } from "~/components/ads/AdSlot";
import { data, Link } from "react-router";
import type { Route } from "./+types/blog-author";
import { BlogAvatar, BlogRow } from "~/components/blog";
import { PageHeader } from "~/components/PageHeader";
import { Pagination } from "~/components/posts";
import { Sidebar } from "~/components/sidebar";
import { blogAuthorUrl } from "~/lib/blog";
import { seo } from "~/lib/seo";
import { absoluteUrl } from "~/lib/site";
import { blogAuthor, listBlogPosts } from "~/server/blog/blog.server";
import { loadSidebar } from "~/server/sidebar.server";
import { portaoSistema } from "~/server/sistemas/sistemas.server";
import { PAGINA_SEM_TOPO } from "~/lib/layout";

export async function loader({ params, request }: Route.LoaderArgs) {
  await portaoSistema(request, "blog");
  const author = await blogAuthor(params.username);
  if (!author) throw data(null, { status: 404 });
  const url = new URL(request.url);
  const categoria = url.searchParams.get("categoria") ?? "";
  const tag = url.searchParams.get("tag") ?? "";
  const page = Math.max(1, Number(url.searchParams.get("pagina")) || 1);
  const now = new Date();
  const [list, all, side] = await Promise.all([
    listBlogPosts({ authorSlug: author.slug, categorySlug: categoria || undefined, tagSlug: tag || undefined }, page, 12),
    categoria || tag ? listBlogPosts({ authorSlug: author.slug }, 1, 1) : null,
    loadSidebar("blog", { now }),
  ]);
  return { author, list, side, categoria, tag, totalPosts: all ? all.total : list.total, now: now.toISOString() };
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
    noindex: d.totalPosts === 0 || Boolean(d.categoria || d.tag),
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
  const { author, list, side, categoria, tag, totalPosts, now } = loaderData;
  const base = blogAuthorUrl(author.slug);
  const chip = (active: boolean) => `rounded-full px-3 py-1.5 text-[0.82rem] font-semibold ${active ? "bg-ink text-paper" : "border border-line bg-surface hover:bg-sunken"}`;
  const filtros = (
    <>
      {author.categories.length > 0 && (
        <div>
          <h2 className="text-[1.05rem] font-extrabold">Categorias</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link to={base} className={chip(!categoria && !tag)}>
              Todos
            </Link>
            {author.categories.map((c) => (
              <Link key={c.slug} to={`${base}?categoria=${c.slug}`} className={chip(c.slug === categoria)}>
                {c.name} <span className="opacity-60">{c.total}</span>
              </Link>
            ))}
          </div>
        </div>
      )}
      {author.tags.length > 0 && (
        <div>
          <h2 className="text-[1.05rem] font-extrabold">Tags</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {author.tags.map((t) => (
              <Link key={t.slug} to={`${base}?tag=${t.slug}`} className={chip(t.slug === tag)}>
                #{t.name} <span className="opacity-60">{t.total}</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </>
  );
  return (
    <>
      <PageHeader label="Blog da comunidade" title={`Blog de ${author.name}`} intro={author.bio ?? undefined}>
        <nav aria-label="Você está em" className="mt-4 flex flex-wrap items-center gap-2 text-[0.85rem] text-ink-soft">
          <Link to="/" className="hover:text-ink">
            Início
          </Link>
          <span aria-hidden>/</span>
          <Link to="/blog" className="hover:text-ink">
            Blog
          </Link>
          <span aria-hidden>/</span>
          <span className="text-ink">{author.name}</span>
        </nav>
        <div className="mt-6 flex items-center gap-3 text-ink-soft">
          <BlogAvatar src={author.avatar_url} name={author.name} size="size-12" />
          <span>
            @{author.slug} · {totalPosts} {totalPosts === 1 ? "post" : "posts"} ·{" "}
            <a href={`${base}/rss.xml`} className="underline">
              RSS
            </a>
          </span>
        </div>
      </PageHeader>
      <div className={`${PAGINA_SEM_TOPO} grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_340px]`}>
        <section aria-label="Posts do autor" className="min-w-0">
          {(author.categories.length > 0 || author.tags.length > 0) && (
            <div className="mb-6 flex flex-col gap-4 lg:hidden" aria-label="Filtros">
              {filtros}
            </div>
          )}
          {list.items.length ? (
            <div className="flex flex-col gap-4">
              {list.items.map((p) => (
                <BlogRow key={p.id} post={p} now={now} semAutor />
              ))}
            </div>
          ) : (
            <p className="rounded-2xl border border-line bg-surface p-8 text-center text-ink-soft">{categoria || tag ? "Nenhum post nesse filtro." : "Este autor ainda não publicou nada no blog."}</p>
          )}
          <div className="mt-8">
            {list.items.length > 0 && <AdSlot slot="list" />}
            <Pagination page={list.page} pages={list.pages} basePath={base} query={{ ...(categoria ? { categoria } : {}), ...(tag ? { tag } : {}) }} />
          </div>
        </section>
        <div className="flex min-w-0 flex-col gap-6">
          {(author.categories.length > 0 || author.tags.length > 0) && (
            <aside aria-label="Filtros" className="hidden flex-col gap-6 lg:flex">
              {filtros}
            </aside>
          )}
          <Sidebar blocks={side} label="Mais do blog" anuncio />
        </div>
      </div>
    </>
  );
}
