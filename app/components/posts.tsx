// Peças das listas de matérias: cabeçalho de seção, cartões e paginação.
import { Link } from "react-router";
import { Selo } from "~/components/base";
import { formatDate, readingLabel } from "~/lib/format";
import { mini } from "~/lib/images";
import type { PostCard as Card } from "~/server/content/posts.server";

/** Rótulo vermelho + título + link "ver mais", como nas seções da página inicial. */
export function SectionHead({ label, title, more, id }: { label?: string; title: string; more?: { to: string; text: string }; id?: string }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
      <div>
        {label && <p className="text-[11px] font-bold tracking-[0.22em] text-brand uppercase dark:text-glow">{label}</p>}
        <h2 id={id} className="mt-1 font-display text-2xl leading-tight font-bold md:text-3xl">
          {title}
        </h2>
      </div>
      {more && (
        <Link to={more.to} className="inline-flex min-h-11 items-center text-sm font-semibold whitespace-nowrap text-link hover:underline">
          {more.text}
        </Link>
      )}
    </div>
  );
}

function Img({ src, className, largura }: { src: string | null; className: string; largura: 320 | 640 | 960 }) {
  return src ? (
    <img src={mini(src, largura)} alt="" loading="lazy" decoding="async" className={`${className} object-cover`} />
  ) : (
    <div className={`${className} bg-[linear-gradient(135deg,#2b2b2b,#0d0d0d)]`} aria-hidden />
  );
}

/** Rótulo de matéria paga, no lugar da categoria: invertido, para não parecer conteúdo da redação. */
export const SeloPublicidade = ({ tamanho = "sm" }: { tamanho?: "sm" | "md" }) => (
  <span className={`inline-flex items-center rounded-full bg-ink font-bold tracking-[0.18em] text-paper uppercase ${tamanho === "md" ? "px-3 py-1 text-[11px] leading-4" : "px-2.5 text-[11px] leading-4 align-top"}`}>Publicidade</span>
);

