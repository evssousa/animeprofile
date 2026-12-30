// Privacidade da conta: e-mails de novidades, histórico de consentimentos e documentos aceitos. docs/plano-editar-perfil.md, fatia 6.
import { apagarFotos, esvaziar } from "../feed/escrita.server";
import { apagarComentariosDoPost } from "../blog/comentarios.server";
import { apagarMensagensDaConta } from "../mensagens/dados.server";
import { PRIVACIDADES, privacidadeDe, type Privacidade as PrivacidadeMensagens } from "~/lib/mensagens";
import { ehPrivacidade, type Privacidade } from "~/lib/social/relacoes";
import { SITE } from "~/lib/site";
import { TERMOS_VERSAO } from "~/lib/legal";
import { invalidar } from "../cache.server";
import { exec, query, tx, uuidv7 } from "../db.server";
import { registrarEmail } from "../auth/emails.server";
import { conferirSenha } from "../auth/senha.server";
import { encerrarTodas } from "../auth/sessao.server";
import { sendMail } from "../mail.server";

export type Consentimento = { purpose: string; granted: boolean; version: string; em: string };
export type DadosPrivacidade = { marketing: boolean; termos: { versao: string | null; aceitoEm: string | null }; versaoAtual: string; consentimentos: Consentimento[]; totalConsentimentos: number };

export async function lerPrivacidade(userId: string, limite = 6): Promise<DadosPrivacidade> {
  const [r] = await query<{ marketing_opt_in: number | null; terms_version: string | null; terms_accepted_at: string | null }>(
    "SELECT p.marketing_opt_in, u.terms_version, u.terms_accepted_at FROM users u LEFT JOIN profiles p ON p.id = u.id WHERE u.id = ?",
    [userId],
  );
  const [tot] = await query<{ n: number }>("SELECT COUNT(*) n FROM user_consents WHERE user_id = ?", [userId]);
  const linhas = await query<{ purpose: string; granted: number; version: string; created_at: string }>(
    "SELECT purpose, granted, version, created_at FROM user_consents WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT ?",
    [userId, Math.max(1, Math.min(limite, 100))],
  );
  return {
    marketing: !!Number(r?.marketing_opt_in),
    termos: { versao: r?.terms_version ?? null, aceitoEm: r?.terms_accepted_at ?? null },
    versaoAtual: TERMOS_VERSAO,
    consentimentos: linhas.map((l) => ({ purpose: l.purpose, granted: !!Number(l.granted), version: l.version, em: l.created_at })),
    totalConsentimentos: Number(tot?.n ?? 0),
  };
}

/** Liga ou desliga os e-mails de novidades e deixa o registro no histórico (mesma transação). */
export async function lerPrivacidadeInteracao(userId: string): Promise<Privacidade> {
  const [p] = await query<{ interact_privacy: Privacidade }>("SELECT interact_privacy FROM profiles WHERE id = ?", [userId]);
  return ehPrivacidade(p?.interact_privacy) ? p.interact_privacy : "todos";
}

/** Quem pode começar uma conversa comigo nas Mensagens. */
export async function lerPrivacidadeMensagens(userId: string): Promise<PrivacidadeMensagens> {
  const [p] = await query<{ v: string | null }>("SELECT dm_privacy AS v FROM profiles WHERE id = ?", [userId]);
  return privacidadeDe(p?.v);
}
export async function definirPrivacidadeMensagens(userId: string, valor: unknown): Promise<boolean> {
  if (!PRIVACIDADES.includes(valor as PrivacidadeMensagens)) return false;
  await exec("UPDATE profiles SET dm_privacy = ? WHERE id = ?", [valor, userId]);
  return true;
}

/** Minhas conquistas aparecem em "Para comemorar hoje", no Feed? */
export async function lerMostrarMomentos(userId: string): Promise<boolean> {
  const [p] = await query<{ v: number }>("SELECT show_moments AS v FROM profiles WHERE id = ?", [userId]);
  return Boolean(Number(p?.v ?? 1));
}
export async function definirMostrarMomentos(userId: string, mostrar: boolean): Promise<void> {
  await exec("UPDATE profiles SET show_moments = ? WHERE id = ?", [mostrar ? 1 : 0, userId]);
  invalidar("feed:momentos");
}

