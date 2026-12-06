// A coleção de figurinhas de quem está logado (GET /api/eu/colecao): { logado, figurinhas: { <id>: <quantas> } }.
// A página do álbum é igual para todos (cache da CDN); o navegador pergunta aqui só quando há o marcador de sessão.
import type { Route } from "./+types/api.eu-colecao";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";
import { query } from "~/server/db.server";

export async function loader({ request }: Route.LoaderArgs) {
  const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };
  const u = await obterUsuarioLogado(request);
  if (!u) return Response.json({ logado: false, figurinhas: {} }, { headers });
  const rows = await query<{ sticker_id: string; count: number }>("SELECT sticker_id, count FROM user_stickers WHERE user_id = ? AND count > 0", [u.userId]);
  return Response.json({ logado: true, figurinhas: Object.fromEntries(rows.map((r) => [r.sticker_id, Number(r.count)])) }, { headers });
}
