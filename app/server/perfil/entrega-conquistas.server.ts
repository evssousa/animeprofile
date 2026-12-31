// Entrega das conquistas: a rotina (cron `conquistas`) conta o que cada pessoa já fez e dá as que faltam. docs/plano-conquistas.md.
// Não paga AP nem XP: as Missões já pagam pelas mesmas ações. Conquista entregue não sai mais.
import { randomUUID } from "node:crypto";
import { diaBR } from "~/lib/mundo/lacos";
import { levelForXp } from "~/lib/nivel";
import { sistemaDaConquista, TIPOS_OCULTOS } from "~/lib/perfil/conquistas";
import { janelaDoEvento, somaDias, type EventoCalendario, type Janela } from "~/lib/perfil/eventos";
import { exec, query, tx } from "../db.server";
import { eventoAbertoParaTodos } from "../missoes/catalogo.server";
import { notificar } from "../notificacoes/notificacoes.server";
import { PODER_SQL } from "../stickers/stickers.server";

type Contagem = Map<string, number>;
/** De todo mundo (a rotina) ou, com `so`, de uma pessoa (a página /conquistas). */
const contar = async (sql: string, params: unknown[] = [], so?: string): Promise<Contagem> =>
  new Map((await query<{ u: string; n: number }>(so ? `SELECT u, n FROM (${sql}) pessoa WHERE u = ?` : sql, so ? [...params, so] : params)).map((l) => [l.u, Number(l.n)]));

const LEITURA = "posts_read";
const COMENTARIOS = "SELECT author_id u, created_at q FROM post_comments WHERE deleted_at IS NULL AND hidden_at IS NULL";
const CURTIDAS = "SELECT user_id u, created_at q FROM post_comment_likes UNION ALL SELECT user_id, created_at FROM feed_likes UNION ALL SELECT user_id, created_at FROM place_likes UNION ALL SELECT user_id, created_at FROM blog_post_reactions";
const figurinhas = (condicao: string) => (so?: string) => contar(`SELECT user_id u, COUNT(*) n FROM user_stickers WHERE count > 0 AND ${condicao} GROUP BY user_id`, [], so);

/** De onde sai o número de cada tipo (`achievements.requirement_type`). Tipo que não está aqui não é entregue. */
export const CONTADORES: Record<string, (so?: string) => Promise<Contagem>> = {
  account_created: (so) => contar("SELECT id u, 1 n FROM users", [], so),
  profile_updated: (so) => contar("SELECT id u, 1 n FROM profiles WHERE avatar_url <> '' AND TRIM(bio) <> ''", [], so),
  animes_favorited: (so) => contar("SELECT user_id u, COUNT(*) n FROM anime_favorites GROUP BY user_id", [], so),
  followers_count: (so) => contar("SELECT f.following_id u, COUNT(*) n FROM user_follows f JOIN users s ON s.id = f.follower_id AND s.status = 'ativo' GROUP BY f.following_id", [], so),
  comments_made: (so) => contar(`SELECT u, COUNT(*) n FROM (${COMENTARIOS}) x GROUP BY u`, [], so),
  likes_given: (so) => contar(`SELECT u, COUNT(*) n FROM (${CURTIDAS}) x GROUP BY u`, [], so),
  community_presence: (so) => contar(`SELECT u, COUNT(DISTINCT DATE(q - INTERVAL 3 HOUR)) n FROM (${COMENTARIOS} UNION ALL ${CURTIDAS}) x GROUP BY u`, [], so),
  streak_days: (so) => contar("SELECT user_id u, max_streak_days n FROM wallets", [], so),
  level_reached: async (so) => new Map([...(await contar("SELECT user_id u, xp n FROM wallets", [], so))].map(([u, xp]) => [u, levelForXp(xp)])),
  stickers_collected: figurinhas("1 = 1"),
  sticker_evolution: figurinhas("stars >= 1"),
  stickers_3_stars: figurinhas("stars >= 3"),
  stickers_5_stars: figurinhas("stars >= 5"),
  collection_power: (so) => contar(`SELECT us.user_id u, SUM(${PODER_SQL}) n FROM user_stickers us JOIN sticker_catalog c ON c.id = us.sticker_id WHERE us.count > 0 GROUP BY us.user_id`, [], so),
  room_items_placed: (so) => contar("SELECT p.user_id u, COUNT(*) n FROM places p JOIN place_pieces x ON x.place_id = p.id WHERE p.kind = 'quarto' AND p.user_id IS NOT NULL GROUP BY p.user_id", [], so),
  room_likes_received: (so) => contar("SELECT p.user_id u, COUNT(*) n FROM places p JOIN place_likes l ON l.place_id = p.id AND l.user_id <> p.user_id WHERE p.kind = 'quarto' AND p.user_id IS NOT NULL GROUP BY p.user_id", [], so),
  blog_posts_published: (so) => contar("SELECT author_id u, COUNT(*) n FROM blog_posts WHERE status = 'published' GROUP BY author_id", [], so),
  /** O que está nos eventos + o que a limpeza já somou + o piso de quem ganhou a de N leituras no site antigo. */
  [LEITURA]: (so) =>
    contar(
      `SELECT u, SUM(n) n FROM (
         SELECT user_id u, COUNT(*) n FROM mission_events WHERE event = 'ler_materia' AND counted_at IS NOT NULL GROUP BY user_id
         UNION ALL SELECT user_id, n FROM achievement_counters WHERE kind = ?
         UNION ALL SELECT ua.user_id, MAX(a.requirement_value) FROM user_achievements ua JOIN achievements a ON a.id = ua.achievement_id
                    WHERE a.requirement_type = ? AND ua.imported_at IS NOT NULL GROUP BY ua.user_id
       ) x GROUP BY u`,
      [LEITURA, LEITURA],
      so,
    ),
};

