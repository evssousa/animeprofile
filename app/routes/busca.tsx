// Busca em /busca?q=termo&em=aba: matérias, animes, álbuns de figurinhas e pessoas, juntos ou por aba.
// Sem termo (ou sem resultado) mostra o que está em alta. Só consulta o banco; o AniList fica em /animes?q=.
import { useEffect, useRef } from "react";
import { Form, Link } from "react-router";
import { Search, SearchX } from "lucide-react";
import type { Route } from "./+types/busca";
import { AnimePoster, PosterGrid } from "~/components/anime";
import { BOTAO_MARCA } from "~/components/base";
import { Albuns, Descubra, Destaque, Pessoas, Titulo } from "~/components/busca/Pecas";
import { Linha, LinhaFiltros } from "~/components/news/Listas";
import { PILULA } from "~/components/news/Pecas";
import { PageHeader } from "~/components/PageHeader";
import { Pagination } from "~/components/posts";
import { guardarBusca } from "~/lib/buscas-recentes";
import { PAGINA_SEM_TOPO } from "~/lib/layout";
import { seo } from "~/lib/seo";
import { ABAS, buscar, descobrir, lerAba, quisDizer, type Aba } from "~/server/busca.server";

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") ?? "").trim().replace(/\s+/g, " ").slice(0, 100);
  const aba = lerAba(url.searchParams.get("em"));
  const page = Math.max(1, Math.floor(Number(url.searchParams.get("pagina"))) || 1);
  // Só letras soltas ("a b") casariam com o site inteiro.
  const valida = q.split(" ").some((p) => p.length >= 2);
  const r = valida ? await buscar(q, aba, page) : null;
  const achou = r ? Object.values(r.total).some((n) => n > 0) : false;
  const [quis, d] = achou ? [null, null] : await Promise.all([r ? quisDizer(q) : null, descobrir()]);
  return { q, aba, r: achou ? r : null, valida, quis, d, abas: ABAS, agora: Date.now() };
}

export function meta({ loaderData: d }: Route.MetaArgs) {
  return seo({ title: d?.q ? `Busca: ${d.q}` : "Buscar", path: "/busca", noindex: true });
}

const NOMES: Record<Aba, string> = { tudo: "Tudo", noticias: "Notícias", artigos: "Artigos", animes: "Animes", albuns: "Álbuns", pessoas: "Pessoas" };
const INTRO = "Notícias, artigos, animes, álbuns de figurinhas e pessoas, tudo num lugar só.";
const num = (n: number) => n.toLocaleString("pt-BR");
const link = (q: string, aba: Aba = "tudo") => `/busca?q=${encodeURIComponent(q)}${aba === "tudo" ? "" : `&em=${aba}`}`;

function Campo({ q }: { q: string }) {
  const campo = useRef<HTMLInputElement>(null);
  // Só no computador: no celular o teclado cobriria as sugestões da página.
  useEffect(() => {
    if (!q && matchMedia("(min-width: 1024px)").matches) campo.current?.focus({ preventScroll: true });
  }, [q]);
  return (
    <Form method="get" role="search" className="mt-6 flex max-w-2xl gap-2">
      <label className="relative min-w-0 flex-1">
        <span className="sr-only">Buscar no site</span>
        <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-soft" aria-hidden />
        <input
          key={q}
          ref={campo}
          type="search"
          name="q"
          defaultValue={q}
          maxLength={100}
          placeholder="Anime ou notícia"
          className="h-13 w-full rounded-full bg-surface pr-4 pl-12 text-ink shadow-card placeholder:text-ink-soft focus:outline-2 focus:outline-brand"
        />
      </label>
      <button type="submit" className={BOTAO_MARCA}>Buscar</button>
    </Form>
  );
}

export default function Busca({ loaderData }: Route.ComponentProps) {
  const { q, aba, r, valida, quis, d, abas, agora } = loaderData;
  useEffect(() => {
    if (r) guardarBusca(q);
  }, [q, r]);
  return (
    <>
      <PageHeader label="Buscar" title={q ? "Resultados para" : "O que você"} destaque={q ? `“${q}”` : "procura?"} intro={q ? undefined : INTRO}>
        <Campo q={q} />
      </PageHeader>
      <div className={`${PAGINA_SEM_TOPO} flex flex-col gap-9 sm:gap-11`}>
        {r ? (
          <>
            <LinhaFiltros
              rotulo="Tipo de resultado"
              atual={link(q, aba)}
              fixos={[{ nome: "Tudo", to: link(q) }, ...abas.filter((a) => r.total[a] > 0 || a === aba).map((a) => ({ nome: `${NOMES[a]} (${num(r.total[a])})`, to: link(q, a) }))]}
              itens={[]}
              aVista={0}
            />
            {aba === "tudo" ? <Tudo q={q} r={r} agora={agora} /> : <UmaAba q={q} aba={aba} r={r} />}
          </>
        ) : (
          <>
            {q && <Nada q={q} valida={valida} quis={quis} />}
            {d && <Descubra d={d} />}
          </>
        )}
      </div>
    </>
  );
}

type Achados = NonNullable<Route.ComponentProps["loaderData"]["r"]>;

