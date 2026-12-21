// Editor de matéria do painel (/admin/posts/novo e /admin/posts/:id). A tela é a mesma do autor no site (EditorMateria).
import { data, Form, useNavigation } from "react-router";
import { Clapperboard, GalleryHorizontalEnd } from "lucide-react";
import type { Route } from "./+types/posts-editar";
import { EditorMateria } from "~/components/admin/EditorMateria";
import { Botao } from "~/components/admin/ui";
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
  const { post } = loaderData;
  const acao = useNavigation().formAction;
  const criando = acao?.startsWith("/admin/videos");
  const carrossel = acao?.startsWith("/admin/instagram");
  return (
    <>
      {post?.status === "published" && (
        <div className="mb-4 flex flex-wrap justify-end gap-2">
          {/* Artigo é evergreen: pode virar carrossel a qualquer hora (precisa de 3 subtítulos H2; o painel avisa se faltar). */}
          {post.tipo === "article" && (
            <Form method="post" action="/admin/instagram">
              <input type="hidden" name="intent" value="carrossel" />
              <input type="hidden" name="post" value={post.id} />
              <Botao type="submit" icone={GalleryHorizontalEnd} ocupado={carrossel} disabled={!!acao}>Fazer carrossel do Instagram</Botao>
            </Form>
          )}
          <Form method="post" action="/admin/videos">
            <input type="hidden" name="intent" value="criar" />
            <input type="hidden" name="post" value={post.id} />
            <Botao type="submit" icone={Clapperboard} ocupado={criando} disabled={!!acao}>Fazer vídeo desta matéria</Botao>
          </Form>
        </div>
      )}
      <EditorMateria post={post} versoes={loaderData.versoes} opcoes={loaderData.opcoes} />
    </>
  );
}
