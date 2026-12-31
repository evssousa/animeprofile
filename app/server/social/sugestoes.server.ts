// As cinco fontes de "Pessoas para conhecer": quem te segue, quem interagiu com você, amigos de amigos, gosto parecido e
// quartos ativos. Ninguém que você já segue, nem bloqueado; fora "te segue", só quem aceita interação de todos.
import { juntarSugestoes, type Sugestao } from "~/lib/social/sugestoes";
import { chaveFranquia, franquia } from "~/lib/franquia";
import { query } from "../db.server";
import { semBloqueio } from "./bloqueio.server";

type Linha = { id: string; username: string; display_name: string | null; avatar_url: string | null; face_url: string | null; extra: string | number | null };

/**
 * Candidatos de uma fonte. `origem` devolve (id, extra, ordem); os parâmetros dela vêm primeiro. Os filtros comuns ficam aqui.
 */
async function fonte(eu: string, origem: string, params: unknown[], motivo: (extra: string | number | null, id: string) => string, soAbertos = true, limite = 30): Promise<Sugestao[]> {
  const linhas = await query<Linha>(
    `SELECT u.id, p.username, p.display_name, p.avatar_url, a.face_url, o.extra
     FROM (${origem}) o
     JOIN users u ON u.id = o.id AND u.status = 'ativo' JOIN profiles p ON p.id = u.id AND p.username IS NOT NULL AND p.hide_from_suggestions = 0
     LEFT JOIN avatars a ON a.user_id = u.id
     WHERE u.id <> ? ${soAbertos ? "AND p.interact_privacy = 'todos'" : ""}
       AND NOT EXISTS (SELECT 1 FROM user_follows f WHERE f.follower_id = ? AND f.following_id = u.id)
       AND ${semBloqueio("u.id")}
     ORDER BY o.ordem DESC LIMIT ?`,
    [...params, eu, eu, eu, eu, limite],
  );
  return linhas.map((l) => ({ id: l.id, username: l.username, nome: l.display_name?.trim() || l.username, retrato: l.face_url ?? l.avatar_url ?? null, foto: l.avatar_url ?? l.face_url ?? null, motivo: motivo(l.extra, l.id) }));
}

/** Quem ama as mesmas obras (qualquer temporada conta), de quem tem mais em comum para quem tem menos. */
async function mesmoGosto(eu: string): Promise<Sugestao[]> {
  const meus = await query<{ title: string }>("SELECT title FROM anime_favorites WHERE user_id = ? ORDER BY pinned_position IS NULL, pinned_position, created_at DESC LIMIT 30", [eu]);
  const obras = new Map(meus.map((m) => [chaveFranquia(m.title), franquia(m.title)]));
  if (!obras.size) return [];
  const inicio = [...obras.values()].map((o) => `${o.replace(/[%_\\]/g, (c) => `\\${c}`)}%`);
  const linhas = await query<{ user_id: string; title: string }>(
    `SELECT user_id, title FROM anime_favorites WHERE user_id <> ? AND (${inicio.map(() => "title LIKE ?").join(" OR ")}) ORDER BY created_at DESC LIMIT 2000`,
    [eu, ...inicio],
  );
  const comuns = new Map<string, Set<string>>();
  for (const l of linhas) {
    const c = chaveFranquia(l.title);
    const obra = obras.has(c) ? c : [...obras.keys()].find((k) => c.startsWith(k));
    if (obra) comuns.set(l.user_id, (comuns.get(l.user_id) ?? new Set()).add(obra));
  }
  // 60 candidatos: ainda saem os que já sigo e os bloqueados.
  const ids = [...comuns].sort((a, b) => b[1].size - a[1].size).slice(0, 60).map(([id]) => id);
  if (!ids.length) return [];
  return fonte(eu, "SELECT id, NULL AS extra, -FIELD(id, ?) AS ordem FROM users WHERE id IN (?)", [ids, ids], (_, id) => {
    const obrasEmComum = comuns.get(id)!;
    return obrasEmComum.size > 1 ? `Vocês amam ${obrasEmComum.size} animes iguais` : `Também ama ${obras.get([...obrasEmComum][0]!)!.slice(0, 40)}`;
  });
}

/** Contas novas (30 dias) com foto e pelo menos um anime favorito, as últimas primeiro. */
export function recemChegados(eu: string): Promise<Sugestao[]> {
  return fonte(
    eu,
    `SELECT n.id, TIMESTAMPDIFF(DAY, DATE(n.created_at - INTERVAL 3 HOUR), DATE(UTC_TIMESTAMP(3) - INTERVAL 3 HOUR)) AS extra, n.created_at AS ordem
     FROM users n JOIN profiles np ON np.id = n.id AND np.avatar_url IS NOT NULL
     WHERE n.created_at >= UTC_TIMESTAMP(3) - INTERVAL 30 DAY AND EXISTS (SELECT 1 FROM anime_favorites nf WHERE nf.user_id = n.id)`,
    [],
    (dias) => (Number(dias) <= 0 ? "Chegou hoje" : Number(dias) === 1 ? "Chegou ontem" : `Chegou há ${Number(dias)} dias`),
  );
}

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
/** O resto da comunidade com algo no perfil (foto, bio ou favorito), sorteado: sem isso, as sugestões repetem as mesmas pessoas. */
export function daComunidade(eu: string, limite: number): Promise<Sugestao[]> {
  return fonte(
    eu,
    `SELECT n.id, COALESCE((SELECT CONCAT('a:', nf.title) FROM anime_favorites nf WHERE nf.user_id = n.id ORDER BY nf.pinned_position IS NULL, nf.pinned_position, nf.created_at DESC LIMIT 1),
                           CONCAT('d:', DATE_FORMAT(n.created_at - INTERVAL 3 HOUR, '%Y-%m'))) AS extra, RAND() AS ordem
     FROM users n JOIN profiles np ON np.id = n.id
     WHERE n.deletion_requested_at IS NULL AND (np.avatar_url IS NOT NULL OR TRIM(COALESCE(np.bio, '')) <> '' OR EXISTS (SELECT 1 FROM anime_favorites nf WHERE nf.user_id = n.id))`,
    [],
    (extra) => {
      const v = String(extra).slice(2);
      return String(extra).startsWith("a:") ? `Ama ${franquia(v).slice(0, 40)}` : `Por aqui desde ${MESES[Number(v.slice(5)) - 1]} de ${v.slice(0, 4)}`;
    },
    true,
    limite,
  );
}

export async function sugestoesPara(eu: string, max?: number): Promise<Sugestao[]> {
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
    mesmoGosto(eu),
    fonte(
      eu,
      `SELECT pl.user_id AS id, NULL AS extra, MAX(s.last_seen_at) AS ordem FROM places pl
       JOIN sessions s ON s.user_id = pl.user_id AND s.last_seen_at >= UTC_TIMESTAMP(3) - INTERVAL 7 DAY
       WHERE pl.kind = 'quarto' AND pl.visibility = 'publico' AND pl.hidden_at IS NULL AND pl.thumb_url IS NOT NULL GROUP BY pl.user_id`,
      [],
      () => "Quarto ativo",
    ),
  ]);
  return juntarSugestoes(fontes, max);
}
