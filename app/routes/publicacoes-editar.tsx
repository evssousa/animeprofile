// Editor do autor (/publicacoes/novo e /publicacoes/:id): o mesmo do painel, só com as matérias da conta logada e assinado por ela.
import { data } from "react-router";
import type { Route } from "./+types/publicacoes-editar";
import { EditorMateria } from "~/components/admin/EditorMateria";
import { Pagina } from "~/components/layout/Pagina";
import { acaoDoEditor } from "~/server/admin/posts-acoes.server";
import { carregarPost, opcoesEditor } from "~/server/admin/posts-edit.server";
import { requireAutor } from "~/server/auth/viewer.server";

export const meta = () => [{ title: "Escrever publicação | Anime Profile" }, { name: "robots", content: "noindex, nofollow" }];

export async function loader({ request, params }: Route.LoaderArgs) {
  const v = await requireAutor(request);
  const r = params.id ? await carregarPost(params.id, v.id) : null;
  if (params.id && !r) throw data("Publicação não encontrada", { status: 404 });
  const opcoes = { ...(await opcoesEditor()), autores: [] };
  const tipoInicial = new URL(request.url).searchParams.get("tipo") === "article" ? ("article" as const) : ("news" as const);
  return { post: r?.post ?? null, versoes: r?.versoes ?? [], opcoes, nome: v.nome, tipoInicial };
}

export async function action({ request }: Route.ActionArgs) {
  const v = await requireAutor(request);
  return acaoDoEditor(await request.formData(), v.id);
}

export default function EditarPublicacao({ loaderData: d }: Route.ComponentProps) {
  return (
    <Pagina>
      <EditorMateria post={d.post} versoes={d.versoes} opcoes={d.opcoes} base="/publicacoes" autor={{ nome: d.nome }} tipoInicial={d.tipoInicial} />
    </Pagina>
  );
}
