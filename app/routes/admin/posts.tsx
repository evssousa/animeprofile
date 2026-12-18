// Posts (/admin/posts): lista paginada no servidor, com abas de status, filtros na URL e exclusão de rascunhos.
// O editor fica em /admin/posts/novo e /admin/posts/:id (posts-editar.tsx). A tela é a mesma de /publicacoes (TelaPosts).
import type { Route } from "./+types/posts";
import { TelaPosts } from "~/components/admin/TelaPosts";
import { adminMeta } from "~/lib/admin-meta";
import { acaoDaLista } from "~/server/admin/posts-acoes.server";
import { lerFiltros, listarPosts } from "~/server/admin/posts.server";
import { requireAdmin } from "~/server/auth/viewer.server";

export const meta = () => adminMeta("Posts");

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  const filtros = lerFiltros(new URL(request.url).searchParams);
  try {
    return { erro: false as const, filtros, lista: await listarPosts(filtros) };
  } catch (e) {
    console.error(`[posts] não consegui listar: ${String((e as Error)?.message ?? e).slice(0, 120)}`);
    return { erro: true as const };
  }
}

export async function action({ request }: Route.ActionArgs) {
  await requireAdmin(request);
  return acaoDaLista(await request.formData());
}

export default function Posts({ loaderData, actionData }: Route.ComponentProps) {
  return <TelaPosts dados={loaderData} resposta={actionData} />;
}
