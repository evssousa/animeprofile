// Cartão da página Pessoas: capa, foto, nome, nível, por que aparece, bio e animes favoritos (no celular, dois por linha e sem a bio). Sem seguidores nem outras contagens.
import { Link } from "react-router";
import { X } from "lucide-react";
import { AvatarMoldura } from "~/components/visual/AvatarMoldura";
import { NomeVisual } from "~/components/visual/NomeVisual";
import { mini } from "~/lib/images";
import type { PessoaCompleta } from "~/server/social/chegada.server";
import { BotaoSeguir } from "./BotaoSeguir";
import { faixaDe } from "./CartaoPessoa";
import { useRelacao } from "./use-relacao";

export function CartaoPessoaCompleto({ p, onDispensar }: { p: PessoaCompleta; onDispensar: () => void }) {
  const v = useRelacao(p.username, p.relacao);
  const perfil = `/u/${p.username}`;
  return (
    <li className="relative flex min-w-0 flex-col overflow-hidden rounded-3xl bg-surface shadow-card">
      <Link to={perfil} tabIndex={-1} aria-hidden className="block h-18 overflow-hidden sm:h-24" style={{ background: faixaDe(p.username) }}>
        {p.capa && <img src={mini(p.capa, 640)} alt="" loading="lazy" className="size-full object-cover" />}
      </Link>
      <div className="flex flex-1 flex-col px-3 pb-3 sm:px-4 sm:pb-4">
        <div className="-mt-9 sm:-mt-11">
          <Link to={perfil} tabIndex={-1} aria-hidden className="-ml-1 flex size-22 items-center justify-center">
            <AvatarMoldura adiar src={p.foto} nome={p.nome} tamanho={p.visual?.moldura ? 70 : 80} moldura={p.visual?.moldura} fotoClassName={p.visual?.moldura ? "" : "ring-4 ring-surface"} />
          </Link>
        </div>
        <Link to={perfil} className="mt-2 flex min-h-6 min-w-0 font-display text-[1.05rem] sm:text-xl leading-tight font-bold hover:underline">
          <NomeVisual nome={p.nome} visual={p.visual} tamanhoEmblema={16} />
        </Link>
        <p className="line-clamp-2 text-[13px] leading-snug font-semibold text-link sm:text-sm">{p.motivo}</p>
        {p.bio && <p className="mt-2 line-clamp-3 text-[0.95rem] leading-snug text-ink-soft max-sm:hidden [overflow-wrap:anywhere]">{p.bio}</p>}
        {p.animes.length > 0 && (
          <div className="mt-2.5 sm:mt-3.5">
            <p className="mb-1.5 text-[13px] text-ink-soft max-sm:sr-only">Animes favoritos</p>
            <ul className="grid grid-cols-3 gap-1.5 sm:grid-cols-4 sm:gap-2">
              {p.animes.map((a, i) => (
                <li key={a.id} className={i === 3 ? "max-sm:hidden" : ""}>
                  <Link to={`/animes/${a.id}`} title={a.titulo} aria-label={a.titulo} className="block">
                    <img src={mini(a.capa, 320)} alt="" loading="lazy" className="aspect-[5/7] w-full rounded-lg bg-sunken object-cover" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="mt-auto grid gap-2 pt-3 sm:pt-4 lg:grid-cols-2 [&_button]:w-full">
          <BotaoSeguir v={v} username={p.username} nome={p.nome} linha />
          <Link to={perfil} className="inline-flex min-h-10 items-center justify-center rounded-full bg-sunken px-3 text-sm font-semibold hover:text-link max-lg:hidden">Ver perfil</Link>
        </div>
      </div>
      <span className="absolute top-3 left-3 rounded-full bg-black/65 px-2.5 py-0.5 text-xs font-bold text-white tabular-nums">Nível {p.nivel}</span>
      <button type="button" onClick={onDispensar} aria-label={`Não mostrar ${p.nome} por 30 dias`} title="Não mostrar" className="absolute top-2 right-2 grid size-10 place-items-center rounded-full bg-black/65 text-white hover:bg-black/85">
        <X className="size-[18px]" aria-hidden />
      </button>
    </li>
  );
}
