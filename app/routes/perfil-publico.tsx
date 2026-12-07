// Perfil público (/u/:username). Não lê a sessão (cacheável); "Editar perfil" só aparece no navegador do dono.
import { data, Link } from "react-router";
import { Crown, Pencil } from "lucide-react";
import type { Route } from "./+types/perfil-publico";
import { useViewer } from "~/components/layout/UserMenu";
import { listBlogPosts } from "~/server/blog/blog.server";
import { hasDatabase } from "~/server/db.server";
import { perfilPublico } from "~/server/perfil/perfil.server";

export async function loader({ params }: Route.LoaderArgs) {
  const username = params.username.toLowerCase();
  const perfil = hasDatabase() ? await perfilPublico(username) : null;
  if (!perfil) throw data("Perfil não encontrado", { status: 404 });
  const blog = await listBlogPosts({ authorSlug: perfil.username }, 1, 3).catch(() => ({ items: [], total: 0 }));
  return { perfil, posts: blog.items, totalPosts: blog.total };
}

export function meta({ loaderData: d }: Route.MetaArgs) {
  if (!d) return [{ title: "Perfil não encontrado | Anime Profile" }, { name: "robots", content: "noindex" }];
  return [
    { title: `${d.perfil.nome} (@${d.perfil.username}) | Anime Profile` },
    { name: "robots", content: "noindex, follow" },
    { property: "og:title", content: `${d.perfil.nome} no Anime Profile` },
    ...(d.perfil.avatar ? [{ property: "og:image", content: d.perfil.avatar }] : []),
  ];
}

const mesAno = (s: string) => new Intl.DateTimeFormat("pt-BR", { month: "short", year: "numeric", timeZone: "America/Sao_Paulo" }).format(new Date(`${s.replace(" ", "T")}Z`));
const fmt = new Intl.NumberFormat("pt-BR");

export default function PerfilPublico({ loaderData }: Route.ComponentProps) {
  const { perfil: p, posts } = loaderData;
  const v = useViewer();
  const dono = v.fase === "pronto" && v.username?.toLowerCase() === p.username;
  return (
    <div className="mx-auto max-w-[1100px] px-4 py-6">
      <div className={`h-[140px] overflow-hidden rounded-[18px] sm:h-[200px] lg:h-[240px] ${p.capa ? "bg-sunken" : "bg-night bg-[radial-gradient(60%_80%_at_50%_0%,color-mix(in_oklab,var(--brand)_35%,transparent),transparent)]"}`}>
        {p.capa && <img src={p.capa} alt="" className="size-full object-cover" />}
      </div>
      <div className="relative -mt-12 flex flex-col gap-3 px-2 sm:-mt-14 sm:flex-row sm:items-end sm:gap-5 sm:px-4">
        <div className="size-[88px] shrink-0 overflow-hidden rounded-full bg-brand ring-4 ring-paper sm:size-[112px]">
          {p.avatar ? <img src={p.avatar} alt="" className="size-full object-cover" /> : <span className="grid size-full place-items-center text-[2.4rem] font-extrabold text-brand-ink">{p.nome[0]?.toUpperCase()}</span>}
        </div>
        <div className="min-w-0 flex-1 pb-1">
          <h1 className="text-[1.75rem] leading-tight font-extrabold [overflow-wrap:anywhere] sm:text-[2rem]">{p.nome}</h1>
          <p className="text-[0.9rem] text-ink-soft">
            @{p.username} · Membro desde {mesAno(p.desde)}
          </p>
          <div className="mt-2 flex flex-wrap gap-2 text-[0.8rem] font-bold">
            <span className="rounded-full bg-brand-soft px-2.5 py-1 text-brand dark:text-glow">Nível {p.nivel}</span>
            {p.premium && (
              <span className="inline-flex items-center gap-1 rounded-full bg-warn-soft px-2.5 py-1 text-warn">
                <Crown className="size-3.5" aria-hidden /> Premium
              </span>
            )}
          </div>
        </div>
        {dono && (
          <Link to="/configuracoes" className="inline-flex h-11 items-center gap-2 self-start rounded-full border border-line bg-surface px-4 text-[0.9rem] font-bold hover:bg-sunken sm:self-end">
            <Pencil className="size-4" aria-hidden /> Editar perfil
          </Link>
        )}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          {p.bio && (
            <section className="rounded-[14px] border border-line bg-surface p-5">
              <h2 className="font-bold">Sobre</h2>
              <p className="mt-2 whitespace-pre-line [overflow-wrap:anywhere]">{p.bio}</p>
            </section>
          )}
          <section className="rounded-[14px] border border-line bg-surface p-5">
            <h2 className="font-bold">Coleção</h2>
            {p.figurinhas.total === 0 ? (
              <p className="mt-2 text-ink-soft">Ainda sem figurinhas por aqui.</p>
            ) : (
              <>
                <p className="mt-1 text-[0.9rem] text-ink-soft">{fmt.format(p.figurinhas.total)} figurinhas diferentes</p>
                <ul className="mt-3 space-y-3">
                  {p.figurinhas.albuns.map((a) => (
                    <li key={a.slug}>
                      <Link to={`/figurinhas/${a.slug}`} className="flex justify-between gap-3 text-[0.9rem] font-semibold">
                        <span className="truncate">{a.nome}</span>
                        <span className="shrink-0 tabular-nums text-ink-soft">
                          {a.tem}/{a.total}
                        </span>
                      </Link>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-sunken">
                        <div className="h-full rounded-full bg-brand" style={{ width: `${a.total ? Math.min(100, Math.round((a.tem / a.total) * 100)) : 0}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        </div>
        <div className="space-y-6">
          <section className="rounded-[14px] border border-line bg-surface p-5">
            <h2 className="font-bold">Blog</h2>
            {posts.length === 0 ? (
              <p className="mt-2 text-ink-soft">Nenhum post publicado.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {posts.map((b) => (
                  <li key={b.id}>
                    <Link to={b.url} className="line-clamp-2 font-semibold hover:underline">
                      {b.title}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="grid grid-cols-2 gap-3 rounded-[14px] border border-line bg-surface p-5 text-center">
            <div>
              <p className="text-[1.4rem] font-extrabold tabular-nums">{fmt.format(p.seguidores)}</p>
              <p className="text-[0.8rem] text-ink-soft">Seguidores</p>
            </div>
            <div>
              <p className="text-[1.4rem] font-extrabold tabular-nums">{fmt.format(p.seguindo)}</p>
              <p className="text-[0.8rem] text-ink-soft">Seguindo</p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
