// Ações de quem escreve no Blog (POST /blog/acao): salvar, publicar, voltar para rascunho e apagar, pelo editor e pelo "Meu blog".
// Rota sem página de propósito: rota com componente responde o HTML da tela, e o editor precisa do JSON. Usuário logado, ou admin em
// prévia com ?como=<userId>.
import { data } from "react-router";
import type { Route } from "./+types/blog-acao";
import { exigirUsuario } from "~/server/auth/usuario.server";
import { requireAdmin } from "~/server/auth/viewer.server";
import { executarAcaoBlog } from "~/server/blog/autoria-acoes.server";
import { sameOrigin } from "~/server/http.server";
import { usuarioParaPrevia } from "~/server/mundo/usuario.server";
import { exigirSistemaApi } from "~/server/sistemas/sistemas.server";

export async function action({ request }: Route.ActionArgs) {
  const como = new URL(request.url).searchParams.get("como");
  let userId: string;
  if (como) {
    await requireAdmin(request);
    if (!sameOrigin(request)) throw new Response("Origem inválida", { status: 403 });
    const alvo = await usuarioParaPrevia(como);
    if (!alvo) throw data("Usuário não encontrado", { status: 404 });
    console.log(`[blog] admin agiu no blog de ${alvo.id}`);
    userId = alvo.id;
  } else {
    await exigirSistemaApi(request, "blog");
    userId = (await exigirUsuario(request)).userId;
  }
  return Response.json(await executarAcaoBlog(userId, await request.formData()), { headers: { "Cache-Control": "no-store" } });
}

export const loader = () => new Response("Método não permitido", { status: 405 });
