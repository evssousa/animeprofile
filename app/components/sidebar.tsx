// Barras laterais (docs/plano-sidebars.md): cartões brancos com borda fina, título curto, listas de matérias.
// Tudo renderizado no servidor, com dados prontos do loader. Bloco sem itens nem chega aqui (loadSidebar tira).
import { AdSlot } from "~/components/ads/AdSlot";
import { mini } from "~/lib/images";
import { Link } from "react-router";
import { useEffect, useRef, useState } from "react";
import type { BlogCardData } from "~/lib/blog";
import type { SideBlockData, SideLink } from "~/lib/sidebar";
import { ListaNumerada, PILULA } from "./news/Pecas";
import { PostOverlay } from "./posts";

function SideCard({ title, more, children }: { title: string; more?: SideLink; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl border border-line bg-surface p-4.5 shadow-card">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-display text-xl font-bold">{title}</h2>
        {more && (
          <Link to={more.to} className="shrink-0 py-1.5 text-[0.85rem] font-bold text-link hover:underline">
            {more.text}
          </Link>
        )}
      </div>
      <div className="mt-3">{children}</div>
    </section>
  );
}

export function Avatar({ src, name, size = "size-9" }: { src: string | null; name: string; size?: string }) {
  return src ? (
    <img src={src} alt="" loading="lazy" className={`${size} shrink-0 rounded-full object-cover`} />
  ) : (
    <span className={`${size} grid shrink-0 place-items-center rounded-full bg-brand text-[0.85rem] font-bold text-brand-ink`}>{name[0]?.toUpperCase()}</span>
  );
}

function BlogItem({ post, index, meta }: { post: BlogCardData; index?: number; meta?: string }) {
  return (
    <li className="group relative flex min-h-[4.5rem] items-center gap-3">
      {index !== undefined && <span className="w-6 shrink-0 text-[1.4rem] leading-none font-display font-bold text-brand/70 dark:text-glow/60">{index}</span>}
      {post.coverUrl ? (
        <img src={mini(post.coverUrl, 320)} alt="" loading="lazy" className="aspect-[4/3] w-20 shrink-0 rounded-lg object-cover" />
      ) : (
        <span className="aspect-[4/3] w-20 shrink-0 rounded-lg bg-[linear-gradient(135deg,#2b2b2b,#0d0d0d)]" aria-hidden />
      )}
      <div className="min-w-0">
        <Link to={post.url} className="line-clamp-2 text-[0.88rem] leading-snug font-semibold after:absolute after:inset-0 group-hover:underline">
          {post.title}
        </Link>
        <p className="mt-1 text-[0.78rem] text-ink-soft">{meta ?? `@${post.author.slug}`}</p>
      </div>
    </li>
  );
}

