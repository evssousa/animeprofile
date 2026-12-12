// Nakamas no perfil (docs/plano-quarto-amizades-retorno.md, fatia 8): o dono escolhe até 3 laços no nível máximo para
// mostrar. É dado público do perfil; bloqueio e conta inativa tiram da vitrine na hora.
import { NIVEIS_LACO } from "~/lib/mundo/lacos";
import { exec, json, query } from "../db.server";
import { semBloqueio } from "../social/bloqueio.server";

export const MAX_NAKAMAS = 3;
const NIVEL_NAKAMA = NIVEIS_LACO[NIVEIS_LACO.length - 1].n;

export type Nakama = { nome: string; username: string; retrato: string | null; estrelas: number; recorde: number };

type Linha = { id: string; username: string; display_name: string | null; avatar_url: string | null; face_url: string | null; stars: number; best_streak: number };

/** Todos os Nakamas da conta, os de maior recorde primeiro. */
async function laçosNakama(userId: string): Promise<(Nakama & { id: string })[]> {
  const linhas = await query<Linha>(
    `SELECT u.id, p.username, p.display_name, p.avatar_url, a.face_url, rb.stars, rb.best_streak
     FROM room_bonds rb JOIN users u ON u.id = IF(rb.user_a = ?, rb.user_b, rb.user_a) AND u.status = 'ativo'
     JOIN profiles p ON p.id = u.id AND p.username IS NOT NULL LEFT JOIN avatars a ON a.user_id = u.id
     WHERE (rb.user_a = ? OR rb.user_b = ?) AND rb.level >= ? AND ${semBloqueio("u.id")}
     ORDER BY rb.best_streak DESC, rb.points DESC LIMIT 100`,
    [userId, userId, userId, NIVEL_NAKAMA, userId, userId],
  );
  return linhas.map((l) => ({ id: l.id, username: l.username, nome: l.display_name?.trim() || l.username, retrato: l.face_url ?? l.avatar_url ?? null, estrelas: Number(l.stars), recorde: Number(l.best_streak) }));
}

const semId = ({ nome, username, retrato, estrelas, recorde }: Nakama & { id: string }): Nakama => ({ nome, username, retrato, estrelas, recorde });

async function fixados(userId: string): Promise<string[]> {
  const [p] = await query<{ pinned_bonds: string | null }>("SELECT pinned_bonds FROM profiles WHERE id = ?", [userId]);
  const v = json<unknown>(p?.pinned_bonds ?? null, []);
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, MAX_NAKAMAS) : [];
}

/** O que aparece no perfil, na ordem escolhida. */
export async function nakamasDoPerfil(userId: string): Promise<Nakama[]> {
  const ids = await fixados(userId);
  if (!ids.length) return [];
  const porId = new Map((await laçosNakama(userId)).map((n) => [n.id, n]));
  return ids.flatMap((id) => (porId.has(id) ? [semId(porId.get(id)!)] : []));
}

/** Para a janela "Escolher": os Nakamas e quais estão fixados. */
export async function escolhaDeNakamas(userId: string): Promise<{ todos: Nakama[]; escolhidos: string[] }> {
  const [todos, ids] = await Promise.all([laçosNakama(userId), fixados(userId)]);
  return { todos: todos.map(semId), escolhidos: ids.flatMap((id) => todos.find((t) => t.id === id)?.username ?? []) };
}

export async function fixarNakamas(userId: string, usernames: string[]): Promise<{ ok: true; nakamas: Nakama[] } | { ok: false; erro: string }> {
  const pedidos = [...new Set(usernames.map((u) => u.toLowerCase()))];
  if (pedidos.length > MAX_NAKAMAS) return { ok: false, erro: `Escolha no máximo ${MAX_NAKAMAS}.` };
  const todos = await laçosNakama(userId);
  const ids = pedidos.map((u) => todos.find((t) => t.username.toLowerCase() === u)?.id);
  if (ids.some((id) => !id)) return { ok: false, erro: "Só dá para fixar quem é Nakama com você." };
  await exec("UPDATE profiles SET pinned_bonds = ? WHERE id = ?", [ids.length ? JSON.stringify(ids) : null, userId]);
  return { ok: true, nakamas: await nakamasDoPerfil(userId) };
}
