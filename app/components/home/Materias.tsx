// Matérias da home: destaque do dia, notícias (uma grande e a lista) com os mais lidos, e artigos. Nas capas com texto por cima o degradê é
// sempre escuro e o texto sempre branco, nos dois temas (o texto não é `relative`, para o clique valer no cartão todo). Matéria paga leva o selo Publicidade em qualquer lugar em que caia.
import { Link } from "react-router";
import { CapaGrande } from "~/components/CapaGrande";
import { Selo } from "~/components/base";
import { SeloPublicidade } from "~/components/posts";
import { diaMes, readingLabel } from "~/lib/format";
import { isCardImage, mini } from "~/lib/images";
import { SITE } from "~/lib/site";
import type { PostCard as Card } from "~/server/content/posts.server";
import { Cabecalho } from "./Cabecalho";

const SOMBRA = "absolute inset-0 bg-[linear-gradient(transparent_20%,rgb(10_5_6/.74)_62%,rgb(10_5_6/.95))]";
const SEM_CAPA = "bg-[linear-gradient(135deg,#2b2b2b,#0d0d0d)]";

const Capa = ({ src, largura, className }: { src: string | null; largura: 320 | 640 | 960; className: string }) =>
  src ? <img src={mini(src, largura)} alt="" loading="lazy" decoding="async" className={`object-cover ${className}`} /> : <span className={`block ${SEM_CAPA} ${className}`} aria-hidden />;

/** Categoria e data, ou o selo e o nome de quem pagou. */
function Detalhe({ p, data = true, className = "text-ink-soft" }: { p: Card; data?: boolean; className?: string }) {
  if (p.patrocinador)
    return (
      <p className={`mt-1 text-xs ${className}`}>
        <SeloPublicidade /> {p.patrocinador}
      </p>
    );
  return <p className={`mt-1 text-xs ${className}`}>{[p.category?.name, data && diaMes(p.publishedAt)].filter(Boolean).join(", ")}</p>;
}

/** Destaque: um cartão grande e dois menores (a regra de escolha fica no loader). A imagem do grande é o LCP da página. */
export function Destaque({ posts }: { posts: Card[] }) {
  const [grande, ...lado] = posts;
  const pago = grande.patrocinador;
  // O título de um anúncio nunca é o h1 da home.
  const Titulo = pago ? "h2" : "h1";
  const nitida = isCardImage(grande);
  return (
    <>
      {pago && <h1 className="sr-only">{SITE.homeTitle}</h1>}
      <section aria-label="Destaques" className="-mx-4 -mt-8 grid grid-cols-1 sm:mx-0 sm:mt-0 sm:gap-4 lg:grid-cols-[minmax(0,2.1fr)_minmax(0,1fr)]">
        <article className="group relative flex min-h-[min(118vw,480px)] flex-col justify-end overflow-hidden bg-night text-white sm:min-h-[460px] sm:rounded-[28px]">
          <CapaGrande src={grande.image!} borrada={!nitida} className={`absolute inset-0 size-full object-cover object-[50%_20%] transition-transform duration-500 group-hover:scale-[1.03] ${nitida ? "" : "scale-110 blur-2xl"}`} />
          <div className={SOMBRA} aria-hidden />
          <div className="z-1 px-4 pt-20 pb-5 sm:p-8">
            {pago ? <SeloPublicidade tamanho="md" /> : <Selo className="bg-gradient-brand">Destaque do dia</Selo>}
            <Titulo className="mt-2.5 max-w-[17em] font-display text-[1.65rem] leading-[1.1] font-bold text-balance min-[360px]:text-3xl sm:text-4xl xl:text-[2.75rem]">
              <Link to={grande.url} className="line-clamp-5 after:absolute after:inset-0">
                {grande.title}
              </Link>
            </Titulo>
            {grande.excerpt && <p className="mt-2.5 line-clamp-3 max-w-[56ch] text-sm text-[#e6dcdc] sm:line-clamp-2 sm:text-base">{grande.excerpt}</p>}
            <p className="mt-2 text-xs text-[#e6dcdc]">{pago ? `Conteúdo pago por ${pago}` : readingLabel(grande.readingMinutes)}</p>
          </div>
        </article>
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

const PILULA = "inline-flex min-h-10 items-center rounded-full bg-sunken px-4 text-sm font-semibold whitespace-nowrap transition-colors hover:text-link";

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
            <ol className="mt-1 divide-y divide-line">
              {lidos.map((p, i) => (
                <li key={p.id} className="relative flex items-center gap-3.5 py-3">
                  <span className="w-5 shrink-0 text-center font-display text-[1.7rem] leading-none font-extrabold text-link" aria-hidden>
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    <Link to={p.url} className="line-clamp-2 text-sm leading-snug font-semibold after:absolute after:inset-0 hover:underline">
                      {p.title}
                    </Link>
                    {p.patrocinador && <Detalhe p={p} />}
                  </div>
                </li>
              ))}
            </ol>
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
