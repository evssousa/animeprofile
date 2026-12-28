// Peças do blog da comunidade. O que diferencia o Blog da News é a pessoa: o rosto de quem escreveu aparece em todo cartão.
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { PenLine } from "lucide-react";
import { AdSlot } from "~/components/ads/AdSlot";
import { CARTAO, Selo } from "~/components/base";
import { SOMBRA } from "~/components/news/Pecas";
import type { BlogAutorResumo, BlogCardData } from "~/lib/blog";
import { diaMes, readingLabel } from "~/lib/format";
import { mini } from "~/lib/images";

/** Muita imagem do blog é de outro site e pode sumir; se falhar antes de a página ficar interativa, o onError não dispara. */
function useFalhou() {
  const [falhou, setFalhou] = useState(false);
  const ref = useCallback((img: HTMLImageElement | null) => {
    if (img?.complete && img.naturalWidth === 0 && img.currentSrc) setFalhou(true);
  }, []);
  return { falhou, ref, onError: () => setFalhou(true) };
}

const inicial = (s: string) => s.match(/[\p{L}\p{N}]/u)?.[0].toUpperCase() ?? "?";

export function BlogAvatar({ src, name, size = "size-8" }: { src?: string | null; name: string; size?: string }) {
  const { falhou, ...img } = useFalhou();
  if (!src || falhou)
    return (
      <span className={`${size} grid shrink-0 place-items-center rounded-full bg-gradient-brand font-bold`} aria-hidden>
        {inicial(name)}
      </span>
    );
  return <img {...img} src={mini(src, 320)} alt="" loading="lazy" decoding="async" className={`${size} shrink-0 rounded-full object-cover`} />;
}

function Capa({ src, titulo, largura = 640, prioridade = false, className }: { src: string | null; titulo: string; largura?: 640 | 960; prioridade?: boolean; className: string }) {
  const { falhou, ...img } = useFalhou();
  if (!src || falhou)
    return (
      <span className={`${className} grid place-items-center bg-[linear-gradient(150deg,#5e1a1c,#1a0910)] font-display text-6xl font-bold text-white/35`} aria-hidden>
        {inicial(titulo)}
      </span>
    );
  return <img {...img} src={mini(src, largura)} alt="" loading={prioridade ? "eager" : "lazy"} fetchPriority={prioridade ? "high" : undefined} decoding="async" className={`${className} object-cover`} />;
}

export const curtidas = (p: Pick<BlogCardData, "likes" | "claps">) => {
  const n = p.likes + p.claps;
  return n === 0 ? null : n === 1 ? "1 curtida" : `${n.toLocaleString("pt-BR")} curtidas`;
};
export const quantosPosts = (n: number) => (n === 1 ? "1 post" : `${n.toLocaleString("pt-BR")} posts`);

/** Cartão de um post: capa, o rosto de quem escreveu na borda dela, título e resumo. */
export function BlogTile({ post: p, semAutor = false, titulo: Titulo = "h3" }: { post: BlogCardData; /** Na página do próprio autor. */ semAutor?: boolean; titulo?: "h2" | "h3" }) {
  return (
    <article className="group relative min-w-0">
      <span className="block overflow-hidden rounded-2xl sm:rounded-[20px]">
        <Capa src={p.coverUrl} titulo={p.title} className="aspect-[16/10] w-full transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none" />
      </span>
      {!semAutor && (
        <p className="relative z-10 -mt-5 flex w-fit max-w-full items-end gap-2.5 pl-3">
          <span className="rounded-full bg-paper p-1">
            <BlogAvatar src={p.author.avatarUrl} name={p.author.name} size="size-11" />
          </span>
          <Link to={p.author.url} className="min-w-0 truncate pb-1 text-sm font-semibold hover:underline">
            {p.author.name}
          </Link>
        </p>
      )}
      <Titulo className={`${semAutor ? "mt-3" : "mt-1.5"} font-sans text-[1.05rem] leading-snug font-semibold sm:text-lg`}>
        <Link to={p.url} className="line-clamp-3 after:absolute after:inset-0 group-hover:underline">
          {p.title}
        </Link>
      </Titulo>
      {p.excerpt && <p className="mt-1.5 line-clamp-2 text-sm text-ink-soft">{p.excerpt}</p>}
      <p className="mt-1.5 text-[0.8rem] text-ink-soft">{[diaMes(p.publishedAt), readingLabel(p.readingMinutes), curtidas(p)].filter(Boolean).join(", ")}</p>
    </article>
  );
}

const POR_BLOCO = 6; // múltiplo de 2 e de 3: a grade fecha certinho antes do anúncio

export function GradeBlog({ posts, semAutor }: { posts: BlogCardData[]; semAutor?: boolean }) {
  const grade = (itens: BlogCardData[]) => (
    <ul className="grid grid-cols-1 gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
      {itens.map((p) => (
        <li key={p.id} className="min-w-0">
          <BlogTile post={p} semAutor={semAutor} titulo="h2" />
        </li>
      ))}
    </ul>
  );
  return (
    <div className="flex flex-col gap-9">
      {grade(posts.slice(0, POR_BLOCO))}
      <AdSlot slot="list" />
      {posts.length > POR_BLOCO && grade(posts.slice(POR_BLOCO))}
    </div>
  );
}