/** Apareço nas sugestões de pessoas (boas-vindas, página inicial, Quarto, Feed)? */
export async function lerNasSugestoes(userId: string): Promise<boolean> {
  const [p] = await query<{ v: number }>("SELECT hide_from_suggestions AS v FROM profiles WHERE id = ?", [userId]);
  return !Number(p?.v ?? 0);
}
export async function definirNasSugestoes(userId: string, aparecer: boolean): Promise<void> {
  await exec("UPDATE profiles SET hide_from_suggestions = ? WHERE id = ?", [aparecer ? 0 : 1, userId]);
}

/** Quem pode interagir comigo pelo boneco. */
export async function definirPrivacidadeInteracao(userId: string, valor: unknown): Promise<boolean> {
  if (!ehPrivacidade(valor)) return false;
  await exec("UPDATE profiles SET interact_privacy = ? WHERE id = ?", [valor, userId]);
  return true;
}

export async function definirMarketing(userId: string, aceita: boolean): Promise<void> {
  await tx(async (conn) => {
    await exec("UPDATE profiles SET marketing_opt_in = ?, edited_at = UTC_TIMESTAMP(3) WHERE id = ?", [aceita ? 1 : 0, userId], conn);
    await exec("INSERT INTO user_consents (id, user_id, purpose, granted, version) VALUES (?, ?, 'marketing_email', ?, ?)", [uuidv7(), userId, aceita ? 1 : 0, TERMOS_VERSAO], conn);
  });
}

/**
 * Descadastro pelo link dos e-mails antigos (`/unsubscribe?token=`): marca o link como usado e, se existir conta com esse e-mail,
 * desliga as novidades e registra a recusa. Token desconhecido não faz nada (o pedido já foi guardado no inbox).
 */
export async function descadastrarPorToken(token: string): Promise<boolean> {
  const [t] = await query<{ email: string }>("SELECT email FROM email_unsubscribe_tokens WHERE token = ?", [token]);
  if (!t) return false;
  await exec("UPDATE email_unsubscribe_tokens SET used_at = COALESCE(used_at, UTC_TIMESTAMP(3)) WHERE token = ?", [token]);
  const [u] = await query<{ id: string }>("SELECT id FROM users WHERE email = ?", [t.email]);
  if (u) await definirMarketing(u.id, false);
  return true;
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Excluir a conta (docs/plano-editar-perfil.md, fatia 7): pedido com 7 dias para desistir; passado o prazo, a conta é anonimizada.
// ---------------------------------------------------------------------------------------------------------------------------------
export const DIAS_PARA_DESISTIR = 7;
export const FRASE_EXCLUIR = "EXCLUIR";

export type Exclusao = { pedidaEm: string; venceEm: string } | null;

export async function lerExclusao(userId: string): Promise<Exclusao> {
  const [r] = await query<{ deletion_requested_at: string | null; deletion_due_at: string | null }>("SELECT deletion_requested_at, deletion_due_at FROM users WHERE id = ?", [userId]);
  return r?.deletion_requested_at && r.deletion_due_at ? { pedidaEm: r.deletion_requested_at, venceEm: r.deletion_due_at } : null;
}

/** Pede a exclusão: confere a frase e a senha, marca o prazo, derruba as sessões e avisa por e-mail (sem e-mail enviado, o pedido não vale). */
export async function pedirExclusao(userId: string, senha: string, frase: string): Promise<{ ok: true; venceEm: string } | { ok: false; erro: string }> {
  if (frase.trim() !== FRASE_EXCLUIR) return { ok: false, erro: `Digite ${FRASE_EXCLUIR} para confirmar.` };
  const [u] = await query<{ email: string; password_hash: string | null; deletion_requested_at: string | null; status: string }>("SELECT email, password_hash, deletion_requested_at, status FROM users WHERE id = ?", [userId]);
  if (!u || u.status === "excluido") return { ok: false, erro: "Conta não encontrada." };
  if (u.deletion_requested_at) return { ok: false, erro: "Já existe um pedido de exclusão em andamento." };
  if (!u.password_hash) return { ok: false, erro: "Crie uma senha antes (aba Conta) para poder excluir a conta." };
  if (!(await conferirSenha(u.password_hash, senha))) return { ok: false, erro: "Senha errada." };
  const [admin] = await query<{ n: number }>("SELECT COUNT(*) n FROM user_roles WHERE user_id = ? AND role = 'admin'", [userId]);
  if (Number(admin?.n) > 0) return { ok: false, erro: "Contas da equipe não podem ser excluídas por aqui." };
  await exec(`UPDATE users SET deletion_requested_at = UTC_TIMESTAMP(3), deletion_due_at = UTC_TIMESTAMP(3) + INTERVAL ${DIAS_PARA_DESISTIR} DAY WHERE id = ?`, [userId]);
  const [novo] = await query<{ deletion_due_at: string }>("SELECT deletion_due_at FROM users WHERE id = ?", [userId]);
  const ate = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "America/Sao_Paulo" }).format(new Date(`${novo.deletion_due_at.replace(" ", "T")}Z`));
  const r = await sendMail({
    to: u.email,
    subject: `Recebemos o pedido para excluir sua conta do ${SITE.name}`,
    text: `Olá!\n\nRecebemos o pedido para excluir a sua conta do ${SITE.name}. Seu perfil já saiu do ar.\n\nPara desistir, é só entrar na conta até ${ate}. Depois dessa data, seus dados pessoais são apagados e não dá para voltar atrás.\n\nSe não foi você, entre agora e cancele a exclusão em Editar perfil > Privacidade, e troque sua senha.\n\n${SITE.name}`,
  });
  await registrarEmail(userId, u.email, "exclusao", r.ok ? "enviado" : "falhou", r.erro);
  if (!r.ok) {
    await exec("UPDATE users SET deletion_requested_at = NULL, deletion_due_at = NULL WHERE id = ?", [userId]);
    return { ok: false, erro: "Não foi possível enviar o e-mail de confirmação agora. Tente de novo mais tarde." };
  }
  await exec("INSERT INTO user_consents (id, user_id, purpose, granted, version) VALUES (?, ?, 'exclusao_pedida', 1, ?)", [uuidv7(), userId, TERMOS_VERSAO]);
  await encerrarTodas(userId);
  return { ok: true, venceEm: novo.deletion_due_at };
}

