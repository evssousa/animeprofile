// Usuário logado (conta da tabela users). Parte B (B2) das contas: ler a sessão do banco. Até lá ninguém entra como
// usuário; o admin das variáveis ADMIN_* não é usuário. docs/plano-quarto-otaku.md, entrega 5, passo 85.
import { data } from "react-router";
import { sameOrigin } from "../http.server";

export type UsuarioLogado = { userId: string; nome: string; username: string | null };

export async function obterUsuarioLogado(_request: Request): Promise<UsuarioLogado | null> {
  return null;
}

/** Exige um usuário logado (403 sem ele). Em ações, confere também a origem. */
export async function exigirUsuario(request: Request): Promise<UsuarioLogado> {
  const u = await obterUsuarioLogado(request);
  if (!u) throw data("Login fechado", { status: 403 });
  if (request.method !== "GET" && !sameOrigin(request)) throw new Response("Origem inválida", { status: 403 });
  return u;
}
