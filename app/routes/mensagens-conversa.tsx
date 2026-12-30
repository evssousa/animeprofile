// Uma conversa (/mensagens/:id) ou o começo dela (/mensagens/com/:username). A conversa só nasce no banco com a primeira mensagem.
import { redirect, data, useOutletContext } from "react-router";
import type { Route } from "./+types/mensagens-conversa";
import { TelaConversa } from "~/components/mensagens/TelaConversa";
import type { ContextoMensagens } from "~/components/mensagens/tipos";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";
import { comecar, lerConversa } from "~/server/mensagens/leitura.server";
import { recursosAbertos } from "~/server/loja/recursos.server";
import { portaoSistema } from "~/server/sistemas/sistemas.server";

const naoAchei = () => data("Conversa não encontrada", { status: 404 });

export async function loader({ request, params }: Route.LoaderArgs) {
  await portaoSistema(request, "mensagens");
  const u = await obterUsuarioLogado(request);
  if (!u) throw redirect("/login?redirect=/mensagens");
  if (params.username) {
    const c = await comecar(u.userId, params.username);
    if (!c) throw naoAchei();
    if ("conversa" in c) throw redirect(`/mensagens/${c.conversa}`);
    return { conversa: null, comeco: c, agora: Date.now() };
  }
  const c = /^[0-9a-f-]{36}$/i.test(params.id ?? "") ? await lerConversa(u.userId, params.id!, undefined, await recursosAbertos(request)) : null;
  if (!c) throw naoAchei();
  return { conversa: c, comeco: null, agora: Date.now() };
}

export default function PaginaConversa({ loaderData: d }: Route.ComponentProps) {
  const contexto = useOutletContext<ContextoMensagens>();
  return <TelaConversa key={d.conversa?.id ?? d.comeco!.pessoa.username} inicial={d.conversa} comeco={d.comeco} contexto={contexto} agoraInicial={d.agora} />;
}
