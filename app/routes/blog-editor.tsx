// Editor do blog (/blog/editor e /blog/editor?id=<post>): só o autor logado e só os posts dele. Com o login fechado, mostra o
// "volta em breve"; o admin testa pela prévia /admin/users/:id/blog/editor. Sempre noindex e sem cache. docs/plano-blog-usuarios.md, passo 17.
import { data } from "react-router";
import type { Route } from "./+types/blog-editor";
import { EditorBlog } from "~/components/blog/autor/EditorBlog";
import { Fechado } from "~/components/mundo/usuario/Fechado";
import { exigirUsuario, obterUsuarioLogado } from "~/server/auth/usuario.server";
import { getViewer, hasRole } from "~/server/auth/viewer.server";
import { executarAcaoBlog } from "~/server/blog/autoria-acoes.server";
import { carregarParaEditar } from "~/server/blog/autoria.server";
import { portaoSistema } from "~/server/sistemas/sistemas.server";

export const meta = () => [{ title: "Escrever | Anime Profile" }, { name: "robots", content: "noindex, nofollow" }];

export async function loader({ request }: Route.LoaderArgs) {
  await portaoSistema(request, "blog");
  const u = await obterUsuarioLogado(request);
  if (!u) return { fechado: true as const, admin: hasRole(await getViewer(request), "admin") };
  const id = new URL(request.url).searchParams.get("id");
  const inicial = id ? await carregarParaEditar(u.userId, id) : null;
  if (id && !inicial) throw data("Post não encontrado", { status: 404 });
  return { fechado: false as const, username: u.username, inicial };
}

export async function action({ request }: Route.ActionArgs) {
  await portaoSistema(request, "blog");
  const u = await exigirUsuario(request);
  return Response.json(await executarAcaoBlog(u.userId, await request.formData()), { headers: { "Cache-Control": "no-store" } });
}

export default function BlogEditor({ loaderData: d }: Route.ComponentProps) {
  if (d.fechado) return <Fechado label="Escrever no blog" admin={d.admin} />;
  return <EditorBlog key={d.inicial?.id ?? "novo"} username={d.username} acao="/blog/editor" imagemUrl="/blog/imagem" voltarHref="/blog/dashboard" editorHref="/blog/editor" inicial={d.inicial} />;
}
