// Tela Usuários do painel (docs/plano-contas-fase2.md, entrega 3): lista e ficha, só leitura. As ações (papéis,
// suspender, links de senha) entram na Parte B. Os cartões de Economia, Coleção e Atividade crescem a cada etapa importada.
import { json, query } from "~/server/db.server";
import { FILTROS, POR_PAGINA, type Filtro, type Ordem } from "./usuarios-filtros";

export { FILTROS, ORDENS, POR_PAGINA, type Filtro, type Ordem } from "./usuarios-filtros";

const GOOGLE = "EXISTS (SELECT 1 FROM user_identities i WHERE i.user_id = u.id AND i.provider = 'google')";
const EQUIPE = "EXISTS (SELECT 1 FROM user_roles r WHERE r.user_id = u.id)";
const COND: Record<Filtro, string> = {
  todos: "1",
  com_senha: `u.password_hash IS NOT NULL AND NOT ${GOOGLE}`,
  so_google: `u.password_hash IS NULL AND ${GOOGLE}`,
  senha_e_google: `u.password_hash IS NOT NULL AND ${GOOGLE}`,
  nao_confirmados: "u.email_confirmed_at IS NULL",
  suspensos_no_antigo: "u.status = 'suspenso'",
  equipe: EQUIPE,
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

export async function listar({ q = "", filtro = "todos", ordem = "cadastro", pagina = 1 }: { q?: string; filtro?: Filtro; ordem?: Ordem; pagina?: number }) {
  const where = [COND[filtro]];
  const params: unknown[] = [];
  const termo = q.trim().replace(/^@/, "").slice(0, 100);
  if (termo) {
    where.push("(p.username LIKE ? OR p.display_name LIKE ? OR u.email LIKE ? OR u.id LIKE ?)");
    params.push(like(termo), like(termo), like(termo), `${termo.replace(/[\\%_]/g, (c) => `\\${c}`)}%`); // ID: começa com
  }
  const sqlWhere = `FROM users u LEFT JOIN profiles p ON p.id = u.id LEFT JOIN wallets w ON w.user_id = u.id WHERE ${where.join(" AND ")}`;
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
  conta: { id: string; email: string; status: string; suspended_until: string | null; confirmado: boolean; senha: boolean; google: boolean; papeis: string[]; created_at: string; old_last_sign_in_at: string | null; imported_at: string | null };
  perfil: {
    username: string | null; display_name: string | null; avatar_url: string | null; cover_url: string | null; bio: string | null; personal_bio: string | null;
    birthdate: string | null; gender: string | null; location: string | null; ban_reason: string | null; legado: Record<string, unknown>;
  } | null;
  social: { seguidores: number; seguindo: number };
  atividade: { comentarios: number; posts_blog: number; comentarios_blog: number };
  bonificacoes: { kind: string; amount: number | null; reason: string | null; created_at: string }[];
  /** null antes da etapa Economia (ou se a conta não tinha perfil) */
  economia: {
    ap_coins: number; rubis: number; xp: number; level: number; streak_days: number; max_streak_days: number; streak_saves: number;
    premium_plan: string | null; premium_until: string | null; total_coins_earned: number; total_rubis_spent: number;
    check_ins: number; compras: { n: number; centavos: number }; extrato: { tipo: "xp" | "rubis"; delta: number; source: string; created_at: string }[];
  } | null;
};

export async function ficha(id: string): Promise<Ficha | null> {
  const [u] = await query<{ id: string; email: string; status: string; suspended_until: string | null; confirmado: number; senha: number; google: number; created_at: string; old_last_sign_in_at: string | null; imported_at: string | null }>(
    `SELECT u.id, u.email, u.status, u.suspended_until, u.email_confirmed_at IS NOT NULL confirmado, u.password_hash IS NOT NULL senha, ${GOOGLE} google,
            u.created_at, u.old_last_sign_in_at, u.imported_at FROM users u WHERE u.id = ?`,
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
  const [a] = await query<{ comentarios: number; posts_blog: number; comentarios_blog: number }>(
    `SELECT (SELECT COUNT(*) FROM post_comments WHERE author_id = ?) comentarios, (SELECT COUNT(*) FROM blog_posts WHERE author_id = ?) posts_blog,
            (SELECT COUNT(*) FROM blog_post_comments WHERE author_id = ?) comentarios_blog`,
    [id, id, id],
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
  const n = (v: unknown) => Number(v ?? 0);
  return {
    economia: w
      ? {
          ap_coins: n(w.ap_coins), rubis: n(w.rubis), xp: n(w.xp), level: n(w.level), streak_days: n(w.streak_days), max_streak_days: n(w.max_streak_days),
          streak_saves: n(w.streak_saves), premium_plan: (w.premium_plan as string) ?? null, premium_until: (w.premium_until as string) ?? null,
          total_coins_earned: n(w.total_coins_earned), total_rubis_spent: n(w.total_rubis_spent), check_ins: n(w.check_ins),
          compras: { n: n(w.compras_n), centavos: n(w.compras_centavos) },
          extrato: extrato.map((e) => ({ ...e, delta: Number(e.delta) })),
        }
      : null,
    conta: { ...u, confirmado: !!Number(u.confirmado), senha: !!Number(u.senha), google: !!Number(u.google), papeis },
    perfil: p ? { ...p, legado: json<Record<string, unknown>>(p.legado, {}) } : null,
    social: { seguidores: Number(s.seguidores), seguindo: Number(s.seguindo) },
    atividade: { comentarios: Number(a.comentarios), posts_blog: Number(a.posts_blog), comentarios_blog: Number(a.comentarios_blog) },
    bonificacoes: bonificacoes.map((b) => ({ ...b, amount: b.amount === null ? null : Number(b.amount) })),
  };
}