/** Limites da janela em UTC (o dia começa à meia-noite de Brasília = 03:00 UTC). */
const limites = (j: Janela) => [`${j.inicio} 03:00:00.000`, `${somaDias(j.fim, 1)} 03:00:00.000`];
const noPeriodo = (origem: string) => (j: Janela, so?: string) => contar(`SELECT u, COUNT(*) n FROM (${origem}) x WHERE q >= ? AND q < ? GROUP BY u`, limites(j), so);

/** Ações dos emblemas de evento (`event_achievement_calendar.activity`). Só entram ações que existem no site; a
 * que não está aqui não é entregue nem aparece em /conquistas. Ação nova: texto em `lib/perfil/trilhas.ts` e sistema em `lib/perfil/conquistas.ts`. */
export const ACOES_EVENTO: Record<string, (j: Janela, so?: string) => Promise<Contagem>> = {
  // A virada do check-in é ao meio-dia: vale o dia do carimbo ou o dia do relógio, o que for melhor para a pessoa.
  check_in: (j, so) => contar("SELECT user_id u, COUNT(DISTINCT check_in_date) n FROM check_ins WHERE check_in_date BETWEEN ? AND ? OR (created_at >= ? AND created_at < ?) GROUP BY user_id", [j.inicio, j.fim, ...limites(j)], so),
  post_read: noPeriodo("SELECT user_id u, counted_at q FROM mission_events WHERE event = 'ler_materia' AND counted_at IS NOT NULL"),
  follow: noPeriodo("SELECT follower_id u, created_at q FROM user_follows"),
  comment: noPeriodo(COMENTARIOS),
  /** Quizzes, pessoas e animes diferentes: repetir o mesmo não soma. */
  quiz: (j, so) => contar("SELECT user_id u, COUNT(DISTINCT ref) n FROM mission_events WHERE event = 'fazer_quiz' AND counted_at >= ? AND counted_at < ? GROUP BY user_id", limites(j), so),
  room_interact: (j, so) => contar("SELECT from_user u, COUNT(DISTINCT to_user) n FROM room_interactions WHERE created_at >= ? AND created_at < ? GROUP BY from_user", limites(j), so),
  anime_favorite: noPeriodo("SELECT user_id u, created_at q FROM anime_favorites"),
  sticker_pack: noPeriodo("SELECT user_id u, created_at q FROM sticker_pulls"),
};

type Linha = { id: string; name: string; requirement_type: string; requirement_value: number };

