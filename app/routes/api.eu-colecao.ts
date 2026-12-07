// A coleção de figurinhas de quem está logado (GET /api/eu/colecao): { logado, figurinhas: { <id>: <quantas> } }.
// A página do álbum é igual para todos (cache da CDN); o navegador pergunta aqui só quando há o marcador de sessão.
import type { Route } from "./+types/api.eu-colecao";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";
import { query } from "~/server/db.server";
import { lerConfig } from "~/server/economia/config.server";
import { exigirSistemaApi } from "~/server/sistemas/sistemas.server";

export async function loader({ request }: Route.LoaderArgs) {
  await exigirSistemaApi(request, "figurinhas");
  const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };
  const u = await obterUsuarioLogado(request);
  if (!u) return Response.json({ logado: false, figurinhas: {}, detalhes: {}, favoritas: [] }, { headers });
  const rows = await query<{ sticker_id: string; count: number; stars: number; fragments: number; favorite: number }>("SELECT sticker_id, count, stars, fragments, favorite FROM user_stickers WHERE user_id = ? AND count > 0", [u.userId]);
  const cfg = await lerConfig().catch(() => null);
  const evolucao = cfg ? [1, 2, 3, 4, 5].map((n) => cfg[`evolucao.custo_${n}`]) : [3, 10, 25, 50, 100];
  return Response.json({ logado: true, evolucao, favoritas: rows.filter((r) => r.favorite).map((r) => r.sticker_id), figurinhas: Object.fromEntries(rows.map((r) => [r.sticker_id, Number(r.count)])), detalhes: Object.fromEntries(rows.filter((r) => Number(r.stars) > 0 || Number(r.fragments) > 0).map((r) => [r.sticker_id, { estrelas: Number(r.stars), fragmentos: Number(r.fragments) }])) }, { headers });
}
