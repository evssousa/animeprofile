// Privacidade da conta: e-mails de novidades, histórico de consentimentos e documentos aceitos. docs/plano-editar-perfil.md, fatia 6.
import { TERMOS_VERSAO } from "~/lib/legal";
import { exec, query, tx, uuidv7 } from "../db.server";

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
