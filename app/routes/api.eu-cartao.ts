// Modelos do cartão para compartilhar que quem está logado comprou (o "simples" é de todos). Só existe com a Loja e o recurso
// `p-cartao` abertos para a pessoa. Sem cache.
import type { Route } from "./+types/api.eu-cartao";
import { ehModeloCartao } from "~/lib/visual-registro";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";
import { query } from "~/server/db.server";
import { recursosAbertos } from "~/server/loja/recursos.server";

const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };

export async function loader({ request }: Route.LoaderArgs) {
  if (!(await recursosAbertos(request)).has("cartao")) return Response.json({ aberto: false }, { status: 404, headers });
  const u = await obterUsuarioLogado(request);
  if (!u) return Response.json({ aberto: true, logado: false, modelos: ["simples"] }, { headers });
  const linhas = await query<{ value: string }>(
    `SELECT i.value FROM user_cosmetics c JOIN cosmetic_items i ON i.kind = c.kind AND i.id = c.item_id WHERE c.user_id = ? AND c.kind = 'cartao' ORDER BY i.sort_order`,
    [u.userId],
  );
  return Response.json({ aberto: true, logado: true, modelos: ["simples", ...linhas.map((l) => l.value).filter(ehModeloCartao)] }, { headers });
}
