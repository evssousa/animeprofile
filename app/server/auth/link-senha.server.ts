// Pedido de link para criar/recuperar a senha, com os limites (3 e-mails por conta e 10 por IP a cada hora).
// Usado pela tela "Criar ou recuperar senha" e pelo login quando a conta não tem senha (criada com o Google ou importada).
import { exec, query } from "../db.server";
import { lerAbertura, podeEntrar } from "./abertura.server";
import { enviarLinkSenha, registrarEmail } from "./emails.server";
import { hash16 } from "./senha.server";
import { criarTokenSenha } from "./tokens.server";

const POR_CONTA = 3;
const POR_IP = 10;

export type ResultadoLink = "enviado" | "limite" | "barrado" | "falhou" | "sem_conta";

/** Conta com a identidade Google? Serve para a mensagem e o texto do e-mail; não muda quem recebe o link. */
export async function temGoogle(userId: string): Promise<boolean> {
  const [r] = await query<{ n: number }>("SELECT COUNT(*) n FROM user_identities WHERE user_id = ? AND provider = 'google'", [userId]);
  return Number(r?.n) > 0;
}

export async function pedirLinkSenha(ip: string, email: string): Promise<ResultadoLink> {
  const ipHash = hash16(ip || "local");
  const ident = hash16(email);
  const [uso] = await query<{ ip: number; conta: number }>(
    "SELECT SUM(ip_hash = ?) AS ip, SUM(ident_hash = ?) AS conta FROM login_attempts WHERE motivo = 'senha_link' AND created_at > UTC_TIMESTAMP(3) - INTERVAL 1 HOUR",
    [ipHash, ident],
  );
  if (Number(uso?.ip ?? 0) >= POR_IP || Number(uso?.conta ?? 0) >= POR_CONTA) return "limite";
  // ok = 1 de propósito: o limite do login só conta tentativas erradas.
  await exec("INSERT INTO login_attempts (ip_hash, ident_hash, ok, motivo) VALUES (?,?,1,'senha_link')", [ipHash, ident]);

  const [conta] = await query<{ id: string; status: string; suspended_until: string | null; released_at: string | null }>(
    "SELECT id, status, suspended_until, released_at FROM users WHERE email = ?",
    [email],
  );
  if (!conta) return "sem_conta";
  // Antes da abertura, ou para quem ainda não foi liberado, o link não sai (evita e-mail em massa sem querer).
  if (!podeEntrar(conta, await lerAbertura()).ok) {
    await registrarEmail(conta.id, email, "senha", "barrado");
    return "barrado";
  }
  const r = await enviarLinkSenha(conta.id, email, await criarTokenSenha(conta.id));
  return r === "enviado" ? "enviado" : "falhou";
}
