// A conta do administrador no banco. O admin das variáveis (ADMIN_*) não tem linha em `users`, então não teria perfil, carteira,
// check-in nem coleção. Aqui ele ganha uma conta de verdade (a que já existe com o e-mail do ADMIN_EMAIL, ou uma nova) para ver e
// usar o site como qualquer usuário, antes de liberar as contas. Ela entra mesmo com a abertura "fechado".
import { randomUUID } from "node:crypto";
import { adminConfig } from "../admin/auth.server";
import { exec, hasDatabase, query } from "../db.server";

export type ContaAdmin = { userId: string; nome: string; username: string | null; avatar: string | null };

let memo: { email: string; conta: ContaAdmin; ate: number } | null = null;

/** Só para os testes. */
export const esquecerContaAdmin = () => {
  memo = null;
};

type Linha = { id: string; username: string | null; display_name: string | null; avatar_url: string | null };

async function ler(email: string): Promise<Linha | undefined> {
  const [r] = await query<Linha>("SELECT u.id, p.username, p.display_name, p.avatar_url FROM users u LEFT JOIN profiles p ON p.id = u.id WHERE u.email = ?", [email]);
  return r;
}

/** Acha ou cria a conta do admin (e carteira, papel e @). Devolve null sem banco ou sem ADMIN_EMAIL. */
export async function contaDoAdmin(): Promise<ContaAdmin | null> {
  if (!hasDatabase()) return null;
  const cfg = adminConfig();
  if (!cfg.email) return null;
  if (memo && memo.email === cfg.email && memo.ate > Date.now()) return memo.conta;
  try {
    let r = await ler(cfg.email);
    if (!r) {
      const id = randomUUID();
      await exec("INSERT IGNORE INTO users (id, email, status, origin, released_at, email_confirmed_at) VALUES (?, ?, 'ativo', 'novo', UTC_TIMESTAMP(3), UTC_TIMESTAMP(3))", [id, cfg.email]);
      r = await ler(cfg.email);
    }
    if (!r) return null;
    // Sempre liberada e ativa (a conta do dono não pode ficar de fora da própria lista).
    await exec("UPDATE users SET released_at = COALESCE(released_at, UTC_TIMESTAMP(3)), terms_version = COALESCE(terms_version, 'admin'), terms_accepted_at = COALESCE(terms_accepted_at, UTC_TIMESTAMP(3)) WHERE id = ?", [r.id]);
    await exec("INSERT IGNORE INTO wallets (user_id) VALUES (?)", [r.id]);
    await exec("INSERT IGNORE INTO user_roles (user_id, role) VALUES (?, 'admin')", [r.id]);
    if (!r.username) {
      const [livre] = await query<{ id: string }>("SELECT id FROM profiles WHERE username = ?", [cfg.username]);
      const username = livre ? `${cfg.username}-${r.id.slice(0, 4)}` : cfg.username;
      await exec("INSERT INTO profiles (id, username, display_name) VALUES (?, ?, 'Anime Profile') ON DUPLICATE KEY UPDATE username = COALESCE(username, VALUES(username)), display_name = COALESCE(display_name, VALUES(display_name))", [r.id, username]);
      r = (await ler(cfg.email))!;
    }
    const conta = { userId: r.id, nome: r.display_name?.trim() || r.username || "Anime Profile", username: r.username, avatar: r.avatar_url };
    memo = { email: cfg.email, conta, ate: Date.now() + 60_000 };
    return conta;
  } catch (e) {
    console.error(`[conta-admin] ${String((e as Error)?.message ?? e).slice(0, 160)}`);
    return null;
  }
}
