// Bloqueio (tabela user_blocks): desfaz os follows dos dois lados e corta seguir, interagir, curtir, listas, laços e
// recebidas. Quem foi bloqueado não é avisado.
import { exec, query, tx } from "../db.server";

/** Condição SQL: não há bloqueio, em nenhum sentido, entre `eu` (parâmetro, duas vezes) e a coluna `outro`. */
export const semBloqueio = (outro: string) =>
  `NOT EXISTS (SELECT 1 FROM user_blocks ub WHERE (ub.blocker_id = ? AND ub.blocked_id = ${outro}) OR (ub.blocker_id = ${outro} AND ub.blocked_id = ?))`;

export async function haBloqueio(a: string, b: string): Promise<boolean> {
  const [r] = await query("SELECT 1 AS x FROM user_blocks WHERE (blocker_id = ? AND blocked_id = ?) OR (blocker_id = ? AND blocked_id = ?) LIMIT 1", [a, b, b, a]);
  return Boolean(r);
}

/** Todos com bloqueio em qualquer sentido (para filtrar uma lista que já está na memória). */
export async function bloqueiosDe(userId: string): Promise<Set<string>> {
  const l = await query<{ id: string }>("SELECT blocked_id AS id FROM user_blocks WHERE blocker_id = ? UNION SELECT blocker_id AS id FROM user_blocks WHERE blocked_id = ?", [userId, userId]);
  return new Set(l.map((x) => x.id));
}

export async function bloquear(euId: string, outroId: string): Promise<void> {
  if (euId === outroId) return;
  await tx(async (conn) => {
    await exec("INSERT IGNORE INTO user_blocks (blocker_id, blocked_id) VALUES (?, ?)", [euId, outroId], conn);
    await exec("DELETE FROM user_follows WHERE (follower_id = ? AND following_id = ?) OR (follower_id = ? AND following_id = ?)", [euId, outroId, outroId, euId], conn);
  });
}

export async function desbloquear(euId: string, outroId: string): Promise<void> {
  await exec("DELETE FROM user_blocks WHERE blocker_id = ? AND blocked_id = ?", [euId, outroId]);
}

export type Bloqueado = { nome: string; username: string };

/** Quem a conta bloqueou (para /configuracoes). */
export async function bloqueados(userId: string): Promise<Bloqueado[]> {
  return query<Bloqueado>(
    `SELECT COALESCE(NULLIF(TRIM(p.display_name), ''), p.username) AS nome, p.username FROM user_blocks b
     JOIN profiles p ON p.id = b.blocked_id WHERE b.blocker_id = ? AND p.username IS NOT NULL ORDER BY b.created_at DESC LIMIT 200`,
    [userId],
  );
}
