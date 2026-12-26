// Corpo das listas da News (/noticias, /artigos, categorias, assuntos e autores): filtros, capa, matérias por dia (ou a vitrine dos
// artigos), paginação, lateral e a faixa do fim.
import { type ReactNode, useEffect, useRef } from "react";
import { Link } from "react-router";
import { ChevronDown } from "lucide-react";
import { AdSlot } from "~/components/ads/AdSlot";
import { SeloPublicidade } from "~/components/posts";
import { Sidebar } from "~/components/sidebar";
import { diaMes, readingLabel } from "~/lib/format";
import { PAGINA_SEM_TOPO } from "~/lib/layout";
import { agruparPorDia } from "~/lib/por-dia";
import type { SideBlockData } from "~/lib/sidebar";
import type { PostCard as Card } from "~/server/content/posts.server";
import { FaixaFim } from "./FaixaFim";
import { Capa, CapaMateria } from "./Pecas";

const TIPOS = [
  { nome: "Tudo", to: "/noticias" },
  { nome: "Notícias", to: "/noticias?tipo=noticias" },
  { nome: "Artigos", to: "/artigos" },
];
const A_VISTA = 4; // cabe numa linha com o menu aberto em 1366 px
const pilula = (ativa: boolean) => `h-10 shrink-0 items-center rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-colors ${ativa ? "bg-gradient-brand" : "bg-sunken hover:text-link"}`;

type Filtro = { nome: string; to: string };

/** Tipo e categoria das matérias. */
export const Filtros = ({ atual, categorias }: { atual: string; categorias: { name: string; slug: string }[] }) => (
  <LinhaFiltros rotulo="Filtrar matérias" atual={atual} fixos={TIPOS} itens={categorias.map((c) => ({ nome: c.name, to: `/categoria/${c.slug}` }))} aVista={A_VISTA} />
);

/**
 * Filtros em pílulas numa linha só: os fixos, um traço e o resto. No celular a linha rola (e já abre no escolhido); no computador, o que
 * passa de `aVista` fica em "Mais", e o escolhido que estava lá vem para a frente. `parado`: a página não volta ao topo ao filtrar.
 */
export function LinhaFiltros({ rotulo, atual, fixos, itens, aVista, parado = false }: { rotulo: string; atual: string; fixos: Filtro[]; itens: Filtro[]; aVista: number; parado?: boolean }) {
  const escondido = itens.findIndex((i) => i.to === atual) >= aVista;
  const cats = escondido ? [...itens].sort((a, b) => Number(b.to === atual) - Number(a.to === atual)) : itens;
  const resto = cats.slice(aVista);
  const linha = useRef<HTMLElement>(null);
  const mais = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (mais.current) mais.current.open = false;
    const el = linha.current;
    const ativa = el?.querySelector("[aria-current=page]");
    if (el && ativa) el.scrollLeft += ativa.getBoundingClientRect().left - el.getBoundingClientRect().left - 16;
  }, [atual]);
  const item = (f: Filtro, extra = "inline-flex") => (
    <Link key={f.to} to={f.to} preventScrollReset={parado} aria-current={f.to === atual ? "page" : undefined} className={`${extra} ${pilula(f.to === atual)}`}>
      {f.nome}
    </Link>
  );
  return (
    <nav ref={linha} aria-label={rotulo} className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden">
      {fixos.map((t) => item(t))}
      {cats.length > 0 && <span className="mx-1 h-5 w-px shrink-0 bg-line" aria-hidden />}
      {cats.map((c, i) => item(c, i < aVista ? "inline-flex" : "inline-flex sm:hidden"))}
      {resto.length > 0 && (
        <details ref={mais} className="group/mais relative hidden sm:block">
          <summary className={`inline-flex cursor-pointer list-none gap-1 ${pilula(false)} [&::-webkit-details-marker]:hidden`}>
            Mais <ChevronDown className="size-4 transition-transform group-open/mais:rotate-180" aria-hidden />
          </summary>
          <ul className="absolute right-0 z-20 mt-2 max-h-80 w-64 overflow-y-auto rounded-2xl border border-line bg-surface p-2 shadow-card">
            {resto.map((c) => (
              <li key={c.to}>
                <Link to={c.to} preventScrollReset={parado} className="block rounded-xl px-3 py-2.5 text-sm font-semibold hover:bg-sunken">
                  {c.nome}
                </Link>
              </li>
            ))}
          </ul>
        </details>
      )}
    </nav>
  );
}

const Rotulo = ({ p }: { p: Card }) =>
  p.patrocinador ? (
    <p className="text-xs text-ink-soft">
      <SeloPublicidade /> {p.patrocinador}
    </p>
  ) : (
    p.category && <p className="text-[0.8rem] font-bold text-link">{p.category.name}</p>
  );

