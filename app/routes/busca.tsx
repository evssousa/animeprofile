// Busca em /busca?q=termo. Procura todos os termos no título e no resumo, sem diferenciar acento.
import { Form } from "react-router";
import { Search } from "lucide-react";
import type { Route } from "./+types/busca";
import { PageHeader } from "~/components/PageHeader";
import { Pagination, PostGrid } from "~/components/posts";
import { seo } from "~/lib/seo";
import { listPosts } from "~/server/content/posts.server";
import { PAGINA_SEM_TOPO } from "~/lib/layout";

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 100);
  const page = Math.max(1, Number(url.searchParams.get("pagina")) || 1);
  const list = q.length >= 2 ? await listPosts({ search: q }, page, 24) : null;
  return { q, list };
}

export function meta({ loaderData: d }: Route.MetaArgs) {
  return seo({ title: d?.q ? `Busca: ${d.q}` : "Buscar", path: "/busca", noindex: true });
}

export default function Busca({ loaderData }: Route.ComponentProps) {
  const { q, list } = loaderData;
  return (
    <>
      <PageHeader label="Buscar" title={q ? `Resultados para “${q}”` : "O que você procura?"}>
        <Form method="get" role="search" className="mt-7 flex max-w-xl gap-2">
          <label className="relative flex-1">
            <span className="sr-only">Buscar no site</span>
            <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-soft" aria-hidden />
            <input
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Anime, mangá, personagem..."
              autoFocus={!q}
              className="h-12 w-full rounded-full border border-line bg-surface pr-4 pl-12 text-ink placeholder:text-ink-soft focus:bg-sunken focus:outline-none"
            />
          </label>
          <button type="submit" className="rounded-full bg-gradient-brand px-6 font-semibold shadow-glow hover:opacity-90">
            Buscar
          </button>
        </Form>
      </PageHeader>
      <div className={`${PAGINA_SEM_TOPO} flex flex-col gap-10`}>
        {!list ? (
          <p className="text-ink-soft">Digite pelo menos 2 letras para buscar nas notícias e nos artigos.</p>
        ) : list.total === 0 ? (
          <p className="text-ink-soft">Nada encontrado para “{q}”. Tente outro termo, ou menos palavras.</p>
        ) : (
          <>
            <p className="text-ink-soft">{list.total === 1 ? "1 matéria encontrada" : `${list.total.toLocaleString("pt-BR")} matérias encontradas`}</p>
            <PostGrid posts={list.items} />
            <Pagination page={list.page} pages={list.pages} basePath="/busca" query={{ q }} />
          </>
        )}
      </div>
    </>
  );
}