export async function cancelarExclusao(userId: string): Promise<boolean> {
  const r = await exec("UPDATE users SET deletion_requested_at = NULL, deletion_due_at = NULL WHERE id = ? AND status <> 'excluido' AND deletion_requested_at IS NOT NULL", [userId]);
  if (r.affected > 0) await exec("INSERT INTO user_consents (id, user_id, purpose, granted, version) VALUES (?, ?, 'exclusao_pedida', 0, ?)", [uuidv7(), userId, TERMOS_VERSAO]);
  return r.affected > 0;
}

// Tabelas por coluna do dono. Lista fechada e conferida contra as migrations: nada de "apagar tudo que tiver user_id".
const POR_USER_ID = [
  "user_identities", "sessions", "auth_tokens", "anime_favorites", "post_bookmarks", "blog_post_bookmarks", "notifications", "user_push_tokens",
  "user_taste_prefs", "avatars", "user_stickers", "user_equipped", "user_album_completions", "wishlist", "user_profile_frames", "user_name_colors",
  "user_nick_emblems", "user_cosmetics", "user_slots", "user_custom_emblems", "user_achievements", "achievement_counters", "user_quest_slots", "quest_progress", "anime_follows", "anime_votes", "anime_reviews",
  "anime_user_status", "tag_follows", "blog_post_reactions", "world_inventory", "places", "place_likes", "chat_participants", "referral_codes",
  "user_welcome_chests", "email_tokens", "user_lucky_spins", "comeback_state", "user_streaks", "sticker_pulls", "post_comment_likes", "feed_likes", "feed_cheers", "login_attempts",
] as const;

/**
 * Anonimiza a conta (irreversível). Apaga dados pessoais, perfil, coleção e os posts do blog; mantém os comentários (o autor vira
 * "Conta excluída") e o que a lei manda guardar (extrato de moedas/Rubis, compras, consentimentos, check-ins), sem dados pessoais.
 * Só roda para conta com pedido vencido (ou com `forcar`, usado por testes). Nunca em conta da equipe.
 */
