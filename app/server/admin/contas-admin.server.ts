// Ações do painel sobre o acesso das contas (docs/plano-fechar-menus-e-abrir-usuarios.md, fatia 5): liberar, suspender,
// encerrar sessões, enviar link de senha e o interruptor de abertura. Tudo vai para admin_log.
import { exec, query } from "../db.server";
import { log } from "./log.server";
import { gravarAbertura, lerAbertura, type ModoAbertura } from "../auth/abertura.server";
import { enviarLinkSenha, mascarar } from "../auth/emails.server";
import { encerrarTodas } from "../auth/sessao.server";
import { criarTokenSenha } from "../auth/tokens.server";


export type Resumo = { modo: ModoAbertura; total: number; liberados: number; sessoes: number };

export async function resumoAbertura(): Promise<Resumo> {
  const [r] = await query<{ total: number; liberados: number; sessoes: number }>(
    "SELECT (SELECT COUNT(*) FROM users) AS total, (SELECT COUNT(*) FROM users WHERE released_at IS NOT NULL) AS liberados, (SELECT COUNT(*) FROM sessions WHERE expires_at > UTC_TIMESTAMP(3)) AS sessoes",
  );
  return { modo: await lerAbertura(), total: Number(r?.total ?? 0), liberados: Number(r?.liberados ?? 0), sessoes: Number(r?.sessoes ?? 0) };
}

export async function mudarAbertura(modo: ModoAbertura) {
  const antes = await lerAbertura();
  await gravarAbertura(modo);
  await log(null, "abertura", { de: antes, para: modo });
}

export async function encerrarTodasAsSessoes() {
  const n = await encerrarTodas();
  await log(null, "encerrar_todas", { sessoes: n });
  return n;
}

export type Acesso = { liberado_em: string | null; sessoes: number; status: string; suspended_until: string | null; status_reason: string | null; tem_senha: boolean; email_confirmado: boolean; autor: boolean };

export async function acessoDaConta(userId: string): Promise<Acesso | null> {
  const [r] = await query<{ released_at: string | null; sessoes: number; status: string; suspended_until: string | null; status_reason: string | null; senha: number; confirmado: number; autor: number }>(
    `SELECT u.released_at, u.status, u.suspended_until, u.status_reason, u.password_hash IS NOT NULL AS senha, u.email_confirmed_at IS NOT NULL AS confirmado,
            (SELECT COUNT(*) FROM sessions s WHERE s.user_id = u.id AND s.expires_at > UTC_TIMESTAMP(3)) AS sessoes,
            EXISTS (SELECT 1 FROM user_roles r WHERE r.user_id = u.id AND r.role = 'author') AS autor
       FROM users u WHERE u.id = ?`,
    [userId],
  );
  if (!r) return null;
  return { liberado_em: r.released_at, sessoes: Number(r.sessoes), status: r.status, suspended_until: r.suspended_until, status_reason: r.status_reason, tem_senha: !!Number(r.senha), email_confirmado: !!Number(r.confirmado), autor: !!Number(r.autor) };
}

export async function liberar(userId: string, ligar: boolean) {
  const r = await exec(ligar ? "UPDATE users SET released_at = COALESCE(released_at, UTC_TIMESTAMP(3)) WHERE id = ?" : "UPDATE users SET released_at = NULL WHERE id = ?", [userId]);
  if (!r.affected && ligar) return false;
  await log(userId, ligar ? "liberar" : "tirar_lista");
  return true;
}

/** Dá ou tira o papel de autor (menu "Criar publicação", /publicacoes). As matérias já feitas continuam como estão. */
export async function definirAutor(userId: string, ligar: boolean) {
  await exec(ligar ? "INSERT IGNORE INTO user_roles (user_id, role) VALUES (?, 'author')" : "DELETE FROM user_roles WHERE user_id = ? AND role = 'author'", [userId]);
  await log(userId, ligar ? "dar_autor" : "tirar_autor");
}

export async function suspender(userId: string, dias: number | null, motivo: string) {
  const ate = dias ? `UTC_TIMESTAMP(3) + INTERVAL ${Math.min(3650, Math.max(1, Math.floor(dias)))} DAY` : "NULL";
  await exec(`UPDATE users SET status = 'suspenso', suspended_until = ${ate}, status_reason = ? WHERE id = ?`, [motivo.slice(0, 500) || null, userId]);
  const n = await encerrarTodas(userId);
  await log(userId, "suspender", { dias, sessoes: n }, motivo);
}

export async function reativar(userId: string) {
  await exec("UPDATE users SET status = 'ativo', suspended_until = NULL, status_reason = NULL WHERE id = ?", [userId]);
  await log(userId, "reativar");
}

export async function encerrarSessoesDaConta(userId: string) {
  const n = await encerrarTodas(userId);
  await log(userId, "encerrar_sessoes", { sessoes: n });
  return n;
}

/** Envia o link de criar senha (sem olhar a abertura: é o admin quem decide). Devolve o e-mail mascarado. */
export async function enviarLinkDaConta(userId: string): Promise<{ ok: boolean; para?: string; erro?: string }> {
  const [u] = await query<{ email: string; status: string }>("SELECT email, status FROM users WHERE id = ?", [userId]);
  if (!u) return { ok: false, erro: "Conta não encontrada." };
  const token = await criarTokenSenha(userId);
  const r = await enviarLinkSenha(userId, u.email, token);
  await log(userId, "link_senha", { resultado: r });
  return r === "enviado" ? { ok: true, para: mascarar(u.email) } : { ok: false, erro: "O e-mail não saiu (SMTP). Veja o log do servidor." };
}
