// Prévia "ver como" do Meu blog de um usuário (/admin/users/:id/blog): a mesma tela que ele vai usar, gravando de verdade nos posts dele.
// O usuário vem só da URL. docs/plano-blog-usuarios.md, passo 19.
import { data } from "react-router";
import type { Route } from "./+types/usuario-blog";
import { FaixaPrevia } from "~/components/admin/FaixaPrevia";
import { MeuBlog } from "~/components/blog/autor/MeuBlog";
import { adminMeta } from "~/lib/admin-meta";
import { requireAdmin } from "~/server/auth/viewer.server";
import { executarAcaoBlog } from "~/server/blog/autoria-acoes.server";
import { meusPosts, numerosDoAutor, type AbaBlog } from "~/server/blog/autoria.server";
import { usuarioParaPrevia } from "~/server/mundo/usuario.server";

export const meta = ({ loaderData: d }: Route.MetaArgs) => adminMeta(d ? `Blog de ${d.alvo.nome} · prévia` : "Prévia do blog");

export async function loader({ request, params }: Route.LoaderArgs) {
  await requireAdmin(request);
  const alvo = await usuarioParaPrevia(params.id);
  if (!alvo) throw data("Usuário não encontrado", { status: 404 });
  const a = new URL(request.url).searchParams.get("aba");
  const aba: AbaBlog = a === "rascunhos" || a === "escondidos" ? a : "publicados";
  const agora = new Date();
  const [numeros, posts] = await Promise.all([numerosDoAutor(alvo.id, agora), meusPosts(alvo.id, aba)]);
  return { alvo, numeros, aba, posts, agora: agora.toISOString() };
}

export async function action({ request, params }: Route.ActionArgs) {
  await requireAdmin(request);
  const alvo = await usuarioParaPrevia(params.id);
  if (!alvo) throw data("Usuário não encontrado", { status: 404 });
  console.log(`[blog] admin agiu no blog de ${alvo.id}`);
  return Response.json(await executarAcaoBlog(alvo.id, await request.formData()), { headers: { "Cache-Control": "no-store" } });
}

export default function UsuarioBlog({ loaderData: d }: Route.ComponentProps) {
  const base = `/admin/users/${d.alvo.id}`;
  return (
    <div className="flex flex-col gap-4">
      <FaixaPrevia usuario={d.alvo} atual="blog" />
      <MeuBlog username={d.alvo.username} numeros={d.numeros} aba={d.aba} posts={d.posts} baseHref={`${base}/blog`} editorHref={`${base}/blog/editor`} acao={`${base}/blog`} agora={d.agora} />
    </div>
  );
}
