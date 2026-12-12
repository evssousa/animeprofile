// Cabeçalho do perfil (como no site antigo): capa, foto grande com o selo de nível e, em telas
// largas, nome e @ sobre a capa; bio e números logo abaixo.
import type { ReactNode } from "react";
import { Link } from "react-router";
import { Crown } from "lucide-react";
import type { PerfilPublico } from "~/server/perfil/perfil.server";
import { AvatarMoldura } from "~/components/visual/AvatarMoldura";
import { TituloPerfil } from "~/components/visual/TituloPerfil";
import { NomeVisual } from "~/components/visual/NomeVisual";
import type { VisualConta } from "~/server/loja/visual.server";
import { IconeRede } from "./IconeRede";
import { BotaoCompartilhar } from "./BotaoCompartilhar";

const mesAno = (s: string) => new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "America/Sao_Paulo" }).format(new Date(`${s.replace(" ", "T")}Z`));
const fmt = new Intl.NumberFormat("pt-BR");

/** `figurinhas` e `blog`: false quando o sistema está fechado (some o número correspondente; a figurinha favorita fica no cartão da Visão geral). */
export function CabecalhoPerfil({ p, totalPosts, acoesDono, sobreCapa, barraXp, figurinhas = true, blog = true, visual, acoesVisitante, chipRelacao, emComum, aoVerLista }: { p: PerfilPublico; totalPosts: number; visual?: VisualConta | null; acoesDono?: ReactNode; sobreCapa?: ReactNode; barraXp?: ReactNode; figurinhas?: boolean; blog?: boolean; acoesVisitante?: ReactNode; chipRelacao?: ReactNode; emComum?: ReactNode; aoVerLista?: (aba: "seguidores" | "seguindo") => void }) {
  const numeros: { rotulo: string; valor: number; href?: string; lista?: "seguidores" | "seguindo" }[] = [
    { rotulo: "seguidores", valor: p.seguidores, lista: "seguidores" },
    { rotulo: "seguindo", valor: p.seguindo, lista: "seguindo" },
    ...(figurinhas ? [{ rotulo: "figurinhas", valor: p.figurinhas.total, href: p.figurinhas.total > 0 ? "#colecao" : undefined }] : []),
    ...(blog ? [{ rotulo: "posts", valor: totalPosts, href: totalPosts > 0 ? `/blog/u/${p.username}` : undefined }] : []),
  ];
  // O selo de nível fica preso à foto (dentro do AvatarMoldura quando há moldura), senão a folga da moldura o empurrava para baixo.
  const selo = <span className="absolute -right-1 -bottom-1 z-20 rounded-full bg-brand px-2.5 py-1 text-[0.75rem] font-bold text-brand-ink shadow-md ring-2 ring-surface">Nv. {p.nivel}</span>;
  return (
    <header className="overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
      <div className={`relative h-40 overflow-hidden sm:h-48 ${p.capa ? "bg-sunken" : "bg-night bg-[radial-gradient(60%_80%_at_50%_0%,color-mix(in_oklab,var(--brand)_35%,transparent),transparent)]"}`}>
        {p.capa && <img src={p.capa} alt="" className="size-full object-cover" />}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/70 via-black/30 to-transparent" aria-hidden />
        {sobreCapa}
      </div>
      <div className="relative -mt-14 flex flex-col items-center gap-3 px-4 pb-6 text-center sm:-mt-16 sm:px-6 lg:flex-row lg:items-start lg:gap-6 lg:px-8 lg:text-left">
        <div className="relative shrink-0 self-center lg:self-start">
          {visual?.moldura ? (
            <>
              <span className="sm:hidden">
                <AvatarMoldura src={p.avatar} nome={p.nome} tamanho={104} moldura={visual.moldura} fotoClassName="shadow-lg ring-4 ring-surface" selo={selo} />
              </span>
              <span className="hidden sm:inline-block">
                <AvatarMoldura src={p.avatar} nome={p.nome} tamanho={128} moldura={visual.moldura} fotoClassName="shadow-lg ring-4 ring-surface" selo={selo} />
              </span>
            </>
          ) : (
          <div className="size-[104px] overflow-hidden rounded-full bg-brand shadow-lg ring-4 ring-surface sm:size-32">
            {p.avatar ? <img src={p.avatar} alt="" className="size-full object-cover" /> : <span className="grid size-full place-items-center text-[2.6rem] font-extrabold text-brand-ink">{p.nome[0]?.toUpperCase()}</span>}
          </div>
          )}
          {!visual?.moldura && selo}
        </div>
        <div className="contents lg:block lg:min-w-0 lg:flex-1">
          <div className="min-w-0 max-w-full lg:pt-5">
          <div className="flex flex-wrap items-center justify-center gap-2 lg:justify-start lg:drop-shadow-[0_2px_8px_rgba(0,0,0,.65)]">
            <h1 className="text-[1.75rem] leading-tight font-extrabold tracking-[-0.02em] [overflow-wrap:anywhere] sm:text-[2.1rem] lg:text-white">
              {visual && (visual.cor || visual.emblema || visual.especiais.length) ? <NomeVisual nome={p.nome} visual={visual} tamanhoEmblema={22} /> : p.nome}
            </h1>
            {visual?.titulo && (
              <span className="hidden min-w-0 lg:inline-flex">
                <TituloPerfil {...visual.titulo} />
              </span>
            )}
            {chipRelacao}
            {p.premium && (
              <span className="inline-flex items-center gap-1 rounded-full bg-warn-soft px-2.5 py-1 text-[0.78rem] font-bold text-warn lg:drop-shadow-none">
                <Crown className="size-3.5" aria-hidden /> Premium
              </span>
            )}
          </div>
          {visual?.titulo && (
            <div className="mt-1 flex justify-center lg:hidden">
              <TituloPerfil {...visual.titulo} />
            </div>
          )}
          <div className="mt-1 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 lg:mt-0 lg:justify-start">
            <p className="text-[0.9rem] text-ink-soft">@{p.username} · entrou em {mesAno(p.desde)}</p>
            {p.redes.length > 0 && (
              <ul className="flex flex-wrap justify-center gap-2 lg:justify-start" aria-label="Redes">
                {p.redes.map((r) => {
                  const caixa = "grid size-10 place-items-center rounded-full border border-white/10 bg-night text-white/80 lg:size-8";
                  return (
                    <li key={r.rede}>
                      {r.url ? (
                        <a href={r.url} target="_blank" rel="nofollow ugc noopener noreferrer" aria-label={`${r.nome} de @${p.username}: ${r.usuario}`} title={`${r.nome}: ${r.usuario}`} className={`${caixa} hover:border-brand/50 hover:text-white`}>
                          <IconeRede rede={r.rede} />
                        </a>
                      ) : (
                        <span role="img" aria-label={`${r.nome}: ${r.usuario}`} title={`${r.nome}: ${r.usuario}`} className={caixa}>
                          <IconeRede rede={r.rede} />
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          </div>
          {emComum}
          {p.bio && <p className="mx-auto mt-3 max-w-2xl lg:mx-0 text-[0.95rem] whitespace-pre-line [overflow-wrap:anywhere] lg:mt-2">{p.bio}</p>}
          <dl className="mt-3 flex flex-wrap justify-center gap-x-5 lg:justify-start gap-y-1 text-[0.9rem] lg:mt-4">
            {numeros.map((n) => {
              const c = (
                <>
                  <dd className="inline font-bold tabular-nums">{fmt.format(n.valor)}</dd> <dt className="inline text-ink-soft">{n.rotulo}</dt>
                </>
              );
              return (
                <div key={n.rotulo}>
                  {n.lista && aoVerLista ? (
                    <button type="button" onClick={() => aoVerLista(n.lista!)} className="min-h-8 hover:text-brand">{c}</button>
                  ) : n.href ? n.href.startsWith("#") ? <a href={n.href} className="hover:text-brand">{c}</a> : <Link to={n.href} className="hover:text-brand">{c}</Link> : c}
                </div>
              );
            })}
          </dl>
          {barraXp && <div className="w-full text-left">{barraXp}</div>}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 lg:self-end">
          {acoesVisitante}
          <BotaoCompartilhar titulo={`${p.nome} no Anime Profile`} />
          {acoesDono}
        </div>
      </div>
    </header>
  );
}
