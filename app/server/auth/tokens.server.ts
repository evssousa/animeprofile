// Links de criar/recuperar senha: token de 32 bytes, no banco só o sha256; 30 min, uso único.
import { createHash, randomBytes } from "node:crypto";
import { exec, query } from "../db.server";

const sha = (t: string) => createHash("sha256").update(t).digest("hex");
export const VALIDADE_MIN = 30;

export async function criarTokenSenha(userId: string): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  // Um link novo invalida os anteriores ainda abertos.
  await exec("UPDATE auth_tokens SET used_at = UTC_TIMESTAMP(3) WHERE user_id = ? AND kind = 'senha' AND used_at IS NULL", [userId]);
  await exec(`INSERT INTO auth_tokens (id, user_id, kind, expires_at) VALUES (?,?, 'senha', UTC_TIMESTAMP(3) + INTERVAL ${VALIDADE_MIN} MINUTE)`, [sha(token), userId]);
  return token;
}

export type EstadoToken = "ok" | "invalido" | "vencido" | "usado";

export async function estadoToken(token: string): Promise<{ estado: EstadoToken; userId?: string }> {
  if (!/^[A-Za-z0-9_-]{20,80}$/.test(token)) return { estado: "invalido" };
  const [r] = await query<{ user_id: string; usado: number; vencido: number }>(
    "SELECT user_id, used_at IS NOT NULL AS usado, expires_at < UTC_TIMESTAMP(3) AS vencido FROM auth_tokens WHERE id = ? AND kind = 'senha'",
    [sha(token)],
  );
  if (!r) return { estado: "invalido" };
  if (Number(r.usado)) return { estado: "usado" };
  if (Number(r.vencido)) return { estado: "vencido" };
  return { estado: "ok", userId: r.user_id };
}

/** Marca como usado; só devolve true para quem chegou primeiro (duas abas não usam o mesmo link). */
export async function consumirToken(token: string): Promise<boolean> {
  const r = await exec("UPDATE auth_tokens SET used_at = UTC_TIMESTAMP(3) WHERE id = ? AND used_at IS NULL AND expires_at > UTC_TIMESTAMP(3)", [sha(token)]);
  return r.affected === 1;
}
