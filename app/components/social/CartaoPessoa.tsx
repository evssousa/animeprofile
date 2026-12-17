// Cartão de uma pessoa em "Pessoas para conhecer".
import { Link, useRevalidator } from "react-router";
import { useEffect, useRef } from "react";
import { Sofa, X } from "lucide-react";
import { CARTAO } from "~/components/base";
import { Rosto } from "~/components/mundo/social/apoio";
import type { Relacao } from "~/lib/social/relacoes";
import { BotaoSeguir } from "./BotaoSeguir";
import { useRelacao } from "./use-relacao";

export type PessoaDoCartao = { nome: string; username: string; retrato: string | null; relacao: Relacao; motivo?: string };

export function CartaoPessoa({ p, onDispensar }: { p: PessoaDoCartao; onDispensar?: () => void }) {
  const v = useRelacao(p.username, p.relacao);
  const revalidar = useRevalidator();
  const antes = useRef(p.relacao);
  useEffect(() => {
    if (v.ocupado || v.relacao === antes.current) return;
    antes.current = v.relacao;
    void revalidar.revalidate();
  }, [v.ocupado, v.relacao, revalidar]);
  return (
    <li className={`${CARTAO} relative flex min-w-0 flex-col items-center p-3 text-center sm:p-4`}>
      {onDispensar && (
        <button type="button" onClick={onDispensar} aria-label={`Agora não: esconder ${p.nome} por 30 dias`} title="Agora não" className="absolute top-1.5 right-1.5 grid size-8 place-items-center rounded-full text-ink-soft hover:bg-sunken hover:text-ink">
          <X className="size-4" aria-hidden />
        </button>
      )}
      <Link to={`/u/${p.username}`} className="flex w-full min-w-0 flex-col items-center" aria-label={`Perfil de ${p.nome}`}>
        <Rosto url={p.retrato} nome={p.nome} tamanho="size-16" />
        <span className="mt-2 w-full truncate text-[0.9rem] font-bold">{p.nome}</span>
        <span className="w-full truncate text-[0.72rem] text-ink-soft">@{p.username}</span>
      </Link>
      {p.motivo && (
        <p title={p.motivo} className="mt-2 max-w-full truncate rounded-full bg-sunken px-2.5 py-0.5 text-[0.72rem] font-semibold text-ink-soft">
          {p.motivo}
        </p>
      )}
      <div className="mt-auto flex w-full flex-col items-center gap-1 pt-3">
        <div className="flex min-h-8 w-full justify-center [&>a]:w-full [&>span]:w-full [&>span>button]:w-full">
          <BotaoSeguir v={v} username={p.username} nome={p.nome} compacto />
        </div>
        <Link to={`/u/${p.username}/quarto`} className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[0.75rem] font-bold text-ink-soft hover:bg-sunken hover:text-ink">
          <Sofa className="size-3.5" aria-hidden /> Ver quarto
        </Link>
      </div>
    </li>
  );
}