export async function entregarConquistas(agora = new Date()): Promise<{ entregues: number; pessoas: number }> {
  if (!(await eventoAbertoParaTodos("missoes"))) return { entregues: 0, pessoas: 0 };
  const [catalogo, calendario, contas, donos] = await Promise.all([
    query<Linha>(
      `SELECT id, name, requirement_type, requirement_value FROM achievements
        WHERE is_secret = 0 AND requirement_type IS NOT NULL AND requirement_type NOT IN (${TIPOS_OCULTOS.map(() => "?").join(",")})
          AND (available_from IS NULL OR available_from <= UTC_TIMESTAMP(3)) AND (available_until IS NULL OR available_until > UTC_TIMESTAMP(3))
        ORDER BY requirement_type, requirement_value`,
      [...TIPOS_OCULTOS],
    ),
    query<EventoCalendario>("SELECT slug, start_month, start_day, end_month, end_day, activity, threshold FROM event_achievement_calendar"),
    // Só quem já entrou no site novo.
    query<{ id: string }>("SELECT u.id FROM users u JOIN profiles p ON p.id = u.id WHERE u.status = 'ativo' AND u.last_login_at IS NOT NULL AND p.username IS NOT NULL"),
    query<{ u: string; a: string }>("SELECT user_id u, achievement_id a FROM user_achievements"),
  ]);
  const tem = new Set(donos.map((d) => `${d.u}:${d.a}`));
  const hoje = diaBR(agora);
  const novas = new Map<string, Linha[]>();
  const contagens = new Map<string, Contagem>();
  for (const c of catalogo) {
    if (!(await eventoAbertoParaTodos(sistemaDaConquista(c.requirement_type)))) continue;
    let meta = Number(c.requirement_value);
    let ler = CONTADORES[c.requirement_type];
    if (c.requirement_type.startsWith("event:")) {
      const e = calendario.find((x) => x.slug === c.requirement_type.slice(6));
      const janela = e && janelaDoEvento(e, hoje);
      const acao = e && ACOES_EVENTO[e.activity];
      if (!janela || !acao) continue;
      meta = Number(e.threshold);
      ler = () => acao(janela);
    }
    if (!ler || meta < 1) continue;
    let n = contagens.get(c.requirement_type);
    if (!n) contagens.set(c.requirement_type, (n = await ler()));
    for (const p of contas) if ((n.get(p.id) ?? 0) >= meta && !tem.has(`${p.id}:${c.id}`)) novas.set(p.id, [...(novas.get(p.id) ?? []), c]);
  }
  let entregues = 0;
  let pessoas = 0;
  for (const p of contas) {
    const lista = novas.get(p.id);
    if (!lista) continue;
    await tx(async (conn) => {
      const dadas: string[] = [];
      for (const c of lista) {
        const { affected } = await exec("INSERT IGNORE INTO user_achievements (id, user_id, achievement_id, earned_at) VALUES (?, ?, ?, ?)", [randomUUID(), p.id, c.id, agora], conn);
        if (affected) dadas.push(c.name);
      }
      if (!dadas.length) return;
      entregues += dadas.length;
      pessoas++;
      await notificar(conn, p.id, { type: "conquista", message: textoDoAviso(dadas), link: "/conquistas" });
    });
  }
  return { entregues, pessoas };
}

export function textoDoAviso(nomes: string[]): string {
  if (nomes.length === 1) return `Conquista nova: “${nomes[0]}”. Ela já está no seu perfil.`;
  const resto = nomes.length - 2;
  return `Você ganhou ${nomes.length} conquistas: “${nomes[0]}”${resto ? "," : " e"} “${nomes[1]}”${resto ? ` e mais ${resto}` : ""}. Elas já estão no seu perfil.`;
}

/** Soma ao contador as leituras que a limpeza vai apagar e as apaga, tudo junto. `corte` = AAAA-MM-DD. */
export async function limparEventosAntigos(corte: string): Promise<number> {
  const quais = "day_key < ? AND (dedupe_key IS NULL OR dedupe_key LIKE 'd:%')";
  return tx(async (conn) => {
    await exec(
      `INSERT INTO achievement_counters (user_id, kind, n) SELECT user_id, ?, c FROM (SELECT user_id, COUNT(*) c FROM mission_events WHERE event = 'ler_materia' AND counted_at IS NOT NULL AND ${quais} GROUP BY user_id) x
       ON DUPLICATE KEY UPDATE n = n + VALUES(n)`,
      [LEITURA, corte],
      conn,
    );
    return (await exec(`DELETE FROM mission_events WHERE ${quais}`, [corte], conn)).affected;
  });
}
