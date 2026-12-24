// Listas: /noticias (tudo), /noticias?tipo=noticias (só notícias) e /artigos. ?pagina=N para paginar.
// O endereço antigo /news redireciona para /noticias (redirects.mjs). As matérias ficam em /noticias/<slug>.
import { data } from "react-router";
import type { Route } from "./+types/posts-list";
import { CapaGrande } from "~/components/CapaGrande";
import { PageHeader } from "~/components/PageHeader";
import { Link } from "react-router";
import { ChevronDown, Clock, Sparkles } from "lucide-react";
import { BOTAO_MARCA, BOTAO_PUBLI } from "~/components/base";
import { Pagination, PostHorizontal, SeloPublicidade } from "~/components/posts";
import { destaquesPagos, sortear } from "~/server/content/destaques-pagos.server";
import { readingLabel } from "~/lib/format";
import { isCardImage } from "~/lib/images";
import { AdSlot } from "~/components/ads/AdSlot";
import { Sidebar } from "~/components/sidebar";
import { routePath } from "~/lib/route-path";
import { seo } from "~/lib/seo";
import { listCategories, listPosts, type PostType } from "~/server/content/posts.server";
import { loadSidebar } from "~/server/sidebar.server";
import { PAGINA_SEM_TOPO } from "~/lib/layout";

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

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const pathname = routePath(request).replace(/\/$/, "") || "/noticias";
  const path = pathname === "/noticias" && url.searchParams.get("tipo") === "noticias" ? "/noticias?tipo=noticias" : pathname;
  const cfg = PAGES[path];
  if (!cfg) throw data(null, { status: 404 });
  const page = Math.max(1, Number(url.searchParams.get("pagina")) || 1);
  const [list, categories, sidebar] = await Promise.all([listPosts({ type: cfg.type, patrocinadas: "incluir" }, page, 12), listCategories(cfg.type), loadSidebar("central", { now: new Date(), type: cfg.type })]);
  if (page > list.pages && list.total > 0) throw data(null, { status: 404 });
  const pagos = await destaquesPagos();
  // Matéria de capa paga: só na página 1 e na lista do tipo dela.
  const capaPaga = page === 1 && pagos.capa && (!cfg.type || pagos.capa.type === cfg.type) ? pagos.capa : null;
  const lateral = sortear(pagos.laterais, capaPaga?.id);
  return { path, cfg, list, categories: categories.slice(0, 30), capaPaga, sidebar: lateral ? [{ key: "destaque" as const, kind: "publi" as const, post: lateral }, ...sidebar] : sidebar };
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
  const { path, cfg, list, categories, capaPaga, sidebar } = loaderData;
  const first = list.page === 1;
  // Matéria paga só é a "Matéria de capa" quando comprou o destaque.
  const lead = capaPaga ?? list.items.find((p) => !p.patrocinador);
  const rest = list.items.filter((p) => p !== lead && p.id !== lead?.id);
  const tabs = [
    { label: "Todos", to: "/noticias" },
    { label: "Notícias", to: "/noticias?tipo=noticias" },
    { label: "Artigos", to: "/artigos" },
  ];
  const itens = first ? rest : list.items;
  return (
    <>
      <PageHeader label={cfg.label} title={cfg.title} destaque={cfg.destaque} intro={cfg.intro} />

      <div className={`${PAGINA_SEM_TOPO} grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-10`}>
        <div className="flex min-w-0 flex-col gap-8">
          {first && lead && (
            <article className="group relative h-[360px] overflow-hidden rounded-3xl border border-line shadow-card sm:h-[460px]">
              {lead.image && <CapaGrande src={lead.image} borrada={!isCardImage(lead)} className={`absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-[1.03] ${isCardImage(lead) ? "" : "scale-110 blur-2xl"}`} />}
              <div className="absolute inset-0 bg-gradient-to-t from-paper via-paper/70 to-transparent" aria-hidden />
              <div className="absolute inset-x-0 bottom-0 flex max-w-2xl flex-col items-start gap-3 p-5 sm:p-8">
                {lead.patrocinador ? (
                  <span className="flex flex-wrap items-center gap-2 text-xs text-ink-soft">
                    <SeloPublicidade tamanho="md" />
                    Conteúdo pago por {lead.patrocinador}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-2 rounded-md bg-gradient-brand px-3 py-1.5 text-[11px] font-bold tracking-widest uppercase">
                    <Sparkles className="size-3" aria-hidden /> Matéria de capa
                  </span>
                )}
                <h2 className="font-display text-2xl leading-tight font-bold sm:text-3xl md:text-4xl">
                  <Link to={lead.url} className="after:absolute after:inset-0">
                    {lead.title}
                  </Link>
                </h2>
                {lead.excerpt && <p className="line-clamp-2 max-w-xl text-ink-soft">{lead.excerpt}</p>}
                <div className="mt-1 flex flex-wrap items-center gap-4">
                  <span className={`${lead.patrocinador ? BOTAO_PUBLI : BOTAO_MARCA} pointer-events-none`}>{lead.patrocinador ? "Ler a matéria" : "Ler agora"}</span>
                  <span className="inline-flex items-center gap-1.5 text-sm text-ink-soft">
                    <Clock className="size-3.5" aria-hidden /> {readingLabel(lead.readingMinutes)}
                  </span>
                </div>
              </div>
            </article>
          )}

          <div className="flex items-center justify-between gap-2 sm:gap-3">
            <nav aria-label="Tipo de matéria" className="flex gap-1.5 overflow-x-auto pb-1 sm:gap-2 [scrollbar-width:none]">
              {tabs.map((t) => (
                <Link key={t.to} to={t.to} aria-current={t.to === path ? "page" : undefined} className={`shrink-0 rounded-full px-3 py-2 text-[0.8rem] sm:px-6 sm:text-sm font-bold transition-all ${t.to === path ? "bg-gradient-brand shadow-glow" : "border border-line bg-surface text-ink-soft hover:border-brand/40"}`}>
                  {t.label}
                </Link>
              ))}
            </nav>
            {categories.length > 0 && (
              <details className="group/cat relative shrink-0">
                <summary className="flex min-h-10 cursor-pointer list-none items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-[0.8rem] font-bold text-ink-soft sm:px-4 sm:text-sm hover:border-brand/40 [&::-webkit-details-marker]:hidden">
                  Categorias <ChevronDown className="size-4 transition-transform group-open/cat:rotate-180" aria-hidden />
                </summary>
                <div className="absolute right-0 z-20 mt-2 max-h-80 w-72 overflow-y-auto rounded-2xl border border-line bg-surface p-2 shadow-card">
                  <ul>
                    {categories.map((c) => (
                      <li key={c.slug}>
                        <Link to={`/categoria/${c.slug}`} className="block rounded-xl px-3 py-2 text-sm font-semibold hover:bg-sunken">
                          {c.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </details>
            )}
          </div>

          {list.items.length === 0 ? (
            <p className="rounded-2xl border border-line bg-surface py-16 text-center text-ink-soft">Ainda não há matérias publicadas aqui.</p>
          ) : (
            <div className="flex flex-col gap-3">
              {itens.slice(0, 5).map((p) => (
                <PostHorizontal key={p.id} post={p} />
              ))}
              <AdSlot slot="list" />
              {itens.slice(5).map((p) => (
                <PostHorizontal key={p.id} post={p} />
              ))}
            </div>
          )}
          <Pagination page={list.page} pages={list.pages} basePath={path.split("?")[0]} query={path.includes("?") ? { tipo: "noticias" } : {}} />
        </div>
        <Sidebar blocks={sidebar} label="Mais do Anime Profile" anuncio />
      </div>
    </>
  );
}
