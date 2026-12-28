// Tela Usuários do painel (docs/plano-contas-fase2.md, entrega 3): lista e ficha, só leitura. As ações (papéis,
// suspender, links de senha) entram na Parte B. Os cartões de Economia, Coleção e Atividade crescem a cada etapa importada.
import { json, query } from "~/server/db.server";
import { FILTROS, POR_PAGINA, type Filtro, type Ordem } from "./usuarios-filtros";

export { FILTROS, ORDENS, POR_PAGINA, type Filtro, type Ordem } from "./usuarios-filtros";

const GOOGLE = "EXISTS (SELECT 1 FROM user_identities i WHERE i.user_id = u.id AND i.provider = 'google')";
const EQUIPE = "EXISTS (SELECT 1 FROM user_roles r WHERE r.user_id = u.id)";
const COND: Record<Filtro, string> = {
  todos: "1",
  contas_novas: "u.origin = 'novo'",
  com_senha: `u.password_hash IS NOT NULL AND NOT ${GOOGLE}`,
  so_google: `u.password_hash IS NULL AND ${GOOGLE}`,
  senha_e_google: `u.password_hash IS NOT NULL AND ${GOOGLE}`,
  nao_confirmados: "u.email_confirmed_at IS NULL",
  suspensos_no_antigo: "u.status = 'suspenso'",
  equipe: EQUIPE,
  liberados: "u.released_at IS NOT NULL",
  // Nunca entrou: nem no site antigo nem no novo.
  nunca_entrou: "u.old_last_sign_in_at IS NULL AND u.last_login_at IS NULL",
  nivel_1: "COALESCE((SELECT w3.level FROM wallets w3 WHERE w3.user_id = u.id), 1) <= 1",
  premium: "EXISTS (SELECT 1 FROM wallets w2 WHERE w2.user_id = u.id AND w2.premium_until > UTC_TIMESTAMP(3))",
};
const ORDEM_SQL: Record<Ordem, string> = {
  cadastro: "u.created_at DESC",
  acesso: "u.old_last_sign_in_at IS NULL, u.old_last_sign_in_at DESC",
  nome: "COALESCE(p.display_name, p.username, u.email)",
  coins: "COALESCE(w.ap_coins, 0) DESC",
  nivel: "COALESCE(w.level, 0) DESC, COALESCE(w.xp, 0) DESC",
};

export type LinhaUsuario = {
  id: string;
  email: string;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
  status: string;
  confirmado: boolean;
  senha: boolean;
  google: boolean;
  papeis: string[];
  old_last_sign_in_at: string | null;
  created_at: string;
  /** null antes da etapa Economia */
  level: number | null;
  ap_coins: number | null;
  premium: boolean;
};

/** `LIKE` com o termo escapado. */
const like = (q: string) => `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

/** FROM + WHERE da lista (a mesma para listar e para "todas as contas deste filtro"). */
function consulta(q: string, filtro: Filtro) {
  const where = [COND[filtro]];
  const params: unknown[] = [];
  const termo = q.trim().replace(/^@/, "").slice(0, 100);
  if (termo) {
    where.push("(p.username LIKE ? OR p.display_name LIKE ? OR u.email LIKE ? OR u.id LIKE ?)");
    params.push(like(termo), like(termo), like(termo), `${like(termo).slice(1)}`); // ID: começa com
  }
  return { sqlWhere: `FROM users u LEFT JOIN profiles p ON p.id = u.id LEFT JOIN wallets w ON w.user_id = u.id WHERE ${where.join(" AND ")}`, params };
}

export async function listar({ q = "", filtro = "todos", ordem = "cadastro", pagina = 1 }: { q?: string; filtro?: Filtro; ordem?: Ordem; pagina?: number }) {
  const { sqlWhere, params } = consulta(q, filtro);
  const [{ n }] = await query<{ n: number }>(`SELECT COUNT(*) n ${sqlWhere}`, params);
  const total = Number(n);
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  const pag = Math.min(Math.max(1, pagina), paginas);
  const rows = await query<Omit<LinhaUsuario, "confirmado" | "senha" | "google" | "papeis" | "premium"> & { confirmado: number; senha: number; google: number; papeis: string | null; premium: number | null }>(
    `SELECT u.id, u.email, p.username, p.display_name, p.avatar_url, u.status, u.email_confirmed_at IS NOT NULL confirmado,
            u.password_hash IS NOT NULL senha, ${GOOGLE} google, u.old_last_sign_in_at, u.created_at,
            w.level, w.ap_coins, w.premium_until > UTC_TIMESTAMP(3) premium,
            (SELECT GROUP_CONCAT(r.role ORDER BY r.role) FROM user_roles r WHERE r.user_id = u.id) papeis
       ${sqlWhere} ORDER BY ${ORDEM_SQL[ordem]}, u.id LIMIT ? OFFSET ?`,
    [...params, POR_PAGINA, (pag - 1) * POR_PAGINA],
  );
  return {
    total,
    pagina: pag,
    paginas,
    linhas: rows.map((r) => ({
      ...r,
      confirmado: !!Number(r.confirmado),
      senha: !!Number(r.senha),
      google: !!Number(r.google),
      papeis: r.papeis ? r.papeis.split(",") : [],
      level: r.level === null ? null : Number(r.level),
      ap_coins: r.ap_coins === null ? null : Number(r.ap_coins),
      premium: !!Number(r.premium),
    })),
  };
}

export async function contagens(): Promise<Record<Filtro, number>> {
  const cols = FILTROS.map((f) => `COALESCE(SUM(${COND[f]}), 0) \`${f}\``).join(", ");
  const [r] = await query<Record<Filtro, number>>(`SELECT ${cols} FROM users u`);
  return Object.fromEntries(FILTROS.map((f) => [f, Number(r[f])])) as Record<Filtro, number>;
}

