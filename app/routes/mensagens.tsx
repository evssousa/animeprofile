// Mensagens (/mensagens): a lista e a moldura. No celular uma tela por vez; no computador, lista e conversa lado a lado.
// Só para quem tem conta; nunca vai para cache nem para o Google. docs/plano-mensagens.md.
import { useCallback, useEffect, useState } from "react";
import { Outlet, redirect, useLocation } from "react-router";
import type { Route } from "./+types/mensagens";
import { definirContagem } from "~/components/mensagens/contagem";
import { Lista } from "~/components/mensagens/Lista";
import type { ContextoMensagens, ListaMensagens } from "~/components/mensagens/tipos";
import { CONTEINER } from "~/lib/layout";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";
import { podeComentar } from "~/server/comentarios/escrita.server";
import { bonecoDe, contarMensagens, listar } from "~/server/mensagens/leitura.server";
import { listarGrupos } from "~/server/mensagens/grupos.server";
import { recursosAbertos } from "~/server/loja/recursos.server";
import { portaoSistema } from "~/server/sistemas/sistemas.server";

export const meta = () => [{ title: "Mensagens | Anime Profile" }, { name: "robots", content: "noindex, nofollow" }];

export async function loader({ request }: Route.LoaderArgs) {
  const acesso = await portaoSistema(request, "mensagens");
  const u = await obterUsuarioLogado(request);
  if (!u) throw redirect("/login?redirect=/mensagens");
  const [lista, contagem, pode, boneco, grupos] = await Promise.all([listar(u.userId, await recursosAbertos(request)), contarMensagens(u.userId), podeComentar(u.userId), bonecoDe(u.userId), listarGrupos(u.userId)]);
  return { ...lista, grupos, contagem, falta: pode.ok ? null : pode.motivo, boneco, previa: acesso === "admin", agora: Date.now() };
}

// Trocar de conversa não recarrega a lista: o navegador a atualiza sozinho.
export function shouldRevalidate({ formMethod, defaultShouldRevalidate }: { formMethod?: string; defaultShouldRevalidate: boolean }) {
  return formMethod ? defaultShouldRevalidate : false;
}

export default function Mensagens({ loaderData: d }: Route.ComponentProps) {
  const naConversa = useLocation().pathname.replace(/\/$/, "") !== "/mensagens";
  const [lista, setLista] = useState<ListaMensagens>({ conversas: d.conversas, pedidos: d.pedidos });
  const [agora, setAgora] = useState(d.agora);

  const atualizarLista = useCallback(async () => {
    const j = await fetch("/api/mensagens?lista=1", { credentials: "same-origin" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    if (!j?.ok) return;
    setLista({ conversas: j.conversas, pedidos: j.pedidos });
    definirContagem(j.contagem);
    setAgora(Date.now());
  }, []);

  // A lista se atualiza a cada 15 s, só com a aba visível, e ao voltar para ela.
  useEffect(() => {
    definirContagem(d.contagem);
    const olhar = () => document.visibilityState === "visible" && void atualizarLista();
    olhar();
    const t = setInterval(olhar, 15_000);
    document.addEventListener("visibilitychange", olhar);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", olhar);
    };
  }, [atualizarLista, d.contagem]);

  const contexto: ContextoMensagens = { atualizarLista, falta: d.falta, boneco: d.boneco, agora };
  return (
    <div className={`${CONTEINER} max-lg:!px-0 lg:py-4`}>
      <div className="lg:grid lg:h-[calc(100dvh-var(--altura-topo)-32px)] lg:min-h-[420px] lg:grid-cols-[300px_minmax(0,1fr)] lg:overflow-hidden lg:rounded-3xl lg:border lg:border-line lg:bg-surface lg:shadow-card xl:grid-cols-[340px_minmax(0,1fr)]">
        <aside aria-label="Conversas" className={`min-h-0 lg:overflow-y-auto lg:border-r lg:border-line ${naConversa ? "max-lg:hidden" : ""}`}>
          <Lista {...lista} grupos={d.grupos} agora={agora} previa={d.previa} />
        </aside>
        <div className={`min-h-0 min-w-0 lg:flex lg:flex-col lg:bg-paper ${naConversa ? "" : "max-lg:hidden"}`}>
          <Outlet context={contexto} />
        </div>
      </div>
    </div>
  );
}
