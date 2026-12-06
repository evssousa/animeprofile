// Usuário logado (conta da tabela users), lido da sessão do banco. O admin das variáveis ADMIN_* não é usuário.
import { data } from "react-router";
import { sameOrigin } from "../http.server";
import { hasDatabase } from "../db.server";
import { lerSessao } from "./sessao.server";

export type UsuarioLogado = { userId: string; nome: string; username: string | null };

export async function obterUsuarioLogado(request: Request): Promise<UsuarioLogado | null> {
  if (!hasDatabase()) return null;
  try {
    const s = await lerSessao(request);
    return s ? { userId: s.userId, nome: s.nome, username: s.username } : null;
  } catch {
    return null;
  }
}

/** Exige um usuário logado (403 sem ele). Em ações, confere também a origem. */
export async function exigirUsuario(request: Request): Promise<UsuarioLogado> {
  const u = await obterUsuarioLogado(request);
  if (!u) throw data("Login fechado", { status: 403 });
  if (request.method !== "GET" && !sameOrigin(request)) throw new Response("Origem inválida", { status: 403 });
  return u;
}
