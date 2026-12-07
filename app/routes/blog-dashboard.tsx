// "Meu blog" (/blog/dashboard): números e posts do autor logado. Com o login fechado, mostra o "volta em breve" (como /quarto); o admin
// testa pela prévia /admin/users/:id/blog. Sempre noindex e sem cache (server-app.js). docs/plano-blog-usuarios.md, passo 17.
import type { Route } from "./+types/blog-dashboard";
import { MeuBlog } from "~/components/blog/autor/MeuBlog";
import { Fechado } from "~/components/mundo/usuario/Fechado";
import { exigirUsuario, obterUsuarioLogado } from "~/server/auth/usuario.server";
import { getViewer, hasRole } from "~/server/auth/viewer.server";
import { executarAcaoBlog } from "~/server/blog/autoria-acoes.server";
import { meusPosts, numerosDoAutor, type AbaBlog } from "~/server/blog/autoria.server";
import { portaoSistema } from "~/server/sistemas/sistemas.server";

export const meta = () => [{ title: "Meu blog | Anime Profile" }, { name: "robots", content: "noindex, nofollow" }];

export async function loader({ request }: Route.LoaderArgs) {
  await portaoSistema(request, "blog");
  const u = await obterUsuarioLogado(request);
  if (!u) return { fechado: true as const, admin: hasRole(await getViewer(request), "admin") };
  const a = new URL(request.url).searchParams.get("aba");
  const aba: AbaBlog = a === "rascunhos" || a === "escondidos" ? a : "publicados";
  const agora = new Date();
  const [numeros, posts] = await Promise.all([numerosDoAutor(u.userId, agora), meusPosts(u.userId, aba)]);
  return { fechado: false as const, username: u.username, numeros, aba, posts, agora: agora.toISOString() };
}

export async function action({ request }: Route.ActionArgs) {
  await portaoSistema(request, "blog");
  const u = await exigirUsuario(request);
  return Response.json(await executarAcaoBlog(u.userId, await request.formData()), { headers: { "Cache-Control": "no-store" } });
}

export default function BlogDashboard({ loaderData: d }: Route.ComponentProps) {
  if (d.fechado) return <Fechado label="Meu blog" admin={d.admin} />;
  return <MeuBlog username={d.username} numeros={d.numeros} aba={d.aba} posts={d.posts} baseHref="/blog/dashboard" editorHref="/blog/editor" acao="/blog/dashboard" agora={d.agora} />;
}
