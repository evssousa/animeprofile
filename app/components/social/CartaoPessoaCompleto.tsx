// Cartão da página Pessoas: capa, foto, nome, nível, por que aparece, bio e animes favoritos. Sem seguidores nem outras contagens.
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
      <Link to={perfil} tabIndex={-1} aria-hidden className="block h-24 overflow-hidden" style={{ background: faixaDe(p.username) }}>
        {p.capa && <img src={mini(p.capa, 640)} alt="" loading="lazy" className="size-full object-cover" />}
      </Link>
      <div className="flex flex-1 flex-col px-4 pb-4 sm:px-5 sm:pb-5">
        <div className="-mt-10 flex items-end gap-3">
          <Link to={perfil} tabIndex={-1} aria-hidden className="flex size-22 shrink-0 items-center justify-center">
            <AvatarMoldura src={p.foto} nome={p.nome} tamanho={p.visual?.moldura ? 70 : 80} moldura={p.visual?.moldura} fotoClassName={p.visual?.moldura ? "" : "ring-4 ring-surface"} />
          </Link>
          <span className="mb-1.5 rounded-full bg-sunken px-2.5 py-0.5 text-xs font-bold tabular-nums">Nível {p.nivel}</span>
        </div>
        <Link to={perfil} className="mt-2 flex min-h-7 min-w-0 font-display text-xl leading-tight font-bold hover:underline">
          <NomeVisual nome={p.nome} visual={p.visual} tamanhoEmblema={16} />
        </Link>
        <p className="text-sm font-semibold text-link">{p.motivo}</p>
        {p.bio && <p className="mt-2 line-clamp-3 text-[0.95rem] leading-snug text-ink-soft [overflow-wrap:anywhere]">{p.bio}</p>}
        {p.animes.length > 0 && (
          <div className="mt-3.5">
            <p className="mb-1.5 text-[13px] text-ink-soft">Animes favoritos</p>
            <ul className="flex gap-2">
              {p.animes.map((a) => (
                <li key={a.id} className="min-w-0">
                  <Link to={`/animes/${a.id}`} title={a.titulo} aria-label={a.titulo} className="block">
                    <img src={mini(a.capa, 320)} alt="" loading="lazy" className="aspect-[5/7] w-15 rounded-[10px] bg-sunken object-cover" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="mt-auto grid grid-cols-2 gap-2.5 pt-4 [&_button]:w-full">
          <BotaoSeguir v={v} username={p.username} nome={p.nome} linha />
          <Link to={perfil} className="inline-flex min-h-10 items-center justify-center rounded-full bg-sunken px-4 text-sm font-semibold hover:text-link">Ver perfil</Link>
        </div>
      </div>
      <button type="button" onClick={onDispensar} aria-label={`Não mostrar ${p.nome} por 30 dias`} title="Não mostrar" className="absolute top-2 right-2 grid size-10 place-items-center rounded-full bg-black/65 text-white hover:bg-black/85">
        <X className="size-[18px]" aria-hidden />
      </button>
    </li>
  );
}
