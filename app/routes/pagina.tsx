// Páginas de texto: as políticas e o aviso do site novo. O conteúdo vem de app/content/paginas/<slug>.md;
// o slug sai do endereço: /legal/termos → "legal-termos". Resumos, ícones e atalhos das políticas: app/lib/politicas.ts.
import { useEffect, useState } from "react";
import { data, Link } from "react-router";
import { ChevronRight, List } from "lucide-react";
import type { Route } from "./+types/pagina";
import { BOTAO_SECUNDARIO } from "~/components/base";
import { CookiePrefsButton } from "~/components/layout/CookieConsent";
import { PageHeader } from "~/components/PageHeader";
import { PAGINA_SEM_TOPO } from "~/lib/layout";
import { POLITICAS, type Politica } from "~/lib/politicas";
import { routePath } from "~/lib/route-path";
import { seo } from "~/lib/seo";
import { getPage } from "~/server/pages.server";

const dateFmt = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export function loader({ request }: Route.LoaderArgs) {
  const path = routePath(request).replace(/\/$/, "");
  const page = getPage(path.slice(1).replace(/\//g, "-"));
  if (!page) throw data(null, { status: 404 });
  return { page, path, updatedLabel: page.updated ? dateFmt.format(new Date(`${page.updated}T12:00:00Z`)) : null };
}

export function meta({ loaderData: data }: Route.MetaArgs) {
  if (!data) return [{ title: "Página não encontrada | Anime Profile" }];
  return seo({ title: data.page.title, description: data.page.description, path: data.path, type: "article" });
}

type Item = { id: string; text: string };

/** A seção que está sendo lida. */
function useAtual(itens: Item[]) {
  const [atual, setAtual] = useState<string | undefined>(itens[0]?.id);
  useEffect(() => {
    setAtual(itens[0]?.id);
    const io = new IntersectionObserver((e) => e.forEach((x) => x.isIntersecting && setAtual(x.target.id)), { rootMargin: "-80px 0px -65% 0px" });
    for (const t of itens) {
      const el = document.getElementById(t.id);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, [itens]);
  return atual;
}

export default function Pagina({ loaderData }: Route.ComponentProps) {
  const { page, path, updatedLabel } = loaderData;
  const politica = POLITICAS.find((p) => p.to === path);
  const texto = <div className="prose-ap [&>:first-child]:mt-0!" dangerouslySetInnerHTML={{ __html: page.html }} />;
  return (
    <article>
      <PageHeader label={politica ? "Políticas do site" : "Anime Profile"} title={page.title} intro={page.intro}>
        {updatedLabel && <p className="mt-4 text-sm text-ink-soft">Atualizado em {updatedLabel}</p>}
      </PageHeader>
      {politica ? (
        <div className={`${PAGINA_SEM_TOPO} grid grid-cols-1 gap-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-x-12 lg:gap-y-8 min-[97.5rem]:grid-cols-[240px_minmax(0,1fr)_300px]`}>
          <Menu path={path} itens={page.toc} />
          <Resumo p={politica} />
          <div className="min-w-0 lg:col-start-2 min-[97.5rem]:row-start-1">{texto}</div>
        </div>
      ) : (
        <div className={PAGINA_SEM_TOPO}>{texto}</div>
      )}
    </article>
  );
}

/** As seis políticas; a aberta mostra as seções dela. No celular: pílulas que rolam e a lista de seções que abre no toque. */
function Menu({ path, itens }: { path: string; itens: Item[] }) {
  const atual = useAtual(itens);
  return (
    <>
      <div className="min-w-0 space-y-3 lg:hidden">
        <nav aria-label="Políticas" className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:-mx-8 sm:px-8">
          {/* A aberta vem primeiro: assim ela nunca começa escondida na rolagem. */}
          {[...POLITICAS].sort((a, b) => Number(b.to === path) - Number(a.to === path)).map((p) => (
            <Link key={p.to} to={p.to} aria-current={p.to === path ? "page" : undefined} className={`inline-flex min-h-10 shrink-0 items-center rounded-full px-4 text-sm font-semibold whitespace-nowrap ${p.to === path ? "bg-gradient-brand" : "bg-sunken"}`}>
              {p.nome}
            </Link>
          ))}
        </nav>
        {itens.length > 1 && (
          <details key={path} className="group rounded-2xl bg-sunken px-4">
            <summary className="flex min-h-12.5 cursor-pointer list-none items-center gap-2.5 font-semibold [&::-webkit-details-marker]:hidden">
              <List className="size-5" aria-hidden /> Nesta página <ChevronRight className="ml-auto size-5 transition-transform group-open:rotate-90" aria-hidden />
            </summary>
            <ol className="pb-2.5">
              {itens.map((t) => (
                <li key={t.id}>
                  <a href={`#${t.id}`} className="block py-2.5 text-[15px] leading-snug text-ink-soft hover:text-ink">
                    {t.text}
                  </a>
                </li>
              ))}
            </ol>
          </details>
        )}
      </div>
      <nav aria-label="Políticas" className="max-lg:hidden lg:row-span-2 min-[97.5rem]:row-span-1">
        <ul className="sticky top-24 -ml-3 max-h-[calc(100dvh-7rem)] space-y-0.5 overflow-y-auto pb-4 [scrollbar-width:thin]">
          {POLITICAS.map((p) => {
            const on = p.to === path;
            return (
              <li key={p.to}>
                <Link to={p.to} aria-current={on ? "page" : undefined} className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-[15px] font-semibold ${on ? "text-ink" : "text-ink-soft hover:bg-sunken hover:text-ink"}`}>
                  <p.icone className={`size-4.5 shrink-0 ${on ? "text-link" : ""}`} aria-hidden /> {p.nome}
                </Link>
                {on && itens.length > 1 && (
                  <ol className="mb-3 ml-5">
                    {itens.map((t) => (
                      <li key={t.id}>
                        <a href={`#${t.id}`} aria-current={t.id === atual ? "true" : undefined} className={`block border-l-2 py-1.5 pl-5 text-sm leading-snug hover:text-ink ${t.id === atual ? "border-brand font-semibold text-ink" : "border-line text-ink-soft"}`}>
                          {t.text}
                        </a>
                      </li>
                    ))}
                  </ol>
                )}
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}

/** O essencial em linguagem simples. Vale o texto completo, e o quadro diz isso. */
function Resumo({ p }: { p: Politica }) {
  return (
    <aside aria-labelledby="resumo" className="min-w-0 lg:col-start-2 min-[97.5rem]:col-start-3 min-[97.5rem]:row-start-1">
      <div className="rounded-3xl bg-surface p-5 shadow-card sm:p-6 lg:max-w-[70ch] min-[97.5rem]:sticky min-[97.5rem]:top-24">
        <h2 id="resumo" className="font-display text-xl font-bold">
          Em poucas palavras
        </h2>
        <ul className="mt-3 space-y-2.5 text-[15px] leading-relaxed">
          {p.resumo.map((r) => (
            <li key={r} className="border-l-3 border-brand/50 pl-3.5 text-pretty">
              {r}
            </li>
          ))}
        </ul>
        {p.atalhos.length > 0 && (
          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap min-[97.5rem]:flex-col">
            {p.atalhos.map((a) =>
              a === "cookies" ? (
                <CookiePrefsButton key="cookies" className={`${BOTAO_SECUNDARIO} px-4! text-center`} />
              ) : (
                <Link key={a.to} to={a.to} className={`${BOTAO_SECUNDARIO} px-4! text-center`}>
                  {a.texto}
                </Link>
              ),
            )}
          </div>
        )}
        <p className="mt-4 text-sm text-ink-soft">Este resumo só ajuda a ler. O que vale é o texto completo.</p>
      </div>
    </aside>
  );
}
