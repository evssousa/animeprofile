// A lista de conversas: foto, nome, a última mensagem, quando e quantas não li.
import { BellOff } from "lucide-react";
import { Link, NavLink } from "react-router";
import type { ListaMensagens } from "./tipos";
import { AvatarMoldura } from "~/components/visual/AvatarMoldura";
import { BOTAO_MARCA } from "~/components/base";
import { quandoCurto, type ItemLista } from "~/lib/mensagens";

export function Lista({ conversas, pedidos, agora, previa }: ListaMensagens & { agora: number; previa: boolean }) {
  // Pedidos vêm primeiro, marcados; a tela própria deles entra na próxima etapa.
  const itens = [...pedidos, ...conversas];
  return (
    <>
      <div className="px-4 pt-6 pb-3 lg:pt-5">
        <p className="text-xs font-bold tracking-[0.14em] text-link uppercase">Comunidade</p>
        <h1 className="flex flex-wrap items-center gap-2 font-display text-3xl font-bold tracking-tight lg:text-2xl">
          Mensagens
          {previa && <span className="rounded-full bg-info-soft px-2.5 py-0.5 text-xs font-bold tracking-normal text-info">Prévia</span>}
        </h1>
        <p className="mt-1 text-sm text-ink-soft">Suas conversas, só entre vocês.</p>
      </div>
      {itens.length === 0 ? (
        <div className="grid justify-items-center gap-2 px-6 py-10 text-center">
          <h2 className="font-display text-lg font-bold">Nenhuma conversa ainda</h2>
          <p className="max-w-xs text-ink-soft">Abra o perfil de um amigo e toque em Mensagem.</p>
          <Link to="/busca" className={`${BOTAO_MARCA} mt-2`}>Encontrar pessoas</Link>
        </div>
      ) : (
        <ul className="px-2 pb-4">
          {itens.map((i) => <li key={i.id}><LinhaConversa i={i} agora={agora} /></li>)}
        </ul>
      )}
    </>
  );
}

function LinhaConversa({ i, agora }: { i: ItemLista; agora: number }) {
  const nova = i.novas > 0;
  return (
    <NavLink to={`/mensagens/${i.id}`} className={({ isActive }) => `flex min-h-[72px] items-center gap-3 rounded-2xl px-2.5 py-2 ${isActive ? "bg-sunken" : "hover-soft"}`}>
      <AvatarMoldura src={i.pessoa.avatar} nome={i.pessoa.nome} tamanho={48} />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2">
          <span className={`min-w-0 flex-1 truncate text-base ${nova ? "font-bold" : "font-semibold"}`}>{i.pessoa.nome}</span>
          <span className="shrink-0 text-xs text-ink-soft" suppressHydrationWarning>{quandoCurto(i.em, agora)}</span>
        </span>
        <span className="flex items-center gap-2">
          <span className={`min-w-0 flex-1 truncate text-sm ${nova ? "font-semibold text-ink" : "text-ink-soft"}`}>
            {i.situacao === "recebido" ? "Pedido: " : i.minha ? "Você: " : ""}{i.trecho}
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
