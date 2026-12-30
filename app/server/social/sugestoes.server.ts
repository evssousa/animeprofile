// As cinco fontes de "Pessoas para conhecer": quem te segue, quem interagiu com você, amigos de amigos, gosto parecido e
// quartos ativos. Ninguém que você já segue, nem bloqueado; fora "te segue", só quem aceita interação de todos.
import { juntarSugestoes, type Sugestao } from "~/lib/social/sugestoes";
import { query } from "../db.server";
import { semBloqueio } from "./bloqueio.server";

type Linha = { id: string; username: string; display_name: string | null; avatar_url: string | null; face_url: string | null; extra: string | number | null };

/**
 * Candidatos de uma fonte. `origem` devolve (id, extra, ordem); os parâmetros dela vêm primeiro. Os filtros comuns ficam aqui.
 */
async function fonte(eu: string, origem: string, params: unknown[], motivo: (extra: string | number | null) => string, soAbertos = true): Promise<Sugestao[]> {
  const linhas = await query<Linha>(
    `SELECT u.id, p.username, p.display_name, p.avatar_url, a.face_url, o.extra
     FROM (${origem}) o
     JOIN users u ON u.id = o.id AND u.status = 'ativo' JOIN profiles p ON p.id = u.id AND p.username IS NOT NULL
     LEFT JOIN avatars a ON a.user_id = u.id
     WHERE u.id <> ? ${soAbertos ? "AND p.interact_privacy = 'todos'" : ""}
       AND NOT EXISTS (SELECT 1 FROM user_follows f WHERE f.follower_id = ? AND f.following_id = u.id)
       AND ${semBloqueio("u.id")}
     ORDER BY o.ordem DESC LIMIT 30`,
    [...params, eu, eu, eu, eu],
  );
  return linhas.map((l) => ({ id: l.id, username: l.username, nome: l.display_name?.trim() || l.username, retrato: l.face_url ?? l.avatar_url ?? null, foto: l.avatar_url ?? l.face_url ?? null, motivo: motivo(l.extra) }));
}

export async function sugestoesPara(eu: string): Promise<Sugestao[]> {
  const mutuos = "SELECT f.following_id AS id FROM user_follows f JOIN user_follows v ON v.follower_id = f.following_id AND v.following_id = f.follower_id WHERE f.follower_id = ?";
  const fontes = await Promise.all([
    fonte(eu, "SELECT follower_id AS id, NULL AS extra, created_at AS ordem FROM user_follows WHERE following_id = ?", [eu], () => "Te segue", false),
    fonte(eu, "SELECT from_user AS id, NULL AS extra, MAX(id) AS ordem FROM room_interactions WHERE to_user = ? AND created_at >= NOW(3) - INTERVAL 14 DAY GROUP BY from_user", [eu], () => "Interagiu com você"),
    fonte(
      eu,
      `SELECT f2.following_id AS id, COUNT(*) AS extra, COUNT(*) AS ordem FROM (${mutuos}) m
       JOIN user_follows f2 ON f2.follower_id = m.id
       JOIN user_follows v2 ON v2.follower_id = f2.following_id AND v2.following_id = m.id
       GROUP BY f2.following_id`,
      [eu],
      (n) => `${Number(n)} ${Number(n) === 1 ? "amigo em comum" : "amigos em comum"}`,
    ),
    fonte(
      eu,
      `SELECT outro.user_id AS id, MIN(outro.title) AS extra, COUNT(*) AS ordem FROM anime_favorites meu
       JOIN anime_favorites outro ON outro.anime_id = meu.anime_id AND outro.user_id <> meu.user_id
       WHERE meu.user_id = ? GROUP BY outro.user_id HAVING COUNT(*) >= 2`,
      [eu],
      (t) => `Também ama ${String(t).slice(0, 40)}`,
    ),
    fonte(
      eu,
      `SELECT pl.user_id AS id, NULL AS extra, MAX(s.last_seen_at) AS ordem FROM places pl
       JOIN sessions s ON s.user_id = pl.user_id AND s.last_seen_at >= UTC_TIMESTAMP(3) - INTERVAL 7 DAY
       WHERE pl.kind = 'quarto' AND pl.visibility = 'publico' AND pl.hidden_at IS NULL AND pl.thumb_url IS NOT NULL GROUP BY pl.user_id`,
      [],
      () => "Quarto ativo",
    ),
  ]);
  return juntarSugestoes(fontes);
}
