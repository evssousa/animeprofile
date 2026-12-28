// "Meu blog" (/blog/dashboard): números e posts do autor logado. Sem login, convida a criar conta; o admin
// testa pela prévia /admin/users/:id/blog. Sempre noindex e sem cache (server-app.js). docs/plano-blog-usuarios.md, passo 17.
import type { Route } from "./+types/blog-dashboard";
import { MeuBlog } from "~/components/blog/autor/MeuBlog";
import { EntrarParaEscrever } from "~/components/blog/Partes";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";
import { getViewer, hasRole } from "~/server/auth/viewer.server";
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

export default function BlogDashboard({ loaderData: d }: Route.ComponentProps) {
  if (d.fechado) return <EntrarParaEscrever volta="/blog/dashboard" admin={d.admin} />;
  return <MeuBlog username={d.username} numeros={d.numeros} aba={d.aba} posts={d.posts} baseHref="/blog/dashboard" editorHref="/blog/editor" acao="/blog/acao" agora={d.agora} />;
}
