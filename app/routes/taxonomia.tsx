// /categoria/<slug>, /tag/<slug> e /autores/<slug> (autores de IA): a mesma página de lista, com filtro.
import { AdSlot } from "~/components/ads/AdSlot";
import { data, redirect } from "react-router";
import type { Route } from "./+types/taxonomia";
import { PageHeader } from "~/components/PageHeader";
import { Pagination, PostCard } from "~/components/posts";
import { routePath } from "~/lib/route-path";
import { seo } from "~/lib/seo";
import { getAiAuthor, getCategory, getTag, listPosts, type ListFilter } from "~/server/content/posts.server";
import { PAGINA_SEM_TOPO } from "~/lib/layout";

export async function loader({ params, request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const path = routePath(request);
  const kind = path.split("/")[1] as "categoria" | "tag" | "autores";
  const page = Math.max(1, Number(url.searchParams.get("pagina")) || 1);
  const slug = params.slug;
  let filter: ListFilter;
  let head: { label: string; title: string; intro?: string; avatar?: string | null };

  if (kind === "categoria") {
    const c = await getCategory(slug);
    if (!c) throw data(null, { status: 404 });
    filter = { categoryId: c.id };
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
    head = { label: "Autor da redação", title: a.name, intro: a.bio ?? "Autor de IA da redação do Anime Profile. Todo texto passa por revisão humana.", avatar: a.avatar_url };
  }

  // Matéria paga aparece na categoria e na tag; na página de autor, não (ela não tem autor).
  const list = await listPosts(kind === "autores" ? filter : { ...filter, patrocinadas: "incluir" }, page, 12);
  if (page > list.pages && list.total > 0) throw data(null, { status: 404 });
  return { kind, path, head, list };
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
  const { path, head, list } = loaderData;
  return (
    <>
      <PageHeader label={head.label} title={head.title} intro={head.intro}>
        <p className="mt-5 text-[0.9rem] text-ink-soft">{list.total === 1 ? "1 matéria" : `${list.total.toLocaleString("pt-BR")} matérias`}</p>
      </PageHeader>
      <div className={`${PAGINA_SEM_TOPO} flex flex-col gap-10`}>
        {list.items.length ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {list.items.map((p, i) => (
              <PostCard key={p.id} post={p} priority={i < 4} hover={false} />
            ))}
          </div>
        ) : (
          <p className="rounded-2xl border border-line bg-surface py-16 text-center text-ink-soft">Ainda não há matérias aqui.</p>
        )}
        {list.items.length > 0 && <AdSlot slot="list" />}
        <Pagination page={list.page} pages={list.pages} basePath={path} />
      </div>
    </>
  );
}
