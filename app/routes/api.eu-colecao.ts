// A coleção de figurinhas de quem está logado (GET /api/eu/colecao): { logado, figurinhas: { <id>: <quantas> } }.
// A página do álbum é igual para todos (cache da CDN); o navegador pergunta aqui só quando há o marcador de sessão.
import type { Route } from "./+types/api.eu-colecao";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";
import { query } from "~/server/db.server";
import { PODER_SQL } from "~/server/stickers/stickers.server";
import { precosVenda } from "~/lib/economia/venda";
import { repetidasLivres } from "~/server/stickers/pacotes.server";
import { lerConfig } from "~/server/economia/config.server";
import { exigirSistemaApi } from "~/server/sistemas/sistemas.server";

export async function loader({ request }: Route.LoaderArgs) {
  await exigirSistemaApi(request, "figurinhas");
  const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };
  const u = await obterUsuarioLogado(request);
  if (!u) return Response.json({ logado: false, figurinhas: {}, detalhes: {}, favoritas: [] }, { headers });
  const rows = await query<{ sticker_id: string; count: number; stars: number; fragments: number; favorite: number }>("SELECT sticker_id, count, stars, fragments, favorite FROM user_stickers WHERE user_id = ? AND count > 0", [u.userId]);
  // Quantas figurinhas diferentes de cada álbum a pessoa tem (o cartão de álbum mostra "Faltam N" e o progresso).
  const porAlbum = await query<{ album_id: string; n: number }>("SELECT c.album_id, COUNT(*) AS n FROM user_stickers us JOIN sticker_catalog c ON c.id = us.sticker_id WHERE us.user_id = ? AND us.count > 0 GROUP BY c.album_id", [u.userId]);
  const recentes = await query<{ id: string; name: string | null; rarity: string; thumb: string | null }>("SELECT c.id, c.name, c.rarity, COALESCE(c.thumb_url, c.image_url) AS thumb FROM user_stickers us JOIN sticker_catalog c ON c.id = us.sticker_id WHERE us.user_id = ? AND us.count > 0 ORDER BY us.updated_at DESC LIMIT 10", [u.userId]);
  const [pw] = await query<{ poder: number }>(`SELECT COALESCE(SUM(${PODER_SQL}), 0) AS poder FROM user_stickers us JOIN sticker_catalog c ON c.id = us.sticker_id WHERE us.user_id = ? AND us.count > 0`, [u.userId]);
  const cfg = await lerConfig().catch(() => null);
  const evolucao = cfg ? [1, 2, 3, 4, 5].map((n) => cfg[`evolucao.custo_${n}`]) : [3, 10, 25, 50, 100];
  const venda = cfg ? { precos: precosVenda(cfg), livres: await repetidasLivres(u.userId) } : null;
  return Response.json({ logado: true, evolucao, venda, poder: Number(pw?.poder ?? 0), recentes, albuns: Object.fromEntries(porAlbum.map((r) => [r.album_id, Number(r.n)])), favoritas: rows.filter((r) => r.favorite).map((r) => r.sticker_id), figurinhas: Object.fromEntries(rows.map((r) => [r.sticker_id, Number(r.count)])), detalhes: Object.fromEntries(rows.filter((r) => Number(r.stars) > 0 || Number(r.fragments) > 0).map((r) => [r.sticker_id, { estrelas: Number(r.stars), fragmentos: Number(r.fragments) }])) }, { headers });
}
