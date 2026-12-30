// "Pessoas para conhecer" (docs/plano-pessoas.md): quem combina e quem acabou de chegar. Só com conta; a página inicial é igual para
// todos e pergunta aqui no navegador. GET /api/eu/pessoas
import type { Route } from "./+types/api.eu-pessoas";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";
import { recursosAbertos } from "~/server/loja/recursos.server";
import { exigirSistemaApi } from "~/server/sistemas/sistemas.server";
import { pessoasParaConhecer } from "~/server/social/chegada.server";

const HEADERS = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };

export async function loader({ request }: Route.LoaderArgs) {
  await exigirSistemaApi(request, "amigos");
  const u = await obterUsuarioLogado(request);
  if (!u) return Response.json({ combinam: [], novos: [] }, { headers: HEADERS });
  return Response.json(await pessoasParaConhecer(u.userId, await recursosAbertos(request)), { headers: HEADERS });
}
