// Quem está logado. O admin das variáveis de ambiente vem primeiro; depois a sessão de uma conta do banco
// (só se a abertura do login permitir; ver abertura.server.ts). Contas do banco só ganham o papel de autor;
// admin e moderador de `user_roles` não valem por aqui (o painel exige a sessão do administrador).
import { data, redirect } from "react-router";
import { isAdmin } from "../admin/auth.server";
import type { Papel } from "~/lib/papeis";
import { sameOrigin } from "../http.server";
import { hasDatabase } from "../db.server";
import { contaDoAdmin } from "./conta-admin.server";
import { lerSessao } from "./sessao.server";

export type { Papel };
export type Viewer = { id: string; nome: string; inicial: string; papeis: Papel[]; username?: string | null; avatar?: string | null };

export async function getViewer(request: Request): Promise<Viewer | null> {
  if (await isAdmin(request)) {
    // Com banco, o admin é também uma conta de verdade (perfil, carteira, coleção); sem banco, só o painel.
    const a = await contaDoAdmin();
    if (a) return { id: a.userId, nome: a.nome, inicial: (a.nome.trim()[0] ?? "A").toUpperCase(), papeis: ["admin"], username: a.username, avatar: a.avatar };
    return { id: "admin", nome: "Administrador", inicial: "A", papeis: ["admin"] };
  }
  if (!hasDatabase()) return null;
  try {
    const s = await lerSessao(request);
    if (s) return { id: s.userId, nome: s.nome, inicial: (s.nome.trim()[0] ?? "O").toUpperCase(), papeis: s.autor ? ["author"] : [], username: s.username, avatar: s.avatar };
  } catch (e) {
    console.error(`[sessao] leitura falhou: ${String((e as Error)?.message ?? e).slice(0, 120)}`);
  }
  return null;
}

export const hasRole = (v: Viewer | null | undefined, papel: Papel) => !!v?.papeis.includes(papel);

/** Exige o papel admin; sem ele, manda para o login. Em ações (POST), confere também a origem. */
export async function requireAdmin(request: Request): Promise<Viewer> {
  const viewer = await getViewer(request);
  if (!hasRole(viewer, "admin")) throw redirect("/login?redirect=/admin");
  if (request.method !== "GET" && !sameOrigin(request)) throw new Response("Origem inválida", { status: 403 });
  return viewer!;
}

/** Exige autor ou admin (/publicacoes). Sem login, manda entrar; logado sem o papel, 404 (a página "não existe" para a conta). */
export async function requireAutor(request: Request): Promise<Viewer> {
  const viewer = await getViewer(request);
  if (!viewer) throw redirect("/login?redirect=/publicacoes");
  if (!hasRole(viewer, "author") && !hasRole(viewer, "admin")) throw data("Não encontrado", { status: 404 });
  if (request.method !== "GET" && !sameOrigin(request)) throw new Response("Origem inválida", { status: 403 });
  return viewer;
}

/** Rotas de apoio do editor, servidas em /admin/posts/... (admin) e /publicacoes/... (autor). `dono` só vem no segundo caso. */
export async function requireEditor(request: Request): Promise<{ dono?: string }> {
  if (new URL(request.url).pathname.startsWith("/publicacoes/")) return { dono: (await requireAutor(request)).id };
  await requireAdmin(request);
  return {};
}
