// Listas: /noticias (tudo), /noticias?tipo=noticias (só notícias) e /artigos. ?pagina=N para paginar.
// O endereço antigo /news redireciona para /noticias (redirects.mjs). As matérias ficam em /noticias/<slug>.
import { data } from "react-router";
import type { Route } from "./+types/posts-list";
import { CorpoLista, Filtros } from "~/components/news/Listas";
import { PageHeader } from "~/components/PageHeader";
import { Pagination } from "~/components/posts";
import { destaquesPagos, sortear } from "~/server/content/destaques-pagos.server";
import { routePath } from "~/lib/route-path";
import { seo } from "~/lib/seo";
import { listCategories, listPosts, type PostType } from "~/server/content/posts.server";
import { loadSidebar } from "~/server/sidebar.server";

const PAGES: Record<string, { type?: PostType; label: string; title: string; destaque?: string; intro: string; description: string }> = {
  "/noticias": {
    label: "Central de notícias",
    title: "O pulso do",
    destaque: "universo otaku",
    intro: "Notícias, artigos e guias sobre animes, mangás, games e cultura pop japonesa, num lugar só.",
    description: "Notícias e artigos de anime, mangá e cultura otaku em português, atualizados todos os dias.",
  },
  "/noticias?tipo=noticias": {
    type: "news",
    label: "Notícias",
    title: "O que está acontecendo agora",
    intro: "Lançamentos, temporadas, indústria e tudo o que movimenta o mundo dos animes e mangás.",
    description: "As últimas notícias de anime, mangá, games e cultura otaku em português.",
  },
  "/artigos": {
    type: "article",
    label: "Artigos",
    title: "Guias, listas e indicações",
    intro: "Onde assistir, ordem para maratonar, curiosidades e listas para o verdadeiro otaku.",
    description: "Guias, listas, indicações e curiosidades sobre animes e mangás.",
  },
};

// Artigos: uma capa e 12 na grade, em todas as páginas.
const porPagina = (type?: PostType) => (type === "article" ? 13 : 12);

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const pathname = routePath(request).replace(/\/$/, "") || "/noticias";
  const path = pathname === "/noticias" && url.searchParams.get("tipo") === "noticias" ? "/noticias?tipo=noticias" : pathname;
  const cfg = PAGES[path];
  if (!cfg) throw data(null, { status: 404 });
  const page = Math.max(1, Number(url.searchParams.get("pagina")) || 1);
  const [list, categories, sidebar] = await Promise.all([listPosts({ type: cfg.type, patrocinadas: "incluir" }, page, porPagina(cfg.type)), listCategories(cfg.type), loadSidebar("central", { now: new Date(), type: cfg.type })]);
  if (page > list.pages && list.total > 0) throw data(null, { status: 404 });
  const pagos = await destaquesPagos();
  // Matéria de capa paga: só na página 1 e na lista do tipo dela.
  const capaPaga = page === 1 && pagos.capa && (!cfg.type || pagos.capa.type === cfg.type) ? pagos.capa : null;
  const lateral = sortear(pagos.laterais, capaPaga?.id);
  return { path, cfg, list, categories: categories.filter((c) => c.slug !== "sem-categoria").map(({ name, slug }) => ({ name, slug })), capaPaga, agora: Date.now(), sidebar: lateral ? [{ key: "destaque" as const, kind: "publi" as const, post: lateral }, ...sidebar] : sidebar };
}

export function meta({ loaderData: d }: Route.MetaArgs) {
  if (!d) return [{ title: "Página não encontrada | Anime Profile" }];
  const page = d.list.page;
  return seo({
    title: page > 1 ? `${d.cfg.label}: página ${page}` : d.cfg.label === "Central de notícias" ? "Notícias e artigos de anime" : d.cfg.label,
    description: d.cfg.description,
    path: page > 1 ? `${d.path}${d.path.includes("?") ? "&" : "?"}pagina=${page}` : d.path,
  });
}

export default function PostsList({ loaderData }: Route.ComponentProps) {
  const { path, cfg, list, categories, capaPaga, sidebar, agora } = loaderData;
  const vitrine = cfg.type === "article";
  // Matéria paga só é a "Matéria de capa" quando comprou o destaque.
  const capa = list.page === 1 || vitrine ? (capaPaga ?? list.items.find((p) => !p.patrocinador && p.image) ?? null) : null;
  return (
    <>
      <PageHeader label={cfg.label} title={cfg.title} destaque={cfg.destaque} intro={cfg.intro} />
      <CorpoLista
        filtros={<Filtros atual={path} categorias={categories} />}
        capa={capa}
        selo={vitrine ? (capa?.category?.name ?? "Artigo") : "Matéria de capa"}
        posts={list.items.filter((p) => p.id !== capa?.id)}
        agora={agora}
        vitrine={vitrine}
        paginas={<Pagination page={list.page} pages={list.pages} basePath={path.split("?")[0]} query={path.includes("?") ? { tipo: "noticias" } : {}} />}
        lateral={sidebar}
      />
    </>
  );
}