const Materias = ({ posts }: { posts: Achados["posts"] }) => (
  <ul className="-my-4 divide-y divide-line sm:-my-5">{posts.map((p) => <Linha key={p.id} p={p} comData />)}</ul>
);

function Tudo({ q, r, agora }: { q: string; r: Achados; agora: number }) {
  const lateral = r.albuns.length > 0 || r.pessoas.length > 0;
  const { noticias, artigos } = r.total;
  const animes = r.total.animes - (r.destaque ? 1 : 0);
  return (
    <>
      {r.destaque && <Destaque anime={r.destaque} album={r.albumDoDestaque} materias={{ total: noticias, to: link(q, "noticias") }} agora={agora} />}
      {r.animes.length > 0 && (
        <section aria-labelledby="animes-t">
          <Titulo id="animes-t" ver={animes > r.animes.length ? { to: link(q, "animes"), texto: `Ver os ${num(r.total.animes)} animes` } : undefined}>{r.destaque ? "Mais animes com esse nome" : "Animes"}</Titulo>
          <PosterGrid>{r.animes.map((a) => <AnimePoster key={a.id} anime={a} />)}</PosterGrid>
        </section>
      )}
      <div className={lateral && r.posts.length > 0 ? "grid grid-cols-1 gap-9 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-12" : "contents"}>
        {r.posts.length > 0 && (
          <section aria-labelledby="materias-t" className="min-w-0">
            <Titulo id="materias-t">Notícias e artigos</Titulo>
            <Materias posts={r.posts} />
            {noticias + artigos > r.posts.length && (
              <p className="mt-6 flex flex-wrap gap-2.5">
                {noticias > 0 && <Link to={link(q, "noticias")} className={PILULA}>{noticias === 1 ? "Ver a notícia" : `Ver as ${num(noticias)} notícias`}</Link>}
                {artigos > 0 && <Link to={link(q, "artigos")} className={PILULA}>{artigos === 1 ? "Ver o artigo" : `Ver os ${num(artigos)} artigos`}</Link>}
              </p>
            )}
          </section>
        )}
        {lateral && (
          <div className="flex min-w-0 flex-col gap-9">
            {r.albuns.length > 0 && (
              <section aria-labelledby="albuns-t">
                <Titulo id="albuns-t" ver={r.total.albuns > r.albuns.length ? { to: link(q, "albuns"), texto: "Ver todos" } : undefined}>Álbuns de figurinhas</Titulo>
                <Albuns albuns={r.albuns} className={r.posts.length ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-1" : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"} />
              </section>
            )}
            {r.pessoas.length > 0 && (
              <section aria-labelledby="pessoas-t">
                <Titulo id="pessoas-t" ver={r.total.pessoas > r.pessoas.length ? { to: link(q, "pessoas"), texto: "Ver todas" } : undefined}>Pessoas</Titulo>
                <Pessoas pessoas={r.pessoas} className={r.posts.length ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-1" : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"} />
              </section>
            )}
          </div>
        )}
      </div>
    </>
  );
}

const LARGO = "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";

function UmaAba({ q, aba, r }: { q: string; aba: Aba; r: Achados }) {
  if (aba !== "tudo" && r.total[aba] === 0)
    return (
      <p className="text-ink-soft">
        Nada aqui para “{q}”. <Link to={link(q)} className="font-semibold text-link hover:underline">Ver tudo o que achamos</Link>
      </p>
    );
  return (
    <section aria-label={NOMES[aba]} className="flex flex-col gap-9">
      {r.posts.length > 0 && <Materias posts={r.posts} />}
      {r.animes.length > 0 && <PosterGrid>{r.animes.map((a) => <AnimePoster key={a.id} anime={a} />)}</PosterGrid>}
      {r.albuns.length > 0 && <Albuns albuns={r.albuns} className={LARGO} />}
      {r.pessoas.length > 0 && <Pessoas pessoas={r.pessoas} className={LARGO} />}
      <Pagination page={r.pagina} pages={r.paginas} basePath="/busca" query={{ q, em: aba }} />
    </section>
  );
}

function Nada({ q, valida, quis }: { q: string; valida: boolean; quis: string | null }) {
  return (
    <section aria-labelledby="nada-t" className="flex flex-col items-start gap-4 rounded-3xl bg-surface p-5 shadow-card sm:flex-row sm:items-center sm:gap-6 sm:p-7">
      <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-sunken text-link"><SearchX className="size-7" aria-hidden /></span>
      <div className="min-w-0 flex-1">
        <h2 id="nada-t" className="font-display text-xl font-bold sm:text-2xl">{valida ? "Não achamos nada com esse nome" : "Escreva pelo menos 2 letras"}</h2>
        {quis ? (
          <p className="mt-1.5 text-lg">
            Você quis dizer <Link to={link(quis)} className="font-bold text-link underline underline-offset-4">{quis}</Link>?
          </p>
        ) : (
          <p className="mt-1.5 text-ink-soft">Confira se o nome está certo, use menos palavras ou tente o nome em japonês ou em inglês.</p>
        )}
      </div>
      {valida && !quis && <Link to={`/animes?q=${encodeURIComponent(q)}`} className={`${BOTAO_MARCA} max-sm:w-full`}>Procurar na lista completa de animes</Link>}
    </section>
  );
}
