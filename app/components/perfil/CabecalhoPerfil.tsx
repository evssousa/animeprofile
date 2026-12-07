// Cabeçalho do perfil: capa (com a figurinha em destaque), foto com o selo de nível, nome, bio e números públicos.
import type { ReactNode } from "react";
import { Link } from "react-router";
import { Crown } from "lucide-react";
import { Img } from "~/components/stickers";
import type { PerfilPublico } from "~/server/perfil/perfil.server";
import { BotaoCompartilhar } from "./BotaoCompartilhar";

const mesAno = (s: string) => new Intl.DateTimeFormat("pt-BR", { month: "short", year: "numeric", timeZone: "America/Sao_Paulo" }).format(new Date(`${s.replace(" ", "T")}Z`));
const fmt = new Intl.NumberFormat("pt-BR");

export function CabecalhoPerfil({ p, totalPosts, acoesDono, sobreCapa }: { p: PerfilPublico; totalPosts: number; acoesDono?: ReactNode; sobreCapa?: ReactNode }) {
  const destaque = p.vitrine[0];
  const numeros: { rotulo: string; valor: number; href?: string }[] = [
    { rotulo: "Seguidores", valor: p.seguidores },
    { rotulo: "Seguindo", valor: p.seguindo },
    { rotulo: "Figurinhas", valor: p.figurinhas.total, href: p.figurinhas.total > 0 ? "#colecao" : undefined },
    { rotulo: "Posts", valor: totalPosts, href: totalPosts > 0 ? `/blog/u/${p.username}` : undefined },
  ];
  return (
    <header className="overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
      <div className={`relative h-40 overflow-hidden sm:h-48 ${p.capa ? "bg-sunken" : "bg-night bg-[radial-gradient(60%_80%_at_50%_0%,color-mix(in_oklab,var(--brand)_35%,transparent),transparent)]"}`}>
        {p.capa && <img src={p.capa} alt="" className="size-full object-cover" />}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/60 via-black/25 to-transparent" aria-hidden />
        {destaque && (
          <div className="absolute top-3 right-4 hidden w-[96px] overflow-hidden rounded-xl border-2 border-white/30 shadow-[0_8px_24px_rgba(0,0,0,.55)] md:block lg:w-[112px]" title={`Em destaque: ${destaque.nome}`}>
            <Img src={destaque.thumb} name={destaque.nome} className="aspect-[3/4] w-full" />
          </div>
        )}
        {sobreCapa}
      </div>
      <div className="relative -mt-14 flex flex-col gap-4 px-4 sm:-mt-16 sm:flex-row sm:items-end sm:gap-6 sm:px-6 lg:px-8">
        <div className="relative shrink-0 self-start">
          <div className="size-[104px] overflow-hidden rounded-full bg-brand shadow-lg ring-4 ring-surface sm:size-32">
            {p.avatar ? <img src={p.avatar} alt="" className="size-full object-cover" /> : <span className="grid size-full place-items-center text-[2.4rem] font-extrabold text-brand-ink">{p.nome[0]?.toUpperCase()}</span>}
          </div>
          <span className="absolute -right-1 -bottom-1 rounded-full bg-brand px-2.5 py-1 text-[0.75rem] font-bold text-brand-ink shadow-md ring-2 ring-surface">Nv. {p.nivel}</span>
        </div>
        <div className="min-w-0 flex-1 pb-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[1.75rem] leading-tight font-extrabold tracking-[-0.02em] [overflow-wrap:anywhere] sm:text-[2.25rem]">{p.nome}</h1>
            {p.premium && (
              <span className="inline-flex items-center gap-1 rounded-full bg-warn-soft px-2.5 py-1 text-[0.78rem] font-bold text-warn">
                <Crown className="size-3.5" aria-hidden /> Premium
              </span>
            )}
          </div>
          <p className="text-[0.9rem] text-ink-soft">@{p.username} · Membro desde {mesAno(p.desde)}</p>
          {p.bio && <p className="mt-2 line-clamp-3 max-w-2xl text-[0.95rem] whitespace-pre-line [overflow-wrap:anywhere]">{p.bio}</p>}
        </div>
        <div className="flex items-center gap-2 sm:self-end">
          <BotaoCompartilhar titulo={`${p.nome} no Anime Profile`} />
          {acoesDono}
        </div>
      </div>
      <dl className="mt-4 grid grid-cols-4 gap-2 px-4 pb-6 sm:flex sm:gap-8 sm:px-6 lg:px-8">
        {numeros.map((n) => {
          const conteudo = (
            <>
              <dt className="text-[0.75rem] text-ink-soft">{n.rotulo}</dt>
              <dd className="text-[1.15rem] font-extrabold tabular-nums sm:text-[1.3rem]">{fmt.format(n.valor)}</dd>
            </>
          );
          return n.href ? (
            <div key={n.rotulo} className="flex flex-col">
              {n.href.startsWith("#") ? <a href={n.href} className="flex flex-col-reverse hover:text-brand">{conteudo}</a> : <Link to={n.href} className="flex flex-col-reverse hover:text-brand">{conteudo}</Link>}
            </div>
          ) : (
            <div key={n.rotulo} className="flex flex-col-reverse">{conteudo}</div>
          );
        })}
      </dl>
    </header>
  );
}