/** Índice da matéria: a seção que está sendo lida fica marcada. */
function Indice({ itens }: { itens: { id: string; text: string }[] }) {
  const [atual, setAtual] = useState(itens[0]?.id);
  useEffect(() => {
    const io = new IntersectionObserver((e) => e.forEach((x) => x.isIntersecting && setAtual(x.target.id)), { rootMargin: "-80px 0px -65% 0px" });
    itens.forEach((t) => {
      const el = document.getElementById(t.id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, [itens]);
  return (
    <nav aria-labelledby="indice">
      <h2 id="indice" className="font-display text-xl font-bold">
        Nesta matéria
      </h2>
      <ol className="mt-3">
        {itens.map((t) => (
          <li key={t.id}>
            <a href={`#${t.id}`} aria-current={t.id === atual ? "true" : undefined} className={`block border-l-3 py-2 pl-3.5 text-[15px] leading-snug hover:text-ink ${t.id === atual ? "border-brand font-semibold text-ink" : "border-line text-ink-soft"}`}>
              {t.text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

function Block({ b }: { b: SideBlockData }) {
  switch (b.kind) {
    case "publi":
      return <PostOverlay post={b.post} publi className="min-h-[260px]" titleClass="text-[1.15rem]" />;
    case "posts":
      return (
        <SideCard title={b.title}>
          <div className="-mt-2 -mb-2.5">
            <ListaNumerada posts={b.items} />
          </div>
        </SideCard>
      );
    case "toc":
      return (
        <Indice itens={b.items} />
      );
    case "tags":
      return (
        <SideCard title={b.title}>
          <div className="flex flex-wrap gap-2">
            {b.items.map((t) => (
              <Link key={t.slug} to={`${b.hrefBase}${t.slug}`} className={PILULA}>
                #{t.name}
              </Link>
            ))}
          </div>
        </SideCard>
      );
    case "blog":
      return (
        <SideCard title={b.title} more={b.more}>
          <ul className="flex flex-col gap-4">
            {b.items.map((p, i) => (
              <BlogItem key={p.id} post={p} meta={b.meta?.[i]} />
            ))}
          </ul>
        </SideCard>
      );
    case "authors":
      return (
        <SideCard title={b.title}>
          <ul className="flex flex-col gap-3">
            {b.items.map((a) => (
              <li key={a.slug}>
                <Link to={`/blog/u/${a.slug}`} className="flex items-center gap-3 hover:underline">
                  <Avatar src={a.avatarUrl} name={a.name} />
                  <span className="min-w-0 flex-1 truncate text-[0.92rem] font-semibold">{a.name}</span>
                  <span className="text-[0.8rem] text-ink-soft">
                    {a.total} {a.total === 1 ? "post" : "posts"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </SideCard>
      );
  }
}

/** A lateral inteira: os blocos na ordem; os "fixos" ficam juntos no fim e acompanham a leitura no computador. */
export function Sidebar({ blocks, label, anuncio = false }: { blocks: SideBlockData[]; label: string; /** Espaço de anúncio no fim da barra (só nas páginas de conteúdo). */ anuncio?: boolean }) {
  const free = blocks.filter((b) => !b.sticky);
  const fixed = blocks.filter((b) => b.sticky);
  const wrap = (b: SideBlockData) => (
    <div key={b.key} className={b.mobile === "hide" ? "hidden lg:block" : undefined}>
      <Block b={b} />
    </div>
  );
  if (!blocks.length) return null;
  return (
    <aside aria-label={label} className="flex flex-col gap-6">
      {free.map(wrap)}
      {/* Fixos: acompanham a leitura. Se forem mais altos que a tela, rolam junto com a página até o fim e só então param (sem barra de rolagem própria). */}
      {/* O anúncio anda junto com o grupo fixo (antes ficava parado embaixo e os blocos passavam por cima dele). */}
      {fixed.length > 0 ? (
        <StickyGroup>
          {fixed.map(wrap)}
          {anuncio && <AdSlot slot="sidebar" className="hidden lg:block" />}
        </StickyGroup>
      ) : (
        anuncio && <AdSlot slot="sidebar" className="hidden lg:block" />
      )}
    </aside>
  );
}

const STICKY_TOP = 92; // altura do cabeçalho fixo + folga
const STICKY_BOTTOM = 16;

/** Grupo "sticky" que cabe ou não na tela: se for mais alto que a janela, o topo fica negativo e ele gruda pelo pé. */
function StickyGroup({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [top, setTop] = useState(STICKY_TOP);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const calc = () => setTop(Math.min(STICKY_TOP, window.innerHeight - el.offsetHeight - STICKY_BOTTOM));
    calc();
    const ro = new ResizeObserver(calc);
    ro.observe(el);
    window.addEventListener("resize", calc);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", calc);
    };
  }, []);
  return (
    <div ref={ref} style={{ "--sticky-top": `${top}px` } as React.CSSProperties} className="flex flex-col gap-6 lg:sticky lg:top-[var(--sticky-top)]">
      {children}
    </div>
  );
}
