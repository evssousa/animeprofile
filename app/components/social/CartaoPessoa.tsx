// Cartão de uma pessoa em "Amigos" e "Pessoas para conhecer": linha no celular, vertical a partir de md.
import { Link, useRevalidator } from "react-router";
import { useEffect, useRef } from "react";
import { Sofa, X } from "lucide-react";
import { CARTAO } from "~/components/base";
import { Rosto } from "~/components/mundo/social/apoio";
import type { Relacao } from "~/lib/social/relacoes";
import { BotaoSeguir } from "./BotaoSeguir";
import { ChipRelacao } from "./ChipRelacao";
import { useRelacao } from "./use-relacao";

export type PessoaDoCartao = { nome: string; username: string; retrato: string | null; relacao: Relacao; motivo?: string };

export function CartaoPessoa({ p, onInteragir, onDispensar }: { p: PessoaDoCartao; onInteragir?: (p: PessoaDoCartao) => void; onDispensar?: () => void }) {
  const v = useRelacao(p.username, p.relacao);
  const revalidar = useRevalidator();
  const antes = useRef(p.relacao);
  useEffect(() => {
    if (v.ocupado || v.relacao === antes.current) return;
    antes.current = v.relacao;
    void revalidar.revalidate();
  }, [v.ocupado, v.relacao, revalidar]);
  const botao = "inline-flex h-8 items-center gap-1.5 rounded-full border border-line px-3 text-[0.75rem] font-bold hover:bg-sunken";
  return (
    <li className={`${CARTAO} relative flex flex-wrap items-center gap-3 p-3 md:flex-col md:p-4 md:text-center`}>
      {onDispensar && (
        <button type="button" onClick={onDispensar} aria-label={`Agora não: esconder ${p.nome} por 30 dias`} title="Agora não" className="absolute top-2 right-2 grid size-8 place-items-center rounded-full text-ink-soft hover:bg-sunken">
          <X className="size-4" aria-hidden />
        </button>
      )}
      <Link to={`/u/${p.username}`} className="shrink-0" aria-label={`Perfil de ${p.nome}`}>
        <Rosto url={p.retrato} nome={p.nome} tamanho="size-12 md:size-16" />
      </Link>
      <div className="min-w-0 flex-1 pr-6 md:w-full md:flex-none md:pr-0">
        <p className="truncate text-[0.9rem] font-bold">{p.nome}</p>
        <p className="truncate text-[0.72rem] text-ink-soft">@{p.username}</p>
        {p.motivo && <p className="truncate text-[0.72rem] text-ink-soft">{p.motivo}</p>}
        <ChipRelacao relacao={v.relacao} className="mt-1" />
      </div>
      <div className="flex w-full flex-wrap items-center gap-2 md:mt-auto md:justify-center">
        <BotaoSeguir v={v} username={p.username} nome={p.nome} compacto />
        {onInteragir && <button type="button" onClick={() => onInteragir(p)} className={botao}>Interagir</button>}
        <Link to={`/u/${p.username}/quarto`} className={botao}><Sofa className="size-3.5" aria-hidden /> Quarto</Link>
      </div>
    </li>
  );
}
