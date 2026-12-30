// Cartão de uma pessoa sugerida: foto, nome com a cor e os emblemas, por que ela aparece e o botão Seguir. Página inicial e Pessoas.
import { Link } from "react-router";
import { X } from "lucide-react";
import { AvatarMoldura } from "~/components/visual/AvatarMoldura";
import { NomeVisual } from "~/components/visual/NomeVisual";
import type { PessoaDaChegada } from "~/server/social/chegada.server";
import { BotaoSeguir } from "./BotaoSeguir";
import { useRelacao } from "./use-relacao";

/** A faixa atrás da foto: sempre a mesma cor para a mesma pessoa. */
const FAIXAS = ["#8f2f3d", "#1f6673", "#a8551e", "#2f4f99", "#5a3a94", "#94396b", "#38703d", "#3b4a66"];
export const faixaDe = (username: string) => FAIXAS[[...username].reduce((n, l) => (n * 31 + l.charCodeAt(0)) >>> 0, 7) % FAIXAS.length]!;

export function CartaoPessoa({ p, className = "", onDispensar }: { p: PessoaDaChegada; className?: string; /** Sem ele, o X não aparece. */ onDispensar?: () => void }) {
  const v = useRelacao(p.username, p.relacao);
  const perfil = `/u/${p.username}`;
  return (
    <li className={`relative flex min-w-0 flex-col overflow-hidden rounded-3xl bg-surface text-center shadow-card ${className}`}>
      <Link to={perfil} tabIndex={-1} aria-hidden className="block">
        <span className="block h-15" style={{ background: faixaDe(p.username) }} />
        <span className="-mt-[42px] flex h-[88px] items-center justify-center">
          <AvatarMoldura src={p.foto} nome={p.nome} tamanho={p.visual?.moldura ? 70 : 80} moldura={p.visual?.moldura} fotoClassName={p.visual?.moldura ? "" : "ring-4 ring-surface"} />
        </span>
      </Link>
      <div className="flex flex-1 flex-col px-3 pt-2 pb-3.5">
        <Link to={perfil} className="flex min-h-6 min-w-0 justify-center font-display text-[1.05rem] leading-tight font-bold hover:underline">
          <NomeVisual nome={p.nome} visual={p.visual} tamanhoEmblema={14} />
        </Link>
        <p className="mt-0.5 mb-3 line-clamp-2 min-h-10 text-sm leading-snug text-ink-soft">{p.motivo}</p>
        <div className="mt-auto grid [&_button]:w-full"><BotaoSeguir v={v} username={p.username} nome={p.nome} linha /></div>
      </div>
      {onDispensar && (
        <button type="button" onClick={onDispensar} aria-label={`Não mostrar ${p.nome} por 30 dias`} title="Não mostrar" className="absolute top-1 right-1 grid size-10 place-items-center rounded-full text-white hover:bg-black/25">
          <X className="size-[18px]" aria-hidden />
        </button>
      )}
    </li>
  );
}
