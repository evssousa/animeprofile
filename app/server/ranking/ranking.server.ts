// Ranking (docs/plano-ranking.md): Top 100 por XP, check-in ou poder da coleção, e a posição de quem vê.
// Uma subconsulta dá (user_id, valor) por métrica e período; os filtros de quem pode aparecer ficam num lugar só.
import { inicioPeriodo, ontemLogico, TOP, type Filtros } from "~/lib/ranking";
import { guardar, lido } from "../cache.server";
import { query } from "../db.server";
import { lerConfig } from "../economia/config.server";
import { PODER_SQL } from "../stickers/stickers.server";

export type LinhaRanking = { id: string; username: string; nome: string; avatar: string | null; nivel: number; valor: number; posicao: number };
export type MinhaPosicao = { posicao: number | null; valor: number | null; total: number; acima: { nome: string; username: string; valor: number } | null; corteTop: number | null };

/** Subconsulta (user_id, valor) da métrica e do período, com os parâmetros dela. */
function valores(f: Filtros, agora: Date, hora: number): { sql: string; params: unknown[] } {
  const ini = inicioPeriodo(f.periodo, agora, hora);
  if (f.metrica === "colecao") {
    return { sql: `SELECT us.user_id, SUM(${PODER_SQL}) AS valor FROM user_stickers us JOIN sticker_catalog c ON c.id = us.sticker_id WHERE us.count > 0 GROUP BY us.user_id`, params: [] };
  }
  if (f.metrica === "checkin") {
    return ini
      ? { sql: "SELECT user_id, COUNT(*) AS valor FROM check_ins WHERE check_in_date >= ? GROUP BY user_id", params: [ini.dia] }
      : { sql: "SELECT user_id, streak_days AS valor FROM wallets WHERE last_check_in >= ?", params: [ontemLogico(agora, hora)] };
  }
  return ini
    ? { sql: "SELECT user_id, SUM(delta) AS valor FROM wallet_ledger WHERE currency = 'xp' AND delta > 0 AND source <> 'admin' AND created_at >= ? GROUP BY user_id", params: [ini.utc] }
    : { sql: "SELECT user_id, xp AS valor FROM wallets", params: [] };
}

/** Quem pode aparecer: conta ativa, com @, sem banimento nem exclusão pedida, valor > 0; no "Quem eu sigo", eu e quem eu sigo. */
function base(f: Filtros, agora: Date, hora: number, eu: string | null): { sql: string; params: unknown[] } {
  const v = valores(f, agora, hora);
  const seguindo = f.escopo === "seguindo" && eu;
  return {
    sql: `SELECT v.user_id, CAST(v.valor AS SIGNED) AS valor, p.username, p.display_name, p.avatar_url, a.face_url, w.level
            FROM (${v.sql}) v
            JOIN users u ON u.id = v.user_id AND u.status = 'ativo' AND u.deletion_requested_at IS NULL
            JOIN profiles p ON p.id = v.user_id AND p.username IS NOT NULL AND (p.banned_until IS NULL OR p.banned_until < UTC_TIMESTAMP(3))
            LEFT JOIN avatars a ON a.user_id = v.user_id
            LEFT JOIN wallets w ON w.user_id = v.user_id
           WHERE v.valor > 0 ${seguindo ? "AND (v.user_id = ? OR v.user_id IN (SELECT following_id FROM user_follows WHERE follower_id = ?))" : ""}`,
    params: seguindo ? [...v.params, eu, eu] : v.params,
  };
}

type Bruta = { user_id: string; valor: number | string; username: string; display_name: string | null; avatar_url: string | null; face_url: string | null; level: number | null };

/** Posição com empate (1, 2, 2, 4): quem tem o mesmo valor fica na mesma posição. */
export function comPosicoes(linhas: { valor: number }[]): number[] {
  return linhas.map((l, i) => (i > 0 && linhas[i - 1].valor === l.valor ? -1 : i + 1)).reduce<number[]>((acc, p, i) => [...acc, p === -1 ? acc[i - 1] : p], []);
}

async function hora() {
  return (await lerConfig())["checkin.virada_hora"];
}

/** Top 100. "Todos" fica 60 s em cache por combinação; "Quem eu sigo" é de cada um e vem sempre do banco. */
export async function topRanking(f: Filtros, eu: string | null, agora = new Date()): Promise<LinhaRanking[]> {
  const chave = `ranking:${f.metrica}:${f.periodo}`;
  if (f.escopo === "todos") {
    const c = lido<LinhaRanking[]>(chave);
    if (c) return c;
  }
  const b = base(f, agora, await hora(), eu);
  const rows = await query<Bruta>(`SELECT * FROM (${b.sql}) r ORDER BY r.valor DESC, r.username ASC LIMIT ${TOP}`, b.params);
  const valoresN = rows.map((r) => ({ valor: Number(r.valor) }));
  const pos = comPosicoes(valoresN);
  const out = rows.map((r, i) => ({ id: r.user_id, username: r.username, nome: r.display_name?.trim() || r.username, avatar: r.avatar_url ?? r.face_url ?? null, nivel: Number(r.level ?? 1), valor: valoresN[i].valor, posicao: pos[i] }));
  if (f.escopo === "todos") guardar(chave, 60_000, out);
  return out;
}

/** A posição de quem vê (também fora do Top 100), quem está logo acima e o valor do 100º lugar. */
export async function minhaPosicao(f: Filtros, eu: string, agora = new Date()): Promise<MinhaPosicao> {
  const b = base(f, agora, await hora(), eu);
  const [r] = await query<{ total: number; meu: number | string | null; acima_valor: number | string | null; acima_user: string | null; acima_nome: string | null; corte: number | string | null; maiores: number | null }>(
    `WITH b AS (${b.sql})
     SELECT (SELECT COUNT(*) FROM b) AS total,
            (SELECT valor FROM b WHERE user_id = ?) AS meu,
            (SELECT COUNT(*) FROM b WHERE valor > (SELECT valor FROM b WHERE user_id = ?)) AS maiores,
            (SELECT valor FROM b WHERE valor > (SELECT valor FROM b WHERE user_id = ?) ORDER BY valor ASC, username DESC LIMIT 1) AS acima_valor,
            (SELECT username FROM b WHERE valor > (SELECT valor FROM b WHERE user_id = ?) ORDER BY valor ASC, username DESC LIMIT 1) AS acima_user,
            (SELECT COALESCE(NULLIF(TRIM(display_name), ''), username) FROM b WHERE valor > (SELECT valor FROM b WHERE user_id = ?) ORDER BY valor ASC, username DESC LIMIT 1) AS acima_nome,
            (SELECT valor FROM b ORDER BY valor DESC LIMIT 1 OFFSET ${TOP - 1}) AS corte`,
    [...b.params, eu, eu, eu, eu, eu],
  );
  const meu = r?.meu == null ? null : Number(r.meu);
  return {
    total: Number(r?.total ?? 0),
    valor: meu,
    posicao: meu == null ? null : Number(r.maiores ?? 0) + 1,
    acima: meu != null && r.acima_user && r.acima_valor != null ? { username: r.acima_user, nome: r.acima_nome ?? r.acima_user, valor: Number(r.acima_valor) } : null,
    corteTop: r?.corte == null ? null : Number(r.corte),
  };
}
