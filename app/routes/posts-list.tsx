// Listas: /noticias (tudo), /noticias?tipo=noticias (só notícias) e /artigos. ?pagina=N para paginar.
// O endereço antigo /news redireciona para /noticias (redirects.mjs). As matérias ficam em /noticias/<slug>.
import { data } from "react-router";
import type { Route } from "./+types/posts-list";
import { PageHeader } from "~/components/PageHeader";
import { Chips, Pagination, PostGrid, PostOverlay } from "~/components/posts";
import { AdSlot } from "~/components/ads/AdSlot";
import { Sidebar } from "~/components/sidebar";
import { routePath } from "~/lib/route-path";
import { seo } from "~/lib/seo";
import { listCategories, listPosts, type PostType } from "~/server/content/posts.server";
import { loadSidebar } from "~/server/sidebar.server";

const PAGES: Record<string, { type?: PostType; label: string; title: string; intro: string; description: string }> = {
  "/noticias": {
    label: "Central de notícias",
    title: "O pulso do universo otaku",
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

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const pathname = routePath(request).replace(/\/$/, "") || "/noticias";
  const path = pathname === "/noticias" && url.searchParams.get("tipo") === "noticias" ? "/noticias?tipo=noticias" : pathname;
  const cfg = PAGES[path];
  if (!cfg) throw data(null, { status: 404 });
  const page = Math.max(1, Number(url.searchParams.get("pagina")) || 1);
  const [list, categories, sidebar] = await Promise.all([listPosts({ type: cfg.type }, page, 24), listCategories(cfg.type), loadSidebar("central", { now: new Date(), type: cfg.type })]);
  if (page > list.pages && list.total > 0) throw data(null, { status: 404 });
  return { path, cfg, list, categories: categories.slice(0, 12), sidebar };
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
  const { path, cfg, list, categories, sidebar } = loaderData;
  const first = list.page === 1;
  const [lead, ...rest] = list.items;
  const tabs = [
    { label: "Tudo", to: "/noticias" },
    { label: "Notícias", to: "/noticias?tipo=noticias" },
    { label: "Artigos", to: "/artigos" },
  ];
  return (
    <>
      <PageHeader label={cfg.label} title={cfg.title} intro={cfg.intro}>
        <div className="mt-7 flex flex-wrap gap-2">
          {tabs.map((t) => (
            <a
              key={t.to}
              href={t.to}
              aria-current={t.to === path ? "page" : undefined}
              className={`rounded-full px-6 py-2 text-sm font-bold transition-all ${t.to === path ? "bg-gradient-brand shadow-glow" : "border border-line bg-surface text-ink-soft hover:border-brand/40"}`}
            >
              {t.label}
            </a>
          ))}
        </div>
      </PageHeader>

      <div className="mx-auto flex max-w-[1328px] flex-col gap-12 px-4 py-10 sm:px-8 sm:py-12 lg:px-14">
        {categories.length > 0 && <Chips items={categories.map((c) => ({ label: c.name, to: `/categoria/${c.slug}` }))} />}

        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="flex min-w-0 flex-col gap-10">
            {list.items.length === 0 ? (
              <p className="text-ink-soft">Ainda não há matérias publicadas aqui.</p>
            ) : (
              <>
                {first && lead && <PostOverlay post={lead} className="min-h-[300px] sm:min-h-[420px]" titleClass="text-[1.7rem] sm:text-[2.1rem]" />}
                <PostGrid posts={first ? rest : list.items} cols={3} />
                <AdSlot slot="list" />
              </>
            )}
            <Pagination page={list.page} pages={list.pages} basePath={path.split("?")[0]} query={path.includes("?") ? { tipo: "noticias" } : {}} />
          </div>
          <Sidebar blocks={sidebar} label="Mais do Anime Profile" anuncio />
        </div>
      </div>
    </>
  );
}
