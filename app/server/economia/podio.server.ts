// Pódio do mês na home: as 3 contas com mais XP no mês corrente (Brasília). Só entram contas ativas e liberadas
// (users.released_at preenchido), a mesma regra de aparecer em /u/:username.
import { inicioMes } from "~/lib/economia/regras";
import { query } from "~/server/db.server";

export type PodioItem = { posicao: 1 | 2 | 3; username: string; nome: string; avatar: string | null; xp: number; nivel: number };

export async function podioDoMes(agora = new Date()): Promise<PodioItem[]> {
  const rows = await query<{ username: string; nome: string | null; avatar: string | null; face: string | null; xp: number; level: number }>(
    `SELECT p.username, p.display_name AS nome, p.avatar_url AS avatar, a.face_url AS face, w.monthly_xp AS xp, w.level
       FROM wallets w JOIN users u ON u.id = w.user_id JOIN profiles p ON p.id = w.user_id LEFT JOIN avatars a ON a.user_id = w.user_id
      WHERE u.status = 'ativo' AND u.released_at IS NOT NULL AND p.username IS NOT NULL
        AND w.monthly_period_start = ? AND w.monthly_xp > 0
      ORDER BY w.monthly_xp DESC, w.user_id LIMIT 3`,
    [inicioMes(agora)],
  );
  return rows.map((r, i) => ({ posicao: (i + 1) as 1 | 2 | 3, username: r.username, nome: r.nome || r.username, avatar: r.avatar ?? r.face, xp: Number(r.xp), nivel: Number(r.level) }));
}
