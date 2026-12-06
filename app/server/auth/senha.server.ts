// Senhas dos usuários: confere o bcrypt do Supabase ($2a/$2b/$2y) e o scrypt novo; regrava em scrypt no 1º login certo.
// Limites de tentativa por banco (login_attempts), com IP e identificador só em hash curto.
import { createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import { exec, query } from "../db.server";
import { hashPassword, verifyPassword } from "../admin/hash";

export { hashPassword };

export async function conferirSenha(hash: string | null | undefined, senha: string): Promise<boolean> {
  if (!hash) return false;
  if (hash.startsWith("$2")) {
    try {
      return await bcrypt.compare(senha, hash);
    } catch {
      return false;
    }
  }
  return verifyPassword(senha, hash);
}

/** Hash falso (gerado uma vez) para gastar o mesmo tempo quando a conta não existe: não revela quem tem conta pelo tempo de resposta. */
let falso: string | undefined;
export const hashFalso = () => (falso ??= bcrypt.hashSync("senha-que-ninguem-tem", 10));

export async function regravarSeBcrypt(userId: string, hash: string | null | undefined, senha: string) {
  if (!hash?.startsWith("$2")) return;
  await exec("UPDATE users SET password_hash = ?, edited_at = UTC_TIMESTAMP(3) WHERE id = ? AND password_hash = ?", [await hashPassword(senha), userId, hash]);
}

export function hash16(valor: string) {
  return createHash("sha256").update(`${valor}|${process.env.SESSION_SECRET ?? ""}`).digest("hex").slice(0, 16);
}

export const LIMITE_IP = 10;
export const LIMITE_IDENT = 8;
const JANELA_MIN = 15;

/** Pura: passou do limite de falhas? */
export const estourou = (falhasIp: number, falhasIdent: number) => falhasIp >= LIMITE_IP || falhasIdent >= LIMITE_IDENT;

export async function limiteLogin(ip: string, ident: string): Promise<boolean> {
  const [r] = await query<{ ip: number; ident: number }>(
    `SELECT SUM(ip_hash = ?) AS ip, SUM(ident_hash = ?) AS ident FROM login_attempts
     WHERE ok = 0 AND created_at > UTC_TIMESTAMP(3) - INTERVAL ${JANELA_MIN} MINUTE AND (ip_hash = ? OR ident_hash = ?)`,
    [hash16(ip), hash16(ident), hash16(ip), hash16(ident)],
  );
  return estourou(Number(r?.ip ?? 0), Number(r?.ident ?? 0));
}

export async function registrarTentativa(ip: string, ident: string, ok: boolean, motivo: string | null, userId: string | null = null) {
  await exec("INSERT INTO login_attempts (ip_hash, ident_hash, ok, motivo, user_id) VALUES (?,?,?,?,?)", [hash16(ip), hash16(ident), ok ? 1 : 0, motivo, userId]);
}
