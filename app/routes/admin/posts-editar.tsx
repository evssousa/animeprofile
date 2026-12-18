// Editor de matéria do painel (/admin/posts/novo e /admin/posts/:id). A tela é a mesma do autor no site (EditorMateria).
import { data } from "react-router";
import type { Route } from "./+types/posts-editar";
import { EditorMateria } from "~/components/admin/EditorMateria";
import { adminMeta } from "~/lib/admin-meta";
import { acaoDoEditor } from "~/server/admin/posts-acoes.server";
import { carregarPost, opcoesEditor } from "~/server/admin/posts-edit.server";
import { requireAdmin } from "~/server/auth/viewer.server";

export const meta = () => adminMeta("Editar post");

export async function loader({ request, params }: Route.LoaderArgs) {
  await requireAdmin(request);
  const opcoes = await opcoesEditor();
  if (!params.id) return { post: null, versoes: [], opcoes };
  const r = await carregarPost(params.id);
  if (!r) throw data("Post não encontrado", { status: 404 });
  return { post: r.post, versoes: r.versoes, opcoes };
}

export async function action({ request }: Route.ActionArgs) {
  await requireAdmin(request);
  return acaoDoEditor(await request.formData());
}

export default function EditarPost({ loaderData }: Route.ComponentProps) {
  return <EditorMateria post={loaderData.post} versoes={loaderData.versoes} opcoes={loaderData.opcoes} />;
}