/** O post grande do alto da lista: capa com o título e o autor por cima, escura nos dois temas. */
export function BlogDestaque({ post: p, selo, className = "" }: { post: BlogCardData; selo: string; className?: string }) {
  return (
    <article className={`group relative flex flex-col justify-end overflow-hidden bg-night text-white ${className}`}>
      <Capa src={p.coverUrl} titulo={p.title} largura={960} prioridade className="absolute inset-0 size-full transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none" />
      <div className={SOMBRA} aria-hidden />
      <div className="z-1 px-4 pt-24 pb-5 sm:p-8">
        <Selo className="bg-gradient-brand">{selo}</Selo>
        <h2 className="mt-2.5 max-w-[19em] font-display text-[1.65rem] leading-[1.1] font-bold text-balance min-[360px]:text-3xl sm:text-4xl">
          <Link to={p.url} className="line-clamp-5 after:absolute after:inset-0">
            {p.title}
          </Link>
        </h2>
        {p.excerpt && <p className="mt-2.5 line-clamp-2 max-w-[56ch] text-sm text-[#e6dcdc] sm:text-base">{p.excerpt}</p>}
        <div className="mt-4 flex items-center gap-3">
          <BlogAvatar src={p.author.avatarUrl} name={p.author.name} size="size-11" />
          <p className="min-w-0 text-xs leading-snug text-[#e6dcdc]">
            <span className="block truncate text-[15px] font-bold text-white">{p.author.name}</span>
            {[readingLabel(p.readingMinutes), curtidas(p)].filter(Boolean).join(", ")}
          </p>
        </div>
      </div>
    </article>
  );
}

/** Quem escreve: ao lado do destaque no computador; faixa que rola no celular. O último lugar é de quem está lendo. */
export function QuemEscreve({ autores, className = "" }: { autores: BlogAutorResumo[]; className?: string }) {
  const item = "group relative flex w-24 shrink-0 flex-col items-center gap-2 text-center lg:w-auto lg:flex-row lg:gap-3.5 lg:text-left";
  const vaga = (
    <>
      <span className="grid size-16 shrink-0 place-items-center rounded-full border-2 border-dashed border-ink-soft/50 text-ink-soft group-hover:border-brand group-hover:text-link lg:size-14">
        <PenLine className="size-5.5" aria-hidden />
      </span>
      <span className="min-w-0 text-sm leading-snug font-semibold lg:text-base">
        Você
        <span className="block text-xs font-normal text-ink-soft lg:text-sm">Escrever um post</span>
      </span>
    </>
  );
  return (
    <section aria-labelledby="quem-escreve" className={`${CARTAO} flex min-w-0 flex-col gap-4 rounded-3xl p-4 sm:p-6 ${className}`}>
      <h2 id="quem-escreve" className="font-display text-xl font-bold sm:text-2xl">
        Quem escreve por aqui
      </h2>
      <ul className="-mx-4 flex flex-1 gap-3 overflow-x-auto px-4 [scrollbar-width:none] sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-col lg:justify-between lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden">
        {autores.map((a) => (
          <li key={a.slug} className={item}>
            <BlogAvatar src={a.avatarUrl} name={a.name} size="size-16 lg:size-14" />
            <span className="w-full min-w-0 text-sm leading-snug font-semibold lg:text-base">
              <Link to={a.url} className="block truncate after:absolute after:inset-0 group-hover:underline">
                {a.name}
              </Link>
              <span className="block text-xs font-normal text-ink-soft lg:text-sm">{quantosPosts(a.total)}</span>
            </span>
          </li>
        ))}
        {/* O HTML é igual para todos; o CSS mostra um ou outro (data-logado). */}
        <li>
          <Link to="/blog/editor" className={`${item} hidden! logado:flex!`}>
            {vaga}
          </Link>
          <Link to="/cadastro" className={`${item} logado:hidden!`}>
            {vaga}
          </Link>
        </li>
      </ul>
    </section>
  );
}

export const BlogVazio = ({ children }: { children: ReactNode }) => <p className="rounded-3xl border border-line bg-surface px-4 py-16 text-center text-ink-soft">{children}</p>;

/** Texto do post. A imagem que não abre some, junto com a linha dela (quem escreve costuma colar endereço de outro site). */
export function TextoDoPost({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const some = (img: HTMLImageElement) => {
      const bloco = img.closest<HTMLElement>("figure, p");
      (bloco && !bloco.textContent?.trim() && bloco.querySelectorAll("img").length === 1 ? bloco : img).hidden = true;
    };
    const erro = (e: Event) => e.target instanceof HTMLImageElement && some(e.target);
    el.addEventListener("error", erro, true);
    el.querySelectorAll("img").forEach((i) => i.complete && i.naturalWidth === 0 && i.currentSrc && some(i));
    return () => el.removeEventListener("error", erro, true);
  }, []);
  return <div ref={ref}>{children}</div>;
}
