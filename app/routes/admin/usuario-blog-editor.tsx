// Prévia "ver como" do editor do blog de um usuário (/admin/users/:id/blog/editor): grava de verdade no post dele (só posts dele).
// docs/plano-blog-usuarios.md, passo 19.
import { data } from "react-router";
import type { Route } from "./+types/usuario-blog-editor";
import { FaixaPrevia } from "~/components/admin/FaixaPrevia";
import { EditorBlog } from "~/components/blog/autor/EditorBlog";
import { adminMeta } from "~/lib/admin-meta";
import { requireAdmin } from "~/server/auth/viewer.server";
import { executarAcaoBlog } from "~/server/blog/autoria-acoes.server";
import { carregarParaEditar } from "~/server/blog/autoria.server";
import { usuarioParaPrevia } from "~/server/mundo/usuario.server";

export const meta = ({ loaderData: d }: Route.MetaArgs) => adminMeta(d ? `Escrever como ${d.alvo.nome} · prévia` : "Prévia do editor do blog");

export async function loader({ request, params }: Route.LoaderArgs) {
  await requireAdmin(request);
  const alvo = await usuarioParaPrevia(params.id);
  if (!alvo) throw data("Usuário não encontrado", { status: 404 });
  const id = new URL(request.url).searchParams.get("id");
  const inicial = id ? await carregarParaEditar(alvo.id, id) : null;
  if (id && !inicial) throw data("Post não encontrado", { status: 404 });
  return { alvo, inicial };
}

export async function action({ request, params }: Route.ActionArgs) {
  await requireAdmin(request);
  const alvo = await usuarioParaPrevia(params.id);
  if (!alvo) throw data("Usuário não encontrado", { status: 404 });
  console.log(`[blog] admin agiu no editor de ${alvo.id}`);
  return Response.json(await executarAcaoBlog(alvo.id, await request.formData()), { headers: { "Cache-Control": "no-store" } });
}

export default function UsuarioBlogEditor({ loaderData: d }: Route.ComponentProps) {
  const base = `/admin/users/${d.alvo.id}`;
  return (
    <div className="flex flex-col gap-4">
      <FaixaPrevia usuario={d.alvo} atual="blog" />
      <EditorBlog key={d.inicial?.id ?? "novo"} username={d.alvo.username} acao={`${base}/blog/editor`} imagemUrl={`/blog/imagem?como=${d.alvo.id}`} voltarHref={`${base}/blog`} editorHref={`${base}/blog/editor`} inicial={d.inicial} />
    </div>
  );
}
