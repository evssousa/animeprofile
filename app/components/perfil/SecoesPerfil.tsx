// Cartões do perfil, no estilo do site antigo: título com ícone colorido, "Ver tudo ›" e cantos de 16 px.
import { useState, type ReactNode } from "react";
import { Link } from "react-router";
import { Album, Cake, CalendarDays, Check, ChevronRight, Crown, Heart, MapPin, PenSquare, Sparkles, type LucideIcon } from "lucide-react";
import { RARITY_STYLE, type Rarity } from "~/lib/stickers";
import { moldura } from "~/components/stickers";
import type { BlogCardData } from "~/lib/blog";
import type { PerfilPublico } from "~/server/perfil/perfil.server";

const fmt = new Intl.NumberFormat("pt-BR");
const dataCurta = (s: string | null) => (s ? new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", year: "numeric", timeZone: "America/Sao_Paulo" }).format(new Date(s.includes("T") ? s : `${s.replace(" ", "T")}Z`)) : "");

export function Cartao({ id, titulo, icone: Icone, verTudo, extra, children }: { id?: string; titulo: string; icone?: LucideIcon; verTudo?: () => void; extra?: ReactNode; children: ReactNode }) {
  const tid = `${id ?? titulo.replace(/\s+/g, "-")}-t`;
  return (
    <section id={id} aria-labelledby={tid} className="scroll-mt-24 rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 id={tid} className="inline-flex items-center gap-2 text-[1.1rem] font-bold">
          {Icone && <Icone className="size-5 text-brand dark:text-glow" aria-hidden />} {titulo}
        </h3>
        {extra}
        {verTudo && (
          <button type="button" onClick={verTudo} className="inline-flex items-center gap-0.5 py-1.5 text-[0.8rem] font-semibold whitespace-nowrap text-brand transition-all hover:gap-1.5 dark:text-glow">
            Ver tudo <ChevronRight className="size-3.5" aria-hidden />
          </button>
        )}
      </div>
      {children}
    </section>
  );
}

export function Colecao({ figurinhas, dono = false, resumo = false, verTudo }: { figurinhas: PerfilPublico["figurinhas"]; dono?: boolean; resumo?: boolean; verTudo?: () => void }) {
  const albuns = resumo ? figurinhas.albuns.slice(0, 3) : figurinhas.albuns;
  return (
    <Cartao id={resumo ? undefined : "colecao"} titulo="Álbum" icone={Album} verTudo={resumo && figurinhas.total > 0 ? verTudo : undefined} extra={!resumo && figurinhas.total > 0 ? <span className="text-[0.85rem] text-ink-soft tabular-nums">{fmt.format(figurinhas.total)} figurinhas diferentes</span> : null}>
      {figurinhas.total === 0 ? (
        <>
          <p className="flex items-center gap-2 text-ink-soft"><Album className="size-7 text-ink-soft/60" aria-hidden /> Ainda sem figurinhas por aqui.</p>
          {dono && <Link to="/figurinhas" className="mt-3 inline-flex h-11 items-center rounded-full bg-gradient-brand px-5 text-[0.9rem] font-bold shadow-glow">Abrir meu primeiro pacote</Link>}
        </>
      ) : (
        <ul className={resumo ? "space-y-1" : "grid grid-cols-1 gap-3 sm:grid-cols-2"}>
          {albuns.map((a) => {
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
                      <span className={`block h-full rounded-full ${completo ? "bg-ok" : "bg-gradient-brand"}`} style={{ width: `${a.total ? Math.min(100, Math.round((a.tem / a.total) * 100)) : 0}%` }} />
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

export function BlogRecente({ posts, total, username, dono = false, resumo = false, verTudo }: { posts: BlogCardData[]; total: number; username: string; dono?: boolean; resumo?: boolean; verTudo?: () => void }) {
  const lista = resumo ? posts.slice(0, 3) : posts;
  return (
    <Cartao titulo="Blog" icone={PenSquare} verTudo={resumo && posts.length > 0 ? verTudo : undefined} extra={!resumo && total > posts.length ? <Link to={`/blog/u/${username}`} className="text-[0.85rem] font-semibold text-brand dark:text-glow">Todos os {total} posts</Link> : null}>
      {lista.length === 0 ? (
        <>
          <p className="text-ink-soft">Nenhum post publicado.</p>
          {dono && <Link to="/blog/editor" className="mt-3 inline-flex h-11 items-center rounded-full border border-line px-5 text-[0.9rem] font-bold hover:bg-sunken">Escreva seu primeiro post</Link>}
        </>
      ) : (
        <ul className="space-y-3">
          {lista.map((b) => (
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

const MEDALHA = ["bg-[#f2c14e] text-black", "bg-slate-300 text-black", "bg-[#CD7F32] text-black"];

/** Quantos "Outros favoritos" aparecem antes do "Ver todos" (como no site antigo). */
const FAVS_PREVIA = 21;

/**
 * Top 5 e, embaixo, os outros favoritos (como no site antigo). Visitante só vê se houver favoritos; o dono vê o convite
 * e os atalhos "Gerenciar" (aba Favoritos de Animes, se o sistema estiver aberto) e "Editar Top 5" (Editar perfil).
 */
export function AnimesFavoritos({ animes, nome, dono = false, gerenciar = false }: { animes: PerfilPublico["animes"]; nome: string; dono?: boolean; gerenciar?: boolean }) {
  const [todos, setTodos] = useState(false);
  if (animes.length === 0 && !dono) return null;
  const top = animes.filter((a) => a.posicao != null).slice(0, 5);
  const outros = animes.filter((a) => !top.includes(a));
  const visiveis = todos ? outros : outros.slice(0, FAVS_PREVIA);
  const link = "py-1.5 text-[0.8rem] font-semibold whitespace-nowrap text-brand hover:underline dark:text-glow";
  const titulo = top.length > 0 ? (dono ? "Meu Top 5" : `Top 5 de ${nome}`) : dono ? "Meus animes favoritos" : `Animes favoritos de ${nome}`;
  const extra = (
    <div className="flex items-center gap-3">
      {outros.length > FAVS_PREVIA && (
        <button type="button" onClick={() => setTodos((v) => !v)} className={link} aria-expanded={todos}>
          {todos ? "Ver menos" : `Ver todos (${outros.length})`}
        </button>
      )}
      {dono && gerenciar && animes.length > 0 && (
        <Link to="/animes/favoritos" className="text-[0.8rem] font-semibold whitespace-nowrap text-ink-soft hover:text-ink">
          Gerenciar
        </Link>
      )}
      {dono && animes.length > 0 && (
        <Link to="/configuracoes#top-animes" className={link}>
          Editar Top 5
        </Link>
      )}
    </div>
  );
  return (
    <Cartao titulo={titulo} icone={Crown} extra={extra}>
      {animes.length === 0 ? (
        <p className="text-[0.9rem] text-ink-soft">
          Favorite alguns animes para montar o seu Top 5.{" "}
          <Link to="/animes" className="font-semibold text-brand hover:underline dark:text-glow">
            Explorar animes
          </Link>
        </p>
      ) : (
        top.length > 0 && (
          <ol className="grid grid-cols-3 gap-3 sm:grid-cols-5">
            {top.map((a, i) => (
              <li key={a.id}>
                <Link to={a.link} className="group block" title={a.titulo}>
                  <span className="relative block aspect-[3/4] overflow-hidden rounded-xl border border-line bg-sunken group-hover:border-brand/50">
                    {a.capa && <img src={a.capa} alt="" loading="lazy" className="absolute inset-0 size-full object-cover transition-transform group-hover:scale-105 motion-reduce:transition-none" />}
                    <span className={`absolute top-1.5 left-1.5 grid size-7 place-items-center rounded-full text-[0.75rem] font-bold shadow ${MEDALHA[i] ?? "border border-line bg-surface text-ink"}`}>{i + 1}</span>
                  </span>
                  <span className="mt-1.5 line-clamp-2 block text-[0.78rem] leading-tight font-semibold group-hover:text-brand">{a.titulo}</span>
                </Link>
              </li>
            ))}
          </ol>
        )
      )}
      {visiveis.length > 0 && (
        <div className={top.length > 0 ? "mt-5 border-t border-line pt-4" : ""}>
          {top.length > 0 && (
            <p className="mb-2 inline-flex items-center gap-1.5 text-[0.72rem] font-bold tracking-[0.12em] text-ink-soft uppercase">
              <Heart className="size-3.5 text-brand dark:text-glow" aria-hidden /> Outros favoritos
            </p>
          )}
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-7">
            {visiveis.map((a) => (
              <li key={a.id}>
                <Link to={a.link} title={a.titulo} className="group relative block aspect-[3/4] overflow-hidden rounded-lg border border-line bg-sunken hover:border-brand/40">
                  {a.capa && <img src={a.capa} alt="" loading="lazy" className="absolute inset-0 size-full object-cover transition-transform group-hover:scale-105 motion-reduce:transition-none" />}
                  <span className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" aria-hidden />
                  <span className="absolute right-1.5 bottom-1 left-1.5 line-clamp-2 text-[0.7rem] leading-tight font-bold text-white">{a.titulo}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Cartao>
  );
}

/** Resumo do álbum (como no antigo): quantas figurinhas de quantas, a barra e as mais raras. */
export function AlbunsResumo({ figurinhas, vitrine, dono, verTudo }: { figurinhas: PerfilPublico["figurinhas"]; vitrine: PerfilPublico["vitrine"]; dono: boolean; verTudo: () => void }) {
  const pct = figurinhas.catalogo > 0 ? Math.min(100, Math.round((figurinhas.total / figurinhas.catalogo) * 100)) : 0;
  return (
    <Cartao titulo="Álbuns" icone={Album} verTudo={figurinhas.total > 0 ? verTudo : undefined}>
      {figurinhas.total === 0 ? (
        <>
          <p className="text-ink-soft">Ainda sem figurinhas por aqui.</p>
          {dono && <Link to="/figurinhas" className="mt-3 inline-flex h-11 items-center rounded-full bg-gradient-brand px-5 text-[0.9rem] font-bold shadow-glow">Abrir meu primeiro pacote</Link>}
        </>
      ) : (
        <>
          <div className="flex items-baseline justify-between text-[0.9rem]">
            <p><b className="tabular-nums">{fmt.format(figurinhas.total)}</b> de <span className="tabular-nums">{fmt.format(figurinhas.catalogo)}</span> figurinhas</p>
            <span className="font-bold text-brand tabular-nums dark:text-glow">{pct}%</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-sunken" role="progressbar" aria-label="Álbum completo" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
            <div className="h-full rounded-full bg-gradient-brand" style={{ width: `${pct}%` }} />
          </div>
          {vitrine.length > 0 && (
            <>
              <p className="mt-5 mb-2 text-[0.72rem] font-bold tracking-[0.12em] text-ink-soft uppercase">Mais raras</p>
              <ul className="grid grid-cols-3 gap-2">
                {vitrine.map((f) => {
                  // Mesma moldura e brilho (foil) das figurinhas do álbum: a vitrine "Figurinhas em destaque" saiu da visão geral.
                  const r = (f.raridade in RARITY_STYLE ? f.raridade : "comum") as Rarity;
                  const img = f.thumb ? <img src={f.thumb} alt={f.nome} loading="lazy" className="absolute inset-0 size-full object-cover" /> : <span className="absolute inset-0 grid place-items-center bg-night text-xl font-extrabold text-white/60" aria-label={f.nome}>{f.nome[0]}</span>;
                  const cls = `${moldura(r)} block aspect-[3/4] w-full transition hover:-translate-y-0.5 motion-reduce:transition-none [--sticker-frame-radius:10px]`;
                  return <li key={f.id}>{f.albumSlug ? <Link to={`/figurinhas/${f.albumSlug}`} title={f.nome} className={cls}>{img}</Link> : <span className={cls}>{img}</span>}</li>;
                })}
              </ul>
            </>
          )}
        </>
      )}
    </Cartao>
  );
}


/** "Sobre mim": texto longo do perfil (importado). Mostra a primeira imagem como faixa e o resto como texto simples. */
export function SobreMim({ html, local, desde, aniversario, genero }: { html: string | null; local: string | null; desde: string; aniversario?: string | null; genero?: string | null }) {
  if (!html && !local && !aniversario && !genero) return null;
  const mes = new Intl.DateTimeFormat("pt-BR", { month: "short", year: "numeric", timeZone: "America/Sao_Paulo" }).format(new Date(`${desde.replace(" ", "T")}Z`));
  const chip = "inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-[0.8rem] font-semibold";
  return (
    <Cartao titulo="Sobre mim" icone={Sparkles}>
      {/* HTML montado no servidor a partir do Markdown e limpo por sanitizeUserHtml. */}
      {html && <div className="prose-ap text-[0.95rem] [overflow-wrap:anywhere] [&>:first-child]:mt-0 [&_img]:max-h-[420px] [&_img]:rounded-xl" dangerouslySetInnerHTML={{ __html: html }} />}
      <div className={`flex flex-wrap gap-2 ${html ? "mt-4 border-t border-line pt-4" : ""}`}>
        <span className={chip}><CalendarDays className="size-3.5 text-ink-soft" aria-hidden /> Membro desde {mes}</span>
        {aniversario && <span className={chip}><Cake className="size-3.5 text-ink-soft" aria-hidden /> {aniversario}</span>}
        {local && <span className={chip}><MapPin className="size-3.5 text-ink-soft" aria-hidden /> {local}</span>}
        {genero && <span className={chip}>{genero}</span>}
      </div>
    </Cartao>
  );
}