export type Ficha = {
  conta: { id: string; email: string; status: string; suspended_until: string | null; confirmado: boolean; senha: boolean; google: boolean; papeis: string[]; created_at: string; old_last_sign_in_at: string | null; imported_at: string | null; origin: string };
  perfil: {
    username: string | null; display_name: string | null; avatar_url: string | null; cover_url: string | null; bio: string | null; personal_bio: string | null;
    birthdate: string | null; gender: string | null; location: string | null; ban_reason: string | null; legado: Record<string, unknown>;
  } | null;
  social: { seguidores: number; seguindo: number };
  atividade: {
    comentarios: number; posts_blog: number; comentarios_blog: number; salvos: number; animes_favoritos: number; resenhas: number;
    mensagens: number; grupos: number; notificacoes_nao_lidas: number;
  };
  bonificacoes: { kind: string; amount: number | null; reason: string | null; created_at: string }[];
  /** null antes da etapa Coleção */
  colecao: {
    distintas: number; total: number; desejos: number;
    albuns: { nome: string; tem: number; total: number; completo: boolean }[];
    molduras: { id: string; nome: string; emUso: boolean }[];
    cores: { id: string; emUso: boolean }[];
    nicks: { id: string; emUso: boolean }[];
    personalizados: { tipo: string; nome: string; pago: number }[];
    emblemas: { id: string; nome: string; imagem: string | null; emUso: boolean }[];
    conquistas: number; missoes_concluidas: number; vitorias_ranking: number;
  } | null;
  /** null antes da etapa Economia (ou se a conta não tinha perfil) */
  economia: {
    ap_coins: number; rubis: number; xp: number; level: number; streak_days: number; max_streak_days: number; streak_saves: number;
    premium_plan: string | null; premium_until: string | null; total_coins_earned: number; total_rubis_spent: number;
    check_ins: number; compras: { n: number; centavos: number }; extrato: { tipo: "xp" | "rubis"; delta: number; source: string; created_at: string }[];
    movimentos: { moeda: string; delta: number; source: string; created_at: string }[];
  } | null;
};

