// A lista de conversas (foto, nome, última mensagem, quando e quantas não li), a faixa de pedidos e o botão "Nova mensagem".
import { useState } from "react";
import { ArrowLeft, BellOff, ChevronRight, SquarePen } from "lucide-react";
import { NavLink } from "react-router";
import { NovaMensagem } from "./NovaMensagem";
import type { ListaMensagens } from "./tipos";
import { AvatarMoldura } from "~/components/visual/AvatarMoldura";
import { BOTAO_MARCA } from "~/components/base";
import { quandoCurto, type GrupoItem, type ItemLista } from "~/lib/mensagens";
import { NomeVisual } from "~/components/visual/NomeVisual";

export function Lista({ conversas, pedidos, grupos, agora, previa }: ListaMensagens & { grupos: GrupoItem[]; agora: number; previa: boolean }) {
  const [verPedidos, setVerPedidos] = useState(false);
  const [escrevendo, setEscrevendo] = useState(false);
  const nosPedidos = verPedidos && pedidos.length > 0;
  return (
    <>
      {nosPedidos ? (
        <div className="px-4 pt-4 pb-2">
          <button type="button" onClick={() => setVerPedidos(false)} className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-sm font-semibold hover-soft">
            <ArrowLeft className="size-4" aria-hidden /> Conversas
          </button>
          <h1 className="font-display text-2xl font-bold">Pedidos</h1>
          <p className="mt-1 text-sm text-ink-soft">Quem mandou só vai saber se você aceitar.</p>
        </div>
      ) : (
        <div className="flex items-start gap-3 px-4 pt-6 pb-3 lg:pt-5">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold tracking-[0.14em] text-link uppercase">Comunidade</p>
            <h1 className="flex flex-wrap items-center gap-2 font-display text-3xl font-bold tracking-tight lg:text-2xl">
              Mensagens
              {previa && <span className="rounded-full bg-info-soft px-2.5 py-0.5 text-xs font-bold tracking-normal text-info">Prévia</span>}
            </h1>
            <p className="mt-1 text-sm text-ink-soft">Suas conversas, só entre vocês.</p>
          </div>
          <button type="button" onClick={() => setEscrevendo(true)} aria-label="Nova mensagem" className="grid size-11 shrink-0 place-items-center rounded-full bg-sunken hover:text-link">
            <SquarePen className="size-5" aria-hidden />
          </button>
        </div>
      )}

      {!nosPedidos && pedidos.length > 0 && (
        <button type="button" onClick={() => setVerPedidos(true)} className="mx-3 mb-2 flex min-h-14 w-[calc(100%-1.5rem)] items-center gap-3 rounded-[18px] bg-brand-soft px-3 text-left">
          <span className="flex -space-x-2" aria-hidden>
            {pedidos.slice(0, 3).map((p) => <AvatarMoldura key={p.id} src={p.pessoa.avatar} nome={p.pessoa.nome} tamanho={28} />)}
          </span>
          <span className="min-w-0 flex-1 font-semibold">{pedidos.length} {pedidos.length === 1 ? "pedido de conversa" : "pedidos de conversa"}</span>
          <ChevronRight className="size-5 shrink-0" aria-hidden />
        </button>
      )}

      {!nosPedidos && conversas.length === 0 && pedidos.length === 0 && grupos.length === 0 ? (
        <div className="grid justify-items-center gap-2 px-6 py-10 text-center">
          <h2 className="font-display text-lg font-bold">Nenhuma conversa ainda</h2>
          <p className="max-w-xs text-ink-soft">Escolha um amigo e mande a primeira mensagem.</p>
          <button type="button" onClick={() => setEscrevendo(true)} className={`${BOTAO_MARCA} mt-2`}>Nova mensagem</button>
        </div>
      ) : (
        <ul className="px-2 pb-4">
          {(nosPedidos ? pedidos : conversas).map((i) => <li key={i.id}><LinhaConversa i={i} agora={agora} /></li>)}
        </ul>
      )}
      {!nosPedidos && grupos.length > 0 && (
        <details className="mx-3 mb-4 rounded-2xl border border-line">
          <summary className="flex min-h-12 cursor-pointer items-center px-3 font-semibold">Grupos antigos ({grupos.length})</summary>
          <ul className="px-1 pb-1">
            {grupos.map((g) => (
              <li key={g.id}>
                <NavLink to={`/mensagens/grupo/${g.id}`} className={({ isActive }) => `block rounded-xl px-2.5 py-2 ${isActive ? "bg-sunken" : "hover-soft"}`}>
                  <span className="block truncate font-semibold">{g.titulo}</span>
                  <span className="block text-sm text-ink-soft">{g.pessoas} {g.pessoas === 1 ? "pessoa" : "pessoas"}, só leitura</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </details>
      )}
      {escrevendo && <NovaMensagem onFechar={() => setEscrevendo(false)} />}
    </>
  );
}

function LinhaConversa({ i, agora }: { i: ItemLista; agora: number }) {
  const nova = i.novas > 0;
  return (
    <NavLink to={`/mensagens/${i.id}`} className={({ isActive }) => `flex min-h-[72px] items-center gap-3 rounded-2xl px-2.5 py-2 ${isActive ? "bg-sunken" : "hover-soft"}`}>
      <AvatarMoldura src={i.pessoa.avatar} nome={i.pessoa.nome} tamanho={48} moldura={i.pessoa.visual?.moldura} />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2">
          <span className="flex min-w-0 flex-1">
            <NomeVisual nome={i.pessoa.nome} visual={i.pessoa.visual} className={`text-base ${nova ? "font-bold" : "font-semibold"}`} tamanhoEmblema={14} />
          </span>
          <span className="shrink-0 text-xs text-ink-soft" suppressHydrationWarning>{quandoCurto(i.em, agora)}</span>
        </span>
        <span className="flex items-center gap-2">
          <span className={`min-w-0 flex-1 truncate text-sm ${nova ? "font-semibold text-ink" : "text-ink-soft"}`}>
            {i.minha ? "Você: " : ""}{i.trecho}
          </span>
          {i.silenciada ? (
            <BellOff className="size-4 shrink-0 text-ink-soft" aria-label="Silenciada" />
          ) : nova ? (
            <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-brand px-1 text-xs font-bold text-white">
              {i.novas > 9 ? "9+" : i.novas}<span className="sr-only"> não lidas</span>
            </span>
          ) : null}
        </span>
      </span>
    </NavLink>
  );
}
