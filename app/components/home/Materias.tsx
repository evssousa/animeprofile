// Matérias da home: destaque do dia, notícias (uma grande e a lista) com os mais lidos, e artigos. As peças comuns ficam em components/news/Pecas.
import { Link } from "react-router";
import { Selo } from "~/components/base";
import { Capa, CapaMateria, Detalhe, ListaNumerada, PILULA, SOMBRA } from "~/components/news/Pecas";
import { readingLabel } from "~/lib/format";
import { SITE } from "~/lib/site";
import type { PostCard as Card } from "~/server/content/posts.server";
import { Cabecalho } from "./Cabecalho";

/** Destaque: um cartão grande e dois menores (a regra de escolha fica no loader). A imagem do grande é o LCP da página. */
export function Destaque({ posts }: { posts: Card[] }) {
  const [grande, ...lado] = posts;
  const pago = grande.patrocinador; // o título de um anúncio nunca é o h1 da home
  return (
    <>
      {pago && <h1 className="sr-only">{SITE.homeTitle}</h1>}
      <section aria-label="Destaques" className="-mx-4 -mt-8 grid grid-cols-1 sm:mx-0 sm:mt-0 sm:gap-4 lg:grid-cols-[minmax(0,2.1fr)_minmax(0,1fr)]">
        <CapaMateria post={grande} titulo={pago ? "h2" : "h1"} selo="Destaque do dia" className="min-h-[min(118vw,480px)] sm:min-h-[460px] sm:rounded-[28px]" />
        {lado.length > 0 && (
          <div className="grid grid-cols-1 divide-y divide-line border-b border-line bg-surface px-4 sm:grid-cols-2 sm:gap-4 sm:divide-y-0 sm:border-0 sm:bg-transparent sm:px-0 lg:grid-cols-1">
            {lado.map((p) => (
              <article key={p.id} className="group relative flex items-center gap-3.5 py-3 sm:min-h-[220px] sm:items-end sm:overflow-hidden sm:rounded-[28px] sm:bg-night sm:py-0 sm:text-white">
                <Capa src={p.image} largura={640} className="aspect-[16/10] w-26 shrink-0 rounded-xl sm:absolute sm:inset-0 sm:aspect-auto sm:size-full sm:rounded-none" />
                <span className="absolute inset-0 hidden bg-[linear-gradient(transparent_5%,rgb(10_5_6/.8)_55%,rgb(10_5_6/.95))] sm:block" aria-hidden />
                <div className="min-w-0 sm:z-1 sm:p-5">
                  <h2 className="font-sans text-[15px] leading-snug font-semibold sm:font-display sm:text-lg sm:leading-tight sm:font-bold">
                    <Link to={p.url} className="line-clamp-3 after:absolute after:inset-0">
                      {p.title}
                    </Link>
                  </h2>
                  <Detalhe p={p} data={false} className="text-ink-soft sm:text-[#e6dcdc]" />
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  );
}

export function Noticias({ posts, lidos, lidosTitulo, tags }: { posts: Card[]; lidos: Card[]; lidosTitulo: string; tags: { slug: string; name: string }[] }) {
  const [grande, ...lista] = posts;
  return (
    <section aria-labelledby="noticias">
      <Cabecalho id="noticias" titulo="Notícias" to="/noticias?tipo=noticias" link="Ver todas" />
      <div className="grid grid-cols-1 gap-4.5 md:grid-cols-2 md:gap-7 xl:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)_300px]">
        <article className="group relative">
          <span className="block overflow-hidden rounded-[20px]">
            <Capa src={grande.image} largura={640} className="aspect-video w-full transition-transform duration-500 group-hover:scale-[1.03]" />
          </span>
          <h3 className="mt-3 font-display text-[1.4rem] leading-tight font-bold text-balance lg:text-[1.65rem]">
            <Link to={grande.url} className="after:absolute after:inset-0 group-hover:underline">
              {grande.title}
            </Link>
          </h3>
          <Detalhe p={grande} />
          {grande.excerpt && <p className="mt-2 line-clamp-3 hidden text-sm text-ink-soft md:block">{grande.excerpt}</p>}
        </article>
        <ul className="divide-y divide-line md:-mt-3">
          {lista.map((p) => (
            <li key={p.id} className="group relative flex items-center gap-3.5 py-3">
              <Capa src={p.image} largura={320} className="aspect-[16/10] w-26 shrink-0 rounded-xl md:w-24" />
              <div className="min-w-0">
                <h3 className="font-sans text-[15px] leading-snug font-semibold md:text-sm">
                  <Link to={p.url} className="line-clamp-3 after:absolute after:inset-0 group-hover:underline">
                    {p.title}
                  </Link>
                </h3>
                <Detalhe p={p} />
              </div>
            </li>
          ))}
        </ul>
        {lidos.length > 0 && (
          <aside aria-labelledby="mais-lidos" className="rounded-3xl border border-line bg-surface px-4.5 pt-4.5 pb-2 shadow-card md:col-span-2 xl:col-span-1 xl:self-start">
            <h2 id="mais-lidos" className="font-display text-xl font-bold">
              {lidosTitulo}
            </h2>
            <ListaNumerada posts={lidos} />
          </aside>
        )}
      </div>
      {tags.length > 0 && (
        <ul aria-label="Assuntos em alta" className="-mx-4 mt-4.5 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:mt-6 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden">
          {tags.map((t) => (
            <li key={t.slug} className="shrink-0">
              <Link to={`/tag/${t.slug}`} className={PILULA}>
                #{t.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function Artigos({ posts }: { posts: Card[] }) {
  const [grande, ...outros] = posts;
  return (
    <section aria-labelledby="artigos">
      <Cabecalho id="artigos" titulo="Artigos" to="/artigos" link="Ver todos" />
      <div className={`grid grid-cols-1 gap-4 lg:gap-6 ${outros.length ? "lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]" : ""}`}>
        <article className="group relative flex min-h-80 flex-col justify-end overflow-hidden rounded-3xl bg-night text-white sm:min-h-[420px]">
          <Capa src={grande.image} largura={960} className="absolute inset-0 size-full transition-transform duration-500 group-hover:scale-[1.03]" />
          <span className={SOMBRA} aria-hidden />
          <div className="z-1 p-4.5 sm:p-7">
            {grande.category && <Selo className="bg-gradient-brand">{grande.category.name}</Selo>}
            <h3 className="mt-2.5 font-display text-2xl leading-tight font-bold text-balance sm:text-[2rem]">
              <Link to={grande.url} className="line-clamp-4 after:absolute after:inset-0">
                {grande.title}
              </Link>
            </h3>
            <p className="mt-2 text-xs text-[#e6dcdc]">{readingLabel(grande.readingMinutes)}</p>
          </div>
        </article>
        {outros.length > 0 && (
          <ul className="-mx-4 flex snap-x scroll-pl-4 gap-3 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden">
            {outros.slice(0, 4).map((p) => (
              <li key={p.id} className="group relative w-59 shrink-0 snap-start sm:w-auto">
                <span className="block overflow-hidden rounded-2xl">
                  <Capa src={p.image} largura={640} className="aspect-[16/10] w-full transition-transform duration-500 group-hover:scale-[1.03]" />
                </span>
                {p.patrocinador ? <Detalhe p={p} /> : p.category && <p className="mt-2 text-xs font-bold text-link">{p.category.name}</p>}
                <h3 className={`font-sans text-[15px] leading-snug font-semibold ${p.patrocinador || p.category ? "mt-0.5" : "mt-2"}`}>
                  <Link to={p.url} className="line-clamp-3 after:absolute after:inset-0 group-hover:underline">
                    {p.title}
                  </Link>
                </h3>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
