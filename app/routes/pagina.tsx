// Páginas de texto (institucionais e legais). O conteúdo vem de app/content/paginas/<slug>.md;
// o slug sai do endereço: /sobre → "sobre", /legal/termos → "legal-termos".
import { Monitor, Share, Smartphone } from "lucide-react";
import { data, Link } from "react-router";
import type { Route } from "./+types/pagina";
import { CARTAO } from "~/components/base";
import { useSistemas } from "~/components/layout/UserMenu";
import { PageHeader } from "~/components/PageHeader";
import { INSTITUTIONAL, LEGAL_LINKS } from "~/lib/nav";
import { routePath } from "~/lib/route-path";
import { seo } from "~/lib/seo";
import { getPage } from "~/server/pages.server";
import { PAGINA_SEM_TOPO } from "~/lib/layout";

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

export default function Pagina({ loaderData }: Route.ComponentProps) {
  const { page, path, updatedLabel } = loaderData;
  const legal = path.startsWith("/legal/");
  const instalar = path === "/como-instalar";
  const hasToc = page.toc.length > 0;
  const sistema = useSistemas();
  const outras = [...INSTITUTIONAL, ...LEGAL_LINKS.map((l) => ({ ...l, sistema: undefined }))].filter((l) => l.to !== path && (!l.sistema || sistema(l.sistema).visivel));
  return (
    <article>
      <PageHeader label={legal ? "Políticas do site" : "Anime Profile"} title={page.title} intro={page.intro}>
        {updatedLabel && <p className="mt-5 text-[0.9rem] text-ink-soft">Atualizado em {updatedLabel}</p>}
      </PageHeader>
      <div className={`${PAGINA_SEM_TOPO} ${hasToc ? "lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-14" : ""}`}>
        {hasToc && (
          <>
            <details className="mb-8 rounded-xl border border-line bg-surface lg:hidden">
              <summary className="cursor-pointer px-4 py-3 font-semibold">Nesta página</summary>
              <Toc items={page.toc} />
            </details>
            <aside className="hidden lg:block">
              <div className="sticky top-24">
                <p className="pl-3 text-[0.85rem] font-bold">Nesta página</p>
                <Toc items={page.toc} />
              </div>
            </aside>
          </>
        )}
        <div className="min-w-0">
          {instalar && <PassosInstalar />}
          <div className="prose-ap [&>:first-child]:mt-0!" dangerouslySetInnerHTML={{ __html: page.html }} />
          <nav aria-labelledby="veja-tambem" className="mt-12 border-t border-line pt-6">
            <h2 id="veja-tambem" className="text-[11px] font-bold tracking-[0.18em] text-ink-soft uppercase">
              Veja também
            </h2>
            <ul className="mt-2 flex flex-wrap gap-x-5 text-sm">
              {outras.map((l) => (
                <li key={l.to}>
                  <Link to={l.to} className="inline-flex min-h-11 items-center text-ink-soft underline-offset-4 hover:text-link hover:underline">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </article>
  );
}

const APARELHOS = [
  { nome: "Android (Chrome)", icone: Smartphone, passos: ["Abra o site no Chrome.", "Toque no menu ⋮, no canto superior direito.", "Escolha “Instalar app” ou “Adicionar à tela inicial”."] },
  { nome: "iPhone e iPad (Safari)", icone: Share, passos: ["Abra o site no Safari. No iPhone e no iPad, a instalação só funciona por ele.", "Toque no botão de compartilhar (o quadrado com a seta para cima).", "Escolha “Adicionar à Tela de Início”."] },
  { nome: "Computador (Chrome ou Edge)", icone: Monitor, passos: ["Clique no ícone de instalar, no lado direito da barra de endereço.", "Confirme em “Instalar”.", "O Anime Profile passa a abrir em janela própria, como um programa."] },
];

/** Passo a passo por aparelho, em três cartões (como no antigo). */
function PassosInstalar() {
  return (
    <ul className="mb-8 grid grid-cols-1 gap-4 lg:grid-cols-3">
      {APARELHOS.map(({ nome, icone: Icone, passos }) => (
        <li key={nome} className={`${CARTAO} p-5 sm:p-6`}>
          <h2 className="flex items-center gap-2 font-display text-lg font-bold">
            <Icone className="size-5 shrink-0 text-brand dark:text-glow" aria-hidden /> {nome}
          </h2>
          <ol className="mt-4 space-y-3">
            {passos.map((p, i) => (
              <li key={p} className="flex gap-3 text-[0.95rem] text-ink-soft">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-gradient-brand text-xs font-bold" aria-hidden>
                  {i + 1}
                </span>
                {p}
              </li>
            ))}
          </ol>
        </li>
      ))}
    </ul>
  );
}

function Toc({ items }: { items: { id: string; text: string }[] }) {
  return (
    <ol className="flex flex-col gap-0.5 px-1 pb-3 lg:mt-2 lg:border-l lg:border-line lg:px-0">
      {items.map((t) => (
        <li key={t.id}>
          <a href={`#${t.id}`} className="block rounded-lg px-3 py-1.5 text-[0.9rem] leading-snug text-ink-soft hover:bg-sunken hover:text-ink lg:-ml-px lg:rounded-none lg:border-l lg:border-transparent lg:hover:border-brand lg:hover:bg-transparent">
            {t.text}
          </a>
        </li>
      ))}
    </ol>
  );
}
