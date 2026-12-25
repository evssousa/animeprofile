// Peças de matéria usadas na home e na News: miniatura, detalhe (categoria e data), capa grande com o título por cima e lista numerada.
// Nas capas o degradê é sempre escuro e o texto sempre branco, nos dois temas (o texto não é `relative`, para o clique valer no cartão todo).
// Matéria paga leva o selo Publicidade em qualquer lugar em que caia.
import { Link } from "react-router";
import { CapaGrande } from "~/components/CapaGrande";
import { Selo } from "~/components/base";
import { SeloPublicidade } from "~/components/posts";
import { diaMes, readingLabel } from "~/lib/format";
import { isCardImage, mini } from "~/lib/images";
import type { PostCard as Card } from "~/server/content/posts.server";

export const SOMBRA = "absolute inset-0 bg-[linear-gradient(transparent_20%,rgb(10_5_6/.74)_62%,rgb(10_5_6/.95))]";
export const PILULA = "inline-flex min-h-10 items-center rounded-full bg-sunken px-4 text-sm font-semibold whitespace-nowrap transition-colors hover:text-link";

export const Capa = ({ src, largura, className }: { src: string | null; largura: 320 | 640 | 960; className: string }) =>
  src ? <img src={mini(src, largura)} alt="" loading="lazy" decoding="async" className={`object-cover ${className}`} /> : <span className={`block bg-[linear-gradient(135deg,#2b2b2b,#0d0d0d)] ${className}`} aria-hidden />;

/** Categoria e data, ou o selo e o nome de quem pagou. */
export function Detalhe({ p, data = true, className = "text-ink-soft" }: { p: Card; data?: boolean; className?: string }) {
  if (p.patrocinador)
    return (
      <p className={`mt-1 text-xs ${className}`}>
        <SeloPublicidade /> {p.patrocinador}
      </p>
    );
  return <p className={`mt-1 text-xs ${className}`}>{[p.category?.name, data && diaMes(p.publishedAt)].filter(Boolean).join(", ")}</p>;
}

/** Capa grande: é a maior imagem da página (LCP). `className` traz a altura e os cantos. */
export function CapaMateria({ post: p, titulo: Titulo = "h2", selo, className }: { post: Card; titulo?: "h1" | "h2"; selo: string; className: string }) {
  const nitida = isCardImage(p);
  return (
    <article className={`group relative flex flex-col justify-end overflow-hidden bg-night text-white ${className}`}>
      {p.image && <CapaGrande src={p.image} borrada={!nitida} className={`absolute inset-0 size-full object-cover object-[50%_20%] transition-transform duration-500 group-hover:scale-[1.03] ${nitida ? "" : "scale-110 blur-2xl"}`} />}
      <div className={SOMBRA} aria-hidden />
      <div className="z-1 px-4 pt-20 pb-5 sm:p-8">
        {p.patrocinador ? <SeloPublicidade tamanho="md" /> : <Selo className="bg-gradient-brand">{selo}</Selo>}
        <Titulo className="mt-2.5 max-w-[17em] font-display text-[1.65rem] leading-[1.1] font-bold text-balance min-[360px]:text-3xl sm:text-4xl xl:text-[2.75rem]">
          <Link to={p.url} className="line-clamp-5 after:absolute after:inset-0">
            {p.title}
          </Link>
        </Titulo>
        {p.excerpt && <p className="mt-2.5 line-clamp-3 max-w-[56ch] text-sm text-[#e6dcdc] sm:line-clamp-2 sm:text-base">{p.excerpt}</p>}
        <p className="mt-2 text-xs text-[#e6dcdc]">{p.patrocinador ? `Conteúdo pago por ${p.patrocinador}` : readingLabel(p.readingMinutes)}</p>
      </div>
    </article>
  );
}

/** Mais lidas: número grande e título, sem miniatura. */
export function ListaNumerada({ posts }: { posts: Card[] }) {
  return (
    <ol className="divide-y divide-line">
      {posts.map((p, i) => (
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
  );
}
