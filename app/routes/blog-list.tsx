// Lista do blog da comunidade (/blog). Busca ?q=, ordem ?ordem=populares|comentados, paginação ?pagina=N.
import { Form, Link } from "react-router";
import { PenLine, Search } from "lucide-react";
import type { Route } from "./+types/blog-list";
import { BOTAO_MARCA } from "~/components/base";
import { BlogDestaque, BlogVazio, GradeBlog, QuemEscreve } from "~/components/blog";
import { ConviteBlog, FiltrosBlog, ORDENS } from "~/components/blog/Partes";
import { PageHeader } from "~/components/PageHeader";
import { Pagination } from "~/components/posts";
import { PAGINA_SEM_TOPO } from "~/lib/layout";
import { seo } from "~/lib/seo";
import { absoluteUrl } from "~/lib/site";
import { blogAutores, blogCategorias, blogFeatured, listBlogPosts, type BlogOrder } from "~/server/blog/blog.server";
import { portaoSistema } from "~/server/sistemas/sistemas.server";

const POR_PAGINA = 12;

export async function loader({ request }: Route.LoaderArgs) {
  await portaoSistema(request, "blog");
  const url = new URL(request.url);
  const o = url.searchParams.get("ordem");
  const order: BlogOrder = o === "populares" || o === "comentados" ? o : "recentes";
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 80);
  const page = Math.max(1, Number(url.searchParams.get("pagina")) || 1);
  // Destaque: a escolha da equipe ou o post mais novo. Fica fora da grade em todas as páginas de "Mais recentes", para nada se repetir.
  const comDestaque = order === "recentes" && !q;
  const abertura = comDestaque && page === 1;
  const [escolhido, novos, autores, categorias] = await Promise.all([
    comDestaque ? blogFeatured() : null,
    comDestaque ? listBlogPosts({}, 1, 1).then((r) => r.items) : [],
    abertura ? blogAutores(4) : [],
    blogCategorias(),
  ]);
  const destaque = escolhido ?? novos[0] ?? null;
  const list = await listBlogPosts({ order, q, excludeIds: destaque ? [destaque.id] : undefined }, page, POR_PAGINA);
  return { list, order, q, destaque: abertura ? destaque : null, selo: escolhido ? "Escolha da equipe" : "Novo no Blog", autores, categorias };
}

export const links: Route.LinksFunction = () => [{ rel: "alternate", type: "application/rss+xml", title: "Blog do Anime Profile", href: "/blog/rss.xml" }];

export function meta({ loaderData: d }: Route.MetaArgs) {
  return seo({
    title: d && d.list.page > 1 ? `Blog da comunidade: página ${d.list.page}` : "Blog da comunidade",
    description: "Opiniões, receitas, listas e histórias escritas por quem usa o Anime Profile.",
    path: d && d.list.page > 1 ? `/blog?pagina=${d.list.page}` : "/blog",
    noindex: Boolean(d?.q),
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        { "@type": "CollectionPage", name: "Blog da comunidade", url: absoluteUrl("/blog"), inLanguage: "pt-BR" },
        { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Início", item: absoluteUrl("/") }, { "@type": "ListItem", position: 2, name: "Blog", item: absoluteUrl("/blog") }] },
      ],
    },
  });
}

export default function BlogList({ loaderData }: Route.ComponentProps) {
  const { list, order, q, destaque, selo, autores, categorias } = loaderData;
  const posts = list.items;
  return (
    <>
      <PageHeader
        label="Blog da comunidade"
        title="Escrito por quem"
        destaque="vive anime"
        intro="Opiniões, receitas, listas e histórias de quem usa o Anime Profile."
        lado={
          <Form method="get" role="search" className="relative">
            {order !== "recentes" && <input type="hidden" name="ordem" value={order} />}
            <label>
              <span className="sr-only">Buscar no Blog</span>
              <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-soft" aria-hidden />
              <input type="search" name="q" defaultValue={q} placeholder="Buscar post ou autor" className="h-12 w-full rounded-full border border-line bg-surface pr-4 pl-12 text-base focus:border-ink-soft focus:outline-none" />
            </label>
          </Form>
        }
      >
        {/* só para quem está logado (o HTML é igual para todos; o CSS mostra com data-logado) */}
        <div className="mt-6 hidden flex-wrap items-center gap-x-5 gap-y-3 logado:flex">
          <Link to="/blog/editor" className={BOTAO_MARCA}>
            <PenLine className="size-4" aria-hidden /> Escrever post
          </Link>
          <Link to="/blog/dashboard" className="inline-flex min-h-11 items-center font-semibold text-link hover:underline">
            Meu blog
          </Link>
        </div>
      </PageHeader>
      <div className={`${PAGINA_SEM_TOPO} flex flex-col gap-7 sm:gap-9`}>
        {destaque && (
          <div className="grid grid-cols-1 gap-5 sm:gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
            <BlogDestaque post={destaque} selo={selo} className="-mx-4 min-h-[min(100vw,430px)] sm:mx-0 sm:min-h-[460px] sm:rounded-[28px]" />
            {autores.length > 0 && <QuemEscreve autores={autores} />}
          </div>
        )}
        <FiltrosBlog atual={order === "recentes" ? "/blog" : `/blog?ordem=${order}`} fixos={ORDENS} categorias={categorias} />
        {q && (
          <p className="text-ink-soft">
            {list.total === 0 ? "Nenhum post encontrado" : list.total === 1 ? "1 post" : `${list.total} posts`} para “{q}”.{" "}
            <Link to="/blog" className="font-semibold text-link underline underline-offset-4">
              Limpar a busca
            </Link>
          </p>
        )}
        {posts.length > 0 ? <GradeBlog posts={posts} /> : !q && !destaque && <BlogVazio>Ainda não há posts publicados.</BlogVazio>}
        <Pagination page={list.page} pages={list.pages} basePath="/blog" query={{ ...(order !== "recentes" ? { ordem: order } : {}), ...(q ? { q } : {}) }} />
        <ConviteBlog />
      </div>
    </>
  );
}