export async function ficha(id: string): Promise<Ficha | null> {
  const [u] = await query<{ id: string; email: string; status: string; suspended_until: string | null; confirmado: number; senha: number; google: number; created_at: string; old_last_sign_in_at: string | null; imported_at: string | null; origin: string }>(
    `SELECT u.id, u.email, u.status, u.suspended_until, u.email_confirmed_at IS NOT NULL confirmado, u.password_hash IS NOT NULL senha, ${GOOGLE} google,
            u.created_at, u.old_last_sign_in_at, u.imported_at, u.origin FROM users u WHERE u.id = ?`,
    [id],
  );
  if (!u) return null;
  const papeis = (await query<{ role: string }>("SELECT role FROM user_roles WHERE user_id = ? ORDER BY role", [id])).map((r) => r.role);
  const [p] = await query<NonNullable<Ficha["perfil"]> & { legado: unknown }>(
    "SELECT username, display_name, avatar_url, cover_url, bio, personal_bio, birthdate, gender, location, ban_reason, legado FROM profiles WHERE id = ?",
    [id],
  );
  const [s] = await query<{ seguidores: number; seguindo: number }>(
    "SELECT (SELECT COUNT(*) FROM user_follows WHERE following_id = ?) seguidores, (SELECT COUNT(*) FROM user_follows WHERE follower_id = ?) seguindo",
    [id, id],
  );
  const [a] = await query<Record<keyof Ficha["atividade"], number>>(
    `SELECT (SELECT COUNT(*) FROM post_comments WHERE author_id = ? AND post_id NOT IN (SELECT id FROM blog_posts)) comentarios, (SELECT COUNT(*) FROM blog_posts WHERE author_id = ?) posts_blog,
            (SELECT COUNT(*) FROM post_comments WHERE author_id = ? AND post_id IN (SELECT id FROM blog_posts)) comentarios_blog, (SELECT COUNT(*) FROM post_bookmarks WHERE user_id = ?) salvos,
            (SELECT COUNT(*) FROM anime_favorites WHERE user_id = ?) animes_favoritos, (SELECT COUNT(*) FROM anime_reviews WHERE user_id = ?) resenhas,
            (SELECT COUNT(*) FROM chat_messages WHERE sender_id = ?) mensagens, (SELECT COUNT(*) FROM chat_participants WHERE user_id = ?) grupos,
            (SELECT COUNT(*) FROM notifications WHERE user_id = ? AND read_at IS NULL) notificacoes_nao_lidas`,
    [id, id, id, id, id, id, id, id, id],
  );
  const bonificacoes = await query<Ficha["bonificacoes"][number]>(
    "SELECT kind, amount, reason, created_at FROM admin_grant_log WHERE target_user_id = ? ORDER BY created_at DESC LIMIT 20",
    [id],
  );
  const [w] = await query<Record<string, string | number | null>>(
    `SELECT ap_coins, rubis, xp, level, streak_days, max_streak_days, streak_saves, premium_plan, premium_until, total_coins_earned, total_rubis_spent,
            (SELECT COUNT(*) FROM check_ins WHERE user_id = ?) check_ins,
            (SELECT COUNT(*) FROM rubi_purchases WHERE user_id = ?) compras_n,
            (SELECT COALESCE(SUM(amount_cents), 0) FROM rubi_purchases WHERE user_id = ? AND status IN ('paid', 'completed', 'succeeded', 'approved')) compras_centavos
       FROM wallets WHERE user_id = ?`,
    [id, id, id, id],
  );
  const extrato = w
    ? await query<{ tipo: "xp" | "rubis"; delta: number; source: string; created_at: string }>(
        `(SELECT 'xp' tipo, delta, source, created_at FROM xp_ledger WHERE user_id = ?) UNION ALL (SELECT 'rubis' tipo, delta, source, created_at FROM rubi_ledger WHERE user_id = ?)
         ORDER BY created_at DESC LIMIT 10`,
        [id, id],
      )
    : [];
  const movimentos = w
    ? await query<{ moeda: string; delta: number; source: string; created_at: string }>("SELECT currency moeda, delta, source, created_at FROM wallet_ledger WHERE user_id = ? ORDER BY id DESC LIMIT 20", [id])
    : [];
  const n = (v: unknown) => Number(v ?? 0);
  const colecao = await fichaColecao(id);
  return {
    colecao,
    economia: w
      ? {
          ap_coins: n(w.ap_coins), rubis: n(w.rubis), xp: n(w.xp), level: n(w.level), streak_days: n(w.streak_days), max_streak_days: n(w.max_streak_days),
          streak_saves: n(w.streak_saves), premium_plan: (w.premium_plan as string) ?? null, premium_until: (w.premium_until as string) ?? null,
          total_coins_earned: n(w.total_coins_earned), total_rubis_spent: n(w.total_rubis_spent), check_ins: n(w.check_ins),
          compras: { n: n(w.compras_n), centavos: n(w.compras_centavos) },
          extrato: extrato.map((e) => ({ ...e, delta: Number(e.delta) })),
          movimentos: movimentos.map((e) => ({ ...e, delta: Number(e.delta) })),
        }
      : null,
    conta: { ...u, confirmado: !!Number(u.confirmado), senha: !!Number(u.senha), google: !!Number(u.google), papeis },
    perfil: p ? { ...p, legado: json<Record<string, unknown>>(p.legado, {}) } : null,
    social: { seguidores: Number(s.seguidores), seguindo: Number(s.seguindo) },
    atividade: Object.fromEntries(Object.entries(a).map(([k, v]) => [k, Number(v)])) as Ficha["atividade"],
    bonificacoes: bonificacoes.map((b) => ({ ...b, amount: b.amount === null ? null : Number(b.amount) })),
  };
}

