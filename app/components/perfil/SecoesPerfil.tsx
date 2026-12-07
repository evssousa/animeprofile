// Cartões do corpo do perfil: coleção, blog, animes favoritos (Top 5 + outros).
import type { ReactNode } from "react";
import { Link } from "react-router";
import { Album, Check } from "lucide-react";
import type { BlogCardData } from "~/lib/blog";
import type { PerfilPublico } from "~/server/perfil/perfil.server";

const fmt = new Intl.NumberFormat("pt-BR");
const dataCurta = (s: string | null) => (s ? new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", year: "numeric", timeZone: "America/Sao_Paulo" }).format(new Date(s.includes("T") ? s : `${s.replace(" ", "T")}Z`)) : "");

export function Cartao({ id, titulo, extra, children }: { id?: string; titulo: string; extra?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id ?? titulo}-t`} className="scroll-mt-24 rounded-[20px] border border-line bg-surface p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id={`${id ?? titulo}-t`} className="text-[1.05rem] font-bold">{titulo}</h2>
        {extra}
      </div>
      <div className="mt-3">{children}</div>
    </section>
  );
}

export function Colecao({ figurinhas, dono = false }: { figurinhas: PerfilPublico["figurinhas"]; dono?: boolean }) {
  return (
    <Cartao id="colecao" titulo="Coleção" extra={figurinhas.total > 0 ? <span className="text-[0.85rem] text-ink-soft tabular-nums">{fmt.format(figurinhas.total)} figurinhas diferentes</span> : null}>
      {figurinhas.total === 0 ? (
        <p className="flex items-center gap-2 text-ink-soft"><Album className="size-7 text-ink-soft/60" aria-hidden /> Ainda sem figurinhas por aqui.</p>
      ) : null}
      {figurinhas.total === 0 && dono ? (
        <Link to="/figurinhas" className="mt-3 inline-flex h-11 items-center rounded-full bg-brand px-5 text-[0.9rem] font-bold text-brand-ink">Abrir meu primeiro pacote</Link>
      ) : null}
      {figurinhas.total === 0 ? null : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {figurinhas.albuns.map((a) => {
            const completo = a.total > 0 && a.tem >= a.total;
            return (
              <li key={a.slug}>
                <Link to={`/figurinhas/${a.slug}`} className="flex items-center gap-3 rounded-[14px] p-2 hover:bg-sunken">
                  {a.capa ? <img src={a.capa} alt="" loading="lazy" className="aspect-[3/4] w-10 shrink-0 rounded-md object-cover" /> : <span className="aspect-[3/4] w-10 shrink-0 rounded-md bg-night" aria-hidden />}
                  <span className="min-w-0 flex-1">
                    <span className="flex justify-between gap-2 text-[0.9rem] font-semibold">
                      <span className="truncate">{a.nome}</span>
                      <span className="inline-flex shrink-0 items-center gap-1 tabular-nums text-ink-soft">
                        {completo && <Check className="size-3.5 text-ok" aria-label="Álbum completo" />}
                        {a.tem}/{a.total}
                      </span>
                    </span>
                    <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-sunken">
                      <span className={`block h-full rounded-full ${completo ? "bg-ok" : "bg-brand"}`} style={{ width: `${a.total ? Math.min(100, Math.round((a.tem / a.total) * 100)) : 0}%` }} />
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Cartao>
  );
}

export function BlogRecente({ posts, total, username, dono = false }: { posts: BlogCardData[]; total: number; username: string; dono?: boolean }) {
  return (
    <Cartao titulo="Blog" extra={total > 3 ? <Link to={`/blog/u/${username}`} className="text-[0.85rem] font-semibold text-link hover:underline">Ver todos</Link> : null}>
      {posts.length === 0 ? (
        <>
          <p className="text-ink-soft">Nenhum post publicado.</p>
          {dono && <Link to="/blog/editor" className="mt-3 inline-flex h-11 items-center rounded-full border border-line px-5 text-[0.9rem] font-bold hover:bg-sunken">Escreva seu primeiro post</Link>}
        </>
      ) : (
        <ul className="space-y-3">
          {posts.map((b) => (
            <li key={b.id} className="flex gap-3">
              {b.coverUrl ? <img src={b.coverUrl} alt="" loading="lazy" className="aspect-video w-24 shrink-0 rounded-lg object-cover" /> : <span className="aspect-video w-24 shrink-0 rounded-lg bg-sunken" aria-hidden />}
              <div className="min-w-0">
                <Link to={b.url} className="line-clamp-2 font-semibold hover:underline">{b.title}</Link>
                <p className="text-[0.78rem] text-ink-soft">{dataCurta(b.publishedAt)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Cartao>
  );
}

export function AnimesFavoritos({ animes }: { animes: PerfilPublico["animes"] }) {
  if (animes.length === 0) return null;
  const top = animes.filter((a) => a.posicao != null).slice(0, 5);
  const outros = animes.filter((a) => !top.includes(a));
  const poster = (a: PerfilPublico["animes"][number], numero?: number) => (
    <li key={a.id} className="w-24 shrink-0 lg:w-auto">
      <Link to={a.link} className="block">
        <span className="relative block">
          {a.capa ? <img src={a.capa} alt="" loading="lazy" className="aspect-[3/4] w-full rounded-[10px] object-cover" /> : <span className="block aspect-[3/4] rounded-[10px] bg-sunken" aria-hidden />}
          {numero && <span className="absolute top-1 left-1 grid size-6 place-items-center rounded-full bg-brand text-[0.75rem] font-extrabold text-brand-ink">{numero}</span>}
        </span>
        <span className="mt-1 line-clamp-2 block text-[0.78rem] font-semibold">{a.titulo}</span>
      </Link>
    </li>
  );
  const lista = "flex gap-3 overflow-x-auto pb-1 [scrollbar-width:none] lg:grid lg:grid-cols-4 lg:overflow-visible";
  return (
    <Cartao titulo={top.length > 0 ? "Top animes" : "Animes favoritos"}>
      {top.length > 0 && <ul className={lista}>{top.map((a, i) => poster(a, i + 1))}</ul>}
      {outros.length > 0 && (
        <>
          {top.length > 0 && <p className="mt-4 mb-2 text-[0.72rem] font-bold tracking-[0.12em] text-ink-soft uppercase">Outros favoritos</p>}
          <ul className={lista}>{outros.map((a) => poster(a))}</ul>
        </>
      )}
    </Cartao>
  );
}