/** Cartão padrão: imagem em cima, categoria, título e data. */
export function PostCard({ post, priority = false, hover = true }: { post: Card; priority?: boolean; /** `false`: sem a borda vermelha e o brilho ao passar o mouse. */ hover?: boolean }) {
  return (
    <article className={`group relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface ${hover ? "transition hover:border-brand/40 hover:shadow-glow" : ""}`}>
      <div className="overflow-hidden">
        {post.image ? (
          <img
            src={mini(post.image, 640)}
            alt=""
            loading={priority ? "eager" : "lazy"}
            decoding="async"
            className="aspect-video w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <Img src={null} largura={640} className="aspect-video w-full" />
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <span className="block h-4 truncate text-[11px] leading-4 font-bold tracking-[0.18em] text-brand uppercase dark:text-glow">{post.patrocinador ? (
            <>
              <SeloPublicidade />
              <span className="tracking-normal text-ink-soft normal-case"> · {post.patrocinador}</span>
            </>
          ) : (
            post.category?.name
          )}</span>
        <h3 className="line-clamp-2 min-h-[2.75rem] font-display text-base leading-snug font-bold">
          <Link to={post.url} className="after:absolute after:inset-0">
            {post.title}
          </Link>
        </h3>
        <p className="mt-auto pt-1 text-xs text-ink-soft">{formatDate(post.publishedAt)}</p>
      </div>
    </article>
  );
}

/** Cartão grande com o texto sobre a imagem (destaques). */
export function PostOverlay({ post, className = "", titleClass = "text-[1.6rem]", publi = false }: { post: Card; className?: string; titleClass?: string; /** Destaque pago: selo Publicidade e o nome de quem pagou. */ publi?: boolean }) {
  return (
    <article className={`group relative flex items-end overflow-hidden rounded-3xl border border-line bg-sunken shadow-card ${className}`}>
      <Img src={post.image} largura={960} className="absolute inset-0 size-full transition-transform duration-500 group-hover:scale-[1.03]" />
      <div className="absolute inset-0 bg-gradient-to-t from-paper via-paper/70 to-transparent" aria-hidden />
      <div className="relative flex flex-col gap-2 p-6">
        {publi ? (
          <span className="w-fit">
            <SeloPublicidade />
          </span>
        ) : (
          post.category && <Selo className="w-fit bg-gradient-brand">{post.category.name}</Selo>
        )}
        <h3 className={`${titleClass} font-display leading-tight font-bold`}>
          <Link to={post.url} className="after:absolute after:inset-0">
            {post.title}
          </Link>
        </h3>
        <span className="text-xs text-ink-soft">{publi ? `Conteúdo pago por ${post.patrocinador}` : readingLabel(post.readingMinutes)}</span>
      </div>
    </article>
  );
}

/** Linha compacta: miniatura à esquerda (listas laterais, busca). */
export function PostRow({ post, index, meta }: { post: Card; index?: number; meta?: string }) {
  return (
    <article className="group relative flex min-h-[4.5rem] items-center gap-3.5">
      {index !== undefined && <span className="w-7 shrink-0 font-display text-[1.6rem] leading-none font-bold text-brand/70 dark:text-glow/60">{index}</span>}
      <Img src={post.image} largura={320} className="aspect-[4/3] w-24 shrink-0 rounded-lg" />
      <div className="min-w-0">
        {post.patrocinador ? <SeloPublicidade /> : post.category && <span className="text-[11px] font-bold tracking-[0.18em] text-brand uppercase dark:text-glow">{post.category.name}</span>}
        <h3 className="mt-0.5 line-clamp-2 text-[0.92rem] leading-snug font-semibold">
          <Link to={post.url} className="after:absolute after:inset-0 group-hover:underline">
            {post.title}
          </Link>
        </h3>
        {meta && <p className="mt-1 text-[0.78rem] text-ink-soft">{meta}</p>}
      </div>
    </article>
  );
}

/** Cartão horizontal da Central de Notícias: miniatura à esquerda, texto à direita, um abaixo do outro. */
export function PostHorizontal({ post }: { post: Card }) {
  return (
    <article className="group relative flex overflow-hidden rounded-2xl border border-line bg-surface">
      <div className="relative w-28 shrink-0 overflow-hidden sm:w-40 md:w-52">
        <Img src={post.image} largura={640} className="absolute inset-0 size-full transition-transform duration-500 group-hover:scale-105" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-center p-3 sm:px-5 sm:py-3.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-bold tracking-wider text-ink-soft uppercase">
          {post.patrocinador ? <SeloPublicidade /> : post.category && <span className="text-brand dark:text-glow">{post.category.name}</span>}
          <span>{formatDate(post.publishedAt)}</span>
        </div>
        <h3 className="mt-1.5 line-clamp-3 font-display text-[15px] leading-tight font-bold sm:mt-1.5 sm:line-clamp-2 sm:text-base md:text-lg">
          <Link to={post.url} className="after:absolute after:inset-0">
            {post.title}
          </Link>
        </h3>
        {post.excerpt && <p className="mt-1 line-clamp-1 hidden text-sm text-ink-soft sm:block">{post.excerpt}</p>}
        <p className="mt-1.5 text-[11px] font-bold tracking-wider text-ink-soft uppercase">{readingLabel(post.readingMinutes)}</p>
      </div>
    </article>
  );
}

export function PostGrid({ posts, cols = 4 }: { posts: Card[]; cols?: 3 | 4 }) {
  return (
    <div className={`grid grid-cols-1 gap-x-5 gap-y-6 sm:gap-y-8 sm:grid-cols-2 ${cols === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
      {posts.map((p, i) => (
        <PostCard key={p.id} post={p} priority={i < 4} />
      ))}
    </div>
  );
}

/** Paginação com ?pagina=N (a 1 não leva parâmetro, para não duplicar endereço no Google). */
export function Pagination({ page, pages, basePath, query = {} }: { page: number; pages: number; basePath: string; query?: Record<string, string> }) {
  if (pages <= 1) return null;
  const href = (n: number) => {
    const qs = new URLSearchParams(query);
    if (n > 1) qs.set("pagina", String(n));
    const s = qs.toString();
    return s ? `${basePath}?${s}` : basePath;
  };
  const nums = [...new Set([1, page - 2, page - 1, page, page + 1, page + 2, pages])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  const btn = "grid h-11 min-w-11 place-items-center rounded-full border border-line bg-surface px-3 text-sm font-semibold hover:bg-sunken";
  return (
    <nav aria-label="Páginas" className="flex flex-wrap items-center justify-center gap-2">
      {page > 1 && (
        <Link to={href(page - 1)} className={btn} rel="prev">
          Anterior
        </Link>
      )}
      {nums.map((n, i) => (
        <span key={n} className="contents">
          {i > 0 && n - nums[i - 1] > 1 && <span className="px-1 text-ink-soft">…</span>}
          {n === page ? (
            <span aria-current="page" className={`${btn} border-transparent bg-gradient-brand shadow-glow hover:bg-gradient-brand`}>
              {n}
            </span>
          ) : (
            <Link to={href(n)} className={btn}>
              {n}
            </Link>
          )}
        </span>
      ))}
      {page < pages && (
        <Link to={href(page + 1)} className={btn} rel="next">
          Próxima
        </Link>
      )}
    </nav>
  );
}

/** Filtros em pílulas (categorias, Tudo/Notícias/Artigos). */
export function Chips({ items, active }: { items: { label: string; to: string }[]; active?: string }) {
  return (
    <nav aria-label="Filtrar" className="-mx-4 flex flex-nowrap gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden">
      {items.map((c) => (
        <Link
          key={c.to}
          to={c.to}
          aria-current={c.to === active ? "page" : undefined}
          className={`inline-flex h-11 shrink-0 items-center rounded-full border px-4 text-[0.85rem] font-semibold sm:h-auto sm:py-2 ${c.to === active ? "border-transparent bg-gradient-brand shadow-glow" : "border-line bg-surface text-ink-soft hover:border-brand/40 hover:text-ink"}`}
        >
          {c.label}
        </Link>
      ))}
    </nav>
  );
}
