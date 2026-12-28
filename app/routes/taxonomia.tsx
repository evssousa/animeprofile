// /categoria/<slug>, /tag/<slug> e /autores/<slug> (autores de IA): a mesma página de lista, com filtro.
import { data, redirect } from "react-router";
import type { Route } from "./+types/taxonomia";
import { CorpoLista, Filtros } from "~/components/news/Listas";
import { PageHeader } from "~/components/PageHeader";
import { Pagination } from "~/components/posts";
import { routePath } from "~/lib/route-path";
import { seo } from "~/lib/seo";
import { getAiAuthor, getCategory, getTag, listCategories, listPosts, type ListFilter, type PostType } from "~/server/content/posts.server";
import { loadSidebar } from "~/server/sidebar.server";

export async function loader({ params, request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const path = routePath(request);
  const kind = path.split("/")[1] as "categoria" | "tag" | "autores";
  const page = Math.max(1, Number(url.searchParams.get("pagina")) || 1);
  const slug = params.slug;
  let filter: ListFilter;
  let tipo: PostType | undefined; // da categoria: escolhe as outras categorias dos filtros, as mais lidas e o desenho da lista
  let head: { label: string; title: string; intro?: string; avatar?: string | null };

  if (kind === "categoria") {
    const c = await getCategory(slug);
    if (!c) throw data(null, { status: 404 });
    filter = { categoryId: c.id };
    if (c.kind === "news" || c.kind === "article") tipo = c.kind;
    head = { label: c.kind === "publi" ? "Conteúdo pago" : c.kind === "article" ? "Artigos" : "Notícias", title: c.name, intro: c.description ?? undefined };
  } else if (kind === "tag") {
    const t = await getTag(slug);
    if (!t) throw data(null, { status: 404 });
    if (t.redirectTo) throw redirect(`/tag/${t.redirectTo}`, 301);
    filter = { tagId: t.id };
    head = { label: "Assunto", title: `#${t.name}`, intro: `Todas as notícias e artigos sobre ${t.name}.` };
  } else {
    const a = await getAiAuthor(slug);
    if (!a) throw data(null, { status: 404 });
    filter = { authorId: a.id };
    head = { label: "Autor da redação", title: a.name, intro: a.bio ?? "Autor de IA da redação do Anime Profile. Os textos passam por checagens automáticas e podem ser corrigidos pela equipe.", avatar: a.avatar_url };
  }

  // Matéria paga aparece na categoria e na tag; na página de autor, não (ela não tem autor).
  const vitrine = tipo === "article";
  const [list, categorias, sidebar] = await Promise.all([
    listPosts(kind === "autores" ? filter : { ...filter, patrocinadas: "incluir" }, page, vitrine ? 13 : 12),
    kind === "autores" ? [] : listCategories(tipo),
    loadSidebar("taxonomia", { now: new Date(), type: tipo, categoryId: filter.categoryId, tagId: filter.tagId }),
  ]);
  if (page > list.pages && list.total > 0) throw data(null, { status: 404 });
  return { kind, path, head, list, vitrine, sidebar, agora: Date.now(), categorias: categorias.filter((c) => c.slug !== "sem-categoria").map(({ name, slug }) => ({ name, slug })) };
}

export function meta({ loaderData: d }: Route.MetaArgs) {
  if (!d) return [{ title: "Página não encontrada | Anime Profile" }];
  const page = d.list.page;
  return seo({
    title: page > 1 ? `${d.head.title}: página ${page}` : d.head.title,
    description: d.head.intro ?? `Notícias e artigos: ${d.head.title}.`,
    path: page > 1 ? `${d.path}?pagina=${page}` : d.path,
    // Tags com poucas matérias não entram no Google (página rala).
    noindex: d.kind === "tag" && d.list.total < 3,
  });
}

export default function Taxonomia({ loaderData }: Route.ComponentProps) {
  const { kind, path, head, list, vitrine, sidebar, agora, categorias } = loaderData;
  // Com poucas matérias a capa sozinha tomaria a página: aí é só a lista.
  const comCapa = vitrine ? list.items.length > 2 : list.page === 1 && list.items.length > 4;
  const capa = (comCapa && list.items.find((p) => !p.patrocinador && p.image)) || null;
  return (
    <>
      <PageHeader label={head.label} title={head.title} intro={head.intro}>
        <p className="mt-5 text-[0.9rem] text-ink-soft">{list.total === 1 ? "1 matéria" : `${list.total.toLocaleString("pt-BR")} matérias`}</p>
      </PageHeader>
      <CorpoLista
        filtros={kind !== "autores" && <Filtros atual={path} categorias={categorias} />}
        capa={capa}
        selo={kind === "categoria" ? head.title : (capa?.category?.name ?? "Matéria de capa")}
        posts={list.items.filter((p) => p.id !== capa?.id)}
        agora={agora}
        vitrine={vitrine}
        paginas={<Pagination page={list.page} pages={list.pages} basePath={path} />}
        lateral={sidebar}
      />
    </>
  );
}