export async function anonimizarConta(userId: string, { forcar = false } = {}): Promise<boolean> {
  const fotos: string[] = [];
  const feito = await tx(async (conn) => {
    const [u] = await query<{ status: string; due: number | null }>("SELECT status, (deletion_due_at <= UTC_TIMESTAMP(3)) AS due FROM users WHERE id = ? FOR UPDATE", [userId], conn);
    if (!u || u.status === "excluido") return false;
    if (!forcar && !Number(u.due)) return false;
    const [adm] = await query<{ n: number }>("SELECT COUNT(*) n FROM user_roles WHERE user_id = ? AND role = 'admin'", [userId], conn);
    if (Number(adm?.n) > 0) return false;
    // Posts do blog (com ligações, reações, salvos e comentários deles).
    const posts = await query<{ id: string }>("SELECT id FROM blog_posts WHERE author_id = ?", [userId], conn);
    for (const { id } of posts) {
      for (const t of ["blog_post_categories", "blog_post_tags", "blog_post_comments"]) await conn.query(`DELETE FROM ${t} WHERE blog_post_id = ?`, [id]);
      for (const t of ["blog_post_reactions", "blog_post_bookmarks"]) await conn.query(`DELETE FROM ${t} WHERE post_id = ?`, [id]);
      await apagarComentariosDoPost(conn, id);
      await conn.query("DELETE FROM blog_posts WHERE id = ?", [id]);
    }
    for (const { id } of await query<{ id: string }>("SELECT id FROM feed_posts WHERE author_id = ?", [userId], conn)) fotos.push(...(await esvaziar(conn, id, new Date())));
    await conn.query("DELETE FROM feed_posts WHERE author_id = ?", [userId]);
    await conn.query("UPDATE feed_posts f JOIN feed_likes l ON l.post_id = f.id AND l.user_id = ? SET f.likes_count = GREATEST(f.likes_count, 1) - 1", [userId]);
    await apagarMensagensDaConta(userId, conn); // antes do laço, que tira a conta dos participantes
    for (const t of POR_USER_ID) await conn.query(`DELETE FROM ${t} WHERE user_id = ?`, [userId]);
    await conn.query("DELETE FROM user_blocks WHERE blocker_id = ? OR blocked_id = ?", [userId, userId]);
    await conn.query("DELETE FROM user_follows WHERE follower_id = ? OR following_id = ?", [userId, userId]);
    await conn.query("DELETE FROM blog_author_followers WHERE reader_id = ? OR author_id = ?", [userId, userId]);
    // A matéria mostrava o autor pela cópia em post_authors: nome, @ e foto também saem dali (o slug precisa continuar único).
    await conn.query("UPDATE post_authors SET name = 'Conta excluída', slug = CONCAT('excluido-', LEFT(id, 13)), avatar_url = NULL, bio = NULL WHERE id = ? AND kind = 'user'", [userId]);
    await conn.query("DELETE FROM referrals WHERE referred_user_id = ? OR referrer_user_id = ?", [userId, userId]);
    await conn.query(
      `UPDATE profiles SET username = NULL, display_name = 'Conta excluída', avatar_url = NULL, cover_url = NULL, background_url = NULL, bio = NULL, personal_bio = NULL,
              birthdate = NULL, show_birthday = 0, gender = NULL, location = NULL, links = NULL, marketing_opt_in = 0, cookie_consent = NULL, legado = NULL,
              showcase_achievement_id = NULL, ban_reason = NULL, interact_privacy = 'todos', social_email_opt_in = 0, pinned_bonds = NULL, pinned_achievements = NULL, edited_at = UTC_TIMESTAMP(3) WHERE id = ?`,
      [userId],
    );
    await conn.query(
      "UPDATE users SET email = ?, email_canon = NULL, signup_ip_hash = NULL, password_hash = NULL, status = 'excluido', deletion_due_at = NULL, edited_at = UTC_TIMESTAMP(3) WHERE id = ?",
      [`excluido-${userId}@invalid.local`, userId],
    );
    await conn.query("INSERT INTO admin_log (admin_id, target_user_id, action, detail) VALUES (NULL, ?, 'exclusao', 'Conta anonimizada após o prazo de 7 dias')", [userId]);
    return true;
  });
  if (feito) await apagarFotos(fotos);
  return feito;
}

/** Tarefa agendada: anonimiza (até 20 por vez) as contas com o prazo vencido. */
export async function anonimizarVencidas(limite = 20): Promise<{ anonimizadas: number; falhas: number }> {
  const ids = await query<{ id: string }>("SELECT id FROM users WHERE deletion_due_at <= UTC_TIMESTAMP(3) AND status <> 'excluido' LIMIT ?", [limite]);
  let anonimizadas = 0;
  let falhas = 0;
  for (const { id } of ids) {
    try {
      if (await anonimizarConta(id)) anonimizadas++;
    } catch (e) {
      falhas++;
      console.error(`[exclusao] falhou: ${String((e as Error)?.message ?? e).slice(0, 160)}`);
    }
  }
  return { anonimizadas, falhas };
}