/** Matéria numa linha: foto, categoria, título e resumo. */
export function Linha({ p, comData }: { p: Card; comData: boolean }) {
  return (
    <li className="group relative grid grid-cols-[minmax(0,1fr)_96px] items-start gap-3.5 py-4 min-[360px]:grid-cols-[minmax(0,1fr)_112px] sm:grid-cols-[200px_minmax(0,1fr)] sm:items-center sm:gap-5.5 sm:py-5">
      <span className="order-last block overflow-hidden rounded-xl sm:order-first sm:rounded-2xl">
        <Capa src={p.image} largura={640} className="aspect-[6/5] w-full transition-transform duration-500 group-hover:scale-[1.03] sm:aspect-[16/10]" />
      </span>
      <div className="min-w-0">
        <Rotulo p={p} />
        <h3 className="mt-0.5 font-sans text-base leading-snug font-semibold sm:text-lg">
          <Link to={p.url} className="line-clamp-4 after:absolute after:inset-0 group-hover:underline sm:line-clamp-3">
            {p.title}
          </Link>
        </h3>
        {p.excerpt && <p className="mt-1.5 line-clamp-2 hidden text-sm text-ink-soft sm:block">{p.excerpt}</p>}
        <p className="mt-1.5 text-[0.8rem] text-ink-soft">{comData ? `${diaMes(p.publishedAt)}, ` : ""}{readingLabel(p.readingMinutes)}</p>
      </div>
    </li>
  );
}

/** Notícias por dia, com o anúncio depois da quinta. */
export function PorDia({ posts, agora }: { posts: Card[]; agora: number }) {
  const { porMes, grupos } = agruparPorDia(posts, agora);
  const quinta = posts.length > 5 ? posts[4].id : null;
  return (
    <div className="flex flex-col gap-7 sm:gap-9">
      {grupos.map((g) => (
        <section key={g.chave} aria-labelledby={`dia-${g.chave}`}>
          <h2 id={`dia-${g.chave}`} className="flex flex-wrap items-baseline gap-x-2.5 border-b-2 border-ink pb-2.5 font-display text-xl font-bold sm:text-2xl">
            {g.titulo} {g.detalhe && <span className="font-sans text-sm font-medium tracking-normal text-ink-soft">{g.detalhe}</span>}
          </h2>
          <ul className="divide-y divide-line">
            {g.itens.map((p) => [
              <Linha key={p.id} p={p} comData={porMes} />,
              p.id === quinta && (
                <li key="anuncio" className="empty:hidden">
                  <AdSlot slot="list" />
                </li>
              ),
            ])}
          </ul>
        </section>
      ))}
    </div>
  );
}

const POR_BLOCO = 6; // múltiplo de 2 e de 3: a grade fecha certinho antes do anúncio

/** Artigos em grade de capas. */
export function Vitrine({ posts }: { posts: Card[] }) {
  const grade = (itens: Card[]) => (
    <ul className="grid grid-cols-2 gap-x-3.5 gap-y-6 sm:gap-x-6 sm:gap-y-9 lg:grid-cols-3">
      {itens.map((p) => (
        <li key={p.id} className="group relative min-w-0">
          <span className="mb-2.5 block overflow-hidden rounded-2xl sm:mb-3.5 sm:rounded-[20px]">
            <Capa src={p.image} largura={640} className="aspect-[4/3] w-full transition-transform duration-500 group-hover:scale-[1.03] sm:aspect-[16/10]" />
          </span>
          <Rotulo p={p} />
          <h2 className="mt-0.5 font-sans text-[15px] leading-snug font-semibold sm:text-lg">
            <Link to={p.url} className="line-clamp-5 after:absolute after:inset-0 group-hover:underline sm:line-clamp-3">
              {p.title}
            </Link>
          </h2>
          {p.excerpt && <p className="mt-1.5 line-clamp-2 hidden text-sm text-ink-soft sm:block">{p.excerpt}</p>}
          <p className="mt-1.5 text-[0.8rem] text-ink-soft">{readingLabel(p.readingMinutes)}</p>
        </li>
      ))}
    </ul>
  );
  return (
    <div className="flex flex-col gap-6 sm:gap-9">
      {grade(posts.slice(0, POR_BLOCO))}
      <AdSlot slot="list" />
      {posts.length > POR_BLOCO && grade(posts.slice(POR_BLOCO))}
    </div>
  );
}

export function CorpoLista({ filtros, capa, selo, posts, agora, vitrine = false, paginas, lateral }: { filtros?: ReactNode; capa?: Card | null; selo: string; posts: Card[]; agora: number; /** Grade de capas no lugar da lista por dia. */ vitrine?: boolean; paginas: ReactNode; lateral: SideBlockData[] }) {
  const vazio = !capa && posts.length === 0;
  const lista = (
    <div className="flex min-w-0 flex-col gap-9">
      {vitrine ? posts.length > 0 && <Vitrine posts={posts} /> : <PorDia posts={posts} agora={agora} />}
      {paginas}
    </div>
  );
  return (
    <div className={`${PAGINA_SEM_TOPO} flex flex-col gap-7 sm:gap-9`}>
      {filtros}
      {capa && <CapaMateria post={capa} selo={selo} className="-mx-4 min-h-[min(100vw,430px)] sm:mx-0 sm:min-h-[460px] sm:rounded-[28px]" />}
      {vazio ? (
        <p className="rounded-3xl border border-line bg-surface px-4 py-16 text-center text-ink-soft">Ainda não há matérias publicadas aqui.</p>
      ) : vitrine || !lateral.length ? (
        lista
      ) : (
        <div className="grid grid-cols-1 gap-9 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-10">
          {lista}
          <Sidebar blocks={lateral} label="Mais do Anime Profile" anuncio />
        </div>
      )}
      <FaixaFim />
    </div>
  );
}