/** Cartões de Coleção, Cosméticos e Conquistas da ficha (null se a etapa Coleção ainda não foi importada). */
async function fichaColecao(id: string): Promise<Ficha["colecao"]> {
  const [imp] = await query<{ n: number }>("SELECT COUNT(*) n FROM import_runs WHERE etapa = 'colecao' AND modo = 'aplicar' AND status = 'ok'");
  if (!Number(imp.n)) return null;
  const [t] = await query<{ distintas: number; total: number; desejos: number; conquistas: number; missoes: number; vitorias: number }>(
    `SELECT (SELECT COUNT(*) FROM user_stickers WHERE user_id = ?) distintas, (SELECT COALESCE(SUM(\`count\`), 0) FROM user_stickers WHERE user_id = ?) total,
            (SELECT COUNT(*) FROM wishlist WHERE user_id = ?) desejos, (SELECT COUNT(*) FROM user_achievements WHERE user_id = ?) conquistas,
            (SELECT COUNT(*) FROM user_quest_slots WHERE user_id = ? AND claimed = 1) + (SELECT COUNT(*) FROM mission_progress WHERE user_id = ? AND claimed_at IS NOT NULL) missoes, (SELECT COUNT(*) FROM ranking_week_winners WHERE user_id = ?) vitorias`,
    [id, id, id, id, id, id, id],
  );
  const albuns = await query<{ nome: string; tem: number; total: number; completo: number }>(
    `SELECT a.name nome, COUNT(DISTINCT us.sticker_id) tem, (SELECT COUNT(*) FROM sticker_catalog c2 WHERE c2.album_id = a.id) total,
            EXISTS (SELECT 1 FROM user_album_completions uc WHERE uc.user_id = ? AND uc.album_id = a.id) completo
       FROM user_stickers us JOIN sticker_catalog c ON c.id = us.sticker_id JOIN sticker_albums a ON a.id = c.album_id
      WHERE us.user_id = ? GROUP BY a.id, a.name ORDER BY a.sort_order, a.name`,
    [id, id],
  );
  const [eq] = await query<{ equipped_frame_id: string | null; equipped_name_color: string | null; equipped_nick_emblem: string | null; equipped_custom_emblem_id: string | null; equipped_custom_emblem_ids: unknown }>(
    "SELECT equipped_frame_id, equipped_name_color, equipped_nick_emblem, equipped_custom_emblem_id, equipped_custom_emblem_ids FROM user_equipped WHERE user_id = ?",
    [id],
  );
  const emUsoEmblemas = new Set([eq?.equipped_custom_emblem_id, ...json<string[]>(eq?.equipped_custom_emblem_ids, [])].filter(Boolean));
  const molduras = await query<{ id: string; nome: string | null }>("SELECT u.frame_id id, f.label nome FROM user_profile_frames u LEFT JOIN profile_frames f ON f.id = u.frame_id WHERE u.user_id = ? ORDER BY u.unlocked_at", [id]);
  const cores = await query<{ id: string }>("SELECT color_id id FROM user_name_colors WHERE user_id = ? ORDER BY unlocked_at", [id]);
  const nicks = await query<{ id: string }>("SELECT emblem_id id FROM user_nick_emblems WHERE user_id = ? ORDER BY unlocked_at", [id]);
  const emblemas = await query<{ id: string; nome: string | null; imagem: string | null }>(
    "SELECT u.template_id id, t.name nome, t.image_url imagem FROM user_custom_emblems u LEFT JOIN custom_emblem_templates t ON t.id = u.template_id WHERE u.user_id = ? ORDER BY u.granted_at",
    [id],
  );
  const personalizados = await query<{ kind: string; id: string; nome: string | null; pago: number }>(
    "SELECT u.kind, u.item_id id, i.label nome, u.price_paid pago FROM user_cosmetics u LEFT JOIN cosmetic_items i ON i.kind = u.kind AND i.id = u.item_id WHERE u.user_id = ? ORDER BY u.unlocked_at",
    [id],
  );
  return {
    personalizados: personalizados.map((p) => ({ tipo: p.kind, nome: p.nome ?? p.id, pago: Number(p.pago) })),
    distintas: Number(t.distintas), total: Number(t.total), desejos: Number(t.desejos),
    albuns: albuns.map((a) => ({ nome: a.nome, tem: Number(a.tem), total: Number(a.total), completo: !!Number(a.completo) })),
    molduras: molduras.map((m) => ({ id: m.id, nome: m.nome ?? m.id, emUso: m.id === eq?.equipped_frame_id })),
    cores: cores.map((c) => ({ id: c.id, emUso: c.id === eq?.equipped_name_color })),
    nicks: nicks.map((c) => ({ id: c.id, emUso: c.id === eq?.equipped_nick_emblem })),
    emblemas: emblemas.map((e) => ({ id: e.id, nome: e.nome ?? e.id, imagem: e.imagem, emUso: emUsoEmblemas.has(e.id) })),
    conquistas: Number(t.conquistas), missoes_concluidas: Number(t.missoes), vitorias_ranking: Number(t.vitorias),
  };
}
