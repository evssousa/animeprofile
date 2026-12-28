// Categoria ou tag do blog (/blog/categoria/:slug e /blog/tag/:slug). O id da rota diz qual.
import { data } from "react-router";
import type { Route } from "./+types/blog-taxonomia";
import { GradeBlog, quantosPosts } from "~/components/blog";
import { ConviteBlog, FiltrosBlog } from "~/components/blog/Partes";
import { PageHeader } from "~/components/PageHeader";
import { Pagination } from "~/components/posts";
import { routePath } from "~/lib/route-path";
import { seo } from "~/lib/seo";
import { absoluteUrl } from "~/lib/site";
import { blogCategorias, blogTaxonomy, listBlogPosts } from "~/server/blog/blog.server";
import { portaoSistema } from "~/server/sistemas/sistemas.server";
import { PAGINA_SEM_TOPO } from "~/lib/layout";

const kindOf = (request: Request) => (routePath(request).startsWith("/blog/categoria/") ? ("categoria" as const) : ("tag" as const));

export async function loader({ params, request }: Route.LoaderArgs) {
  await portaoSistema(request, "blog");
  const kind = kindOf(request);
  const info = await blogTaxonomy(kind, params.slug);
  if (!info) throw data(null, { status: 404 });
  const page = Math.max(1, Number(new URL(request.url).searchParams.get("pagina")) || 1);
  const filter = kind === "categoria" ? { categorySlug: params.slug } : { tagSlug: params.slug };
  const [list, categorias] = await Promise.all([listBlogPosts(filter, page, 12), blogCategorias()]);
  return { kind, slug: params.slug, name: info.name, total: info.total, list, categorias };
}

export function meta({ loaderData: d }: Route.MetaArgs) {
  if (!d) return [{ title: "Não encontrado | Anime Profile" }];
  const label = d.kind === "categoria" ? "Categoria" : "Tag";
  const path = `/blog/${d.kind}/${d.slug}`;
  return seo({
    title: `${label}: ${d.name}, no Blog`,
    description: `Posts do blog da comunidade ${d.kind === "categoria" ? "na categoria" : "com a tag"} ${d.name}.`,
    path,
    noindex: d.total < 3 || d.list.page > 1,
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        { "@type": "CollectionPage", name: `${label}: ${d.name}`, url: absoluteUrl(path), inLanguage: "pt-BR" },
        { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Blog", item: absoluteUrl("/blog") }, { "@type": "ListItem", position: 2, name: d.name, item: absoluteUrl(path) }] },
      ],
    },
  });
}

export default function BlogTaxonomy({ loaderData }: Route.ComponentProps) {
  const { kind, slug, name, total, list, categorias } = loaderData;
  const path = `/blog/${kind}/${slug}`;
  return (
    <>
      <PageHeader label={kind === "categoria" ? "Categoria do Blog" : "Assunto do Blog"} title={kind === "tag" ? `#${name}` : name} intro={quantosPosts(total)} />
      <div className={`${PAGINA_SEM_TOPO} flex flex-col gap-7 sm:gap-9`}>
        <FiltrosBlog atual={path} fixos={[{ nome: "Todos os posts", to: "/blog" }]} categorias={categorias} />
        <GradeBlog posts={list.items} />
        <Pagination page={list.page} pages={list.pages} basePath={path} />
        <ConviteBlog />
      </div>
    </>
  );
}
