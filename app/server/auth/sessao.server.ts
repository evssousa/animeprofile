// Sessão dos usuários (tabela sessions). Cookie `ap_session` com 32 bytes aleatórios; no banco só o sha256.
// O marcador `ap_logado=1` (hintCookie) avisa o navegador de que vale perguntar a /api/eu.
import { createHash, randomBytes } from "node:crypto";
import { exec, query } from "../db.server";
import { hintCookie } from "../admin/auth.server";
import { clientIp } from "../http.server";
import { lerAbertura, podeEntrar } from "./abertura.server";
import { hash16 } from "./senha.server";

export const SESSAO_COOKIE = "ap_session";
const DIAS = 60;
const MAXAGE = DIAS * 24 * 3600;

/** Id da sessão no banco (sha256 do cookie). */
export const idDaSessao = (t: string) => createHash("sha256").update(t).digest("hex");
const sha = (t: string) => createHash("sha256").update(t).digest("hex");

function cookieSessao(token: string | null) {
  const base = `${SESSAO_COOKIE}=${token ?? ""}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${token ? MAXAGE : 0}`;
  return process.env.NODE_ENV === "production" ? `${base}; Secure` : base;
}

export function tokenDoCookie(request: Request): string | null {
  const m = new RegExp(`(?:^|; )${SESSAO_COOKIE}=([A-Za-z0-9_-]{20,80})`).exec(request.headers.get("Cookie") ?? "");
  return m?.[1] ?? null;
}

export async function criarSessao(userId: string, request: Request): Promise<{ cookies: string[] }> {
  const token = randomBytes(32).toString("base64url");
  await exec(
    `INSERT INTO sessions (id, user_id, expires_at, ip_hash, user_agent) VALUES (?,?, UTC_TIMESTAMP(3) + INTERVAL ${DIAS} DAY, ?, ?)`,
    [sha(token), userId, hash16(clientIp(request) || "local"), (request.headers.get("user-agent") ?? "").slice(0, 160) || null],
  );
  await exec("UPDATE users SET last_login_at = UTC_TIMESTAMP(3) WHERE id = ?", [userId]);
  return { cookies: [cookieSessao(token), hintCookie([]).replace(/Max-Age=\d+/, `Max-Age=${MAXAGE}`)] };
}

export type SessaoUsuario = {
  userId: string;
  nome: string;
  username: string | null;
  avatar: string | null;
  termsVersion: string | null;
  /** Tem o papel "author" (escreve em /publicacoes). Lido a cada pedido: tirar o papel vale na hora. */
  autor: boolean;
};

type Linha = {
  user_id: string;
  status: string;
  suspended_until: string | null;
  released_at: string | null;
  terms_version: string | null;
  username: string | null;
  display_name: string | null;
  avatar_url: string | null;
  renovar: number;
  autor: number;
};

/** Quem é o usuário desta sessão, ou null (sem cookie, vencida, conta suspensa, fora da lista ou site fechado). */
export async function lerSessao(request: Request): Promise<SessaoUsuario | null> {
  const token = tokenDoCookie(request);
  if (!token) return null;
  const modo = await lerAbertura();
  if (modo === "fechado") return null;
  const [r] = await query<Linha>(
    `SELECT s.user_id, u.status, u.suspended_until, u.released_at, u.terms_version, p.username, p.display_name, p.avatar_url,
            EXISTS (SELECT 1 FROM user_roles ur WHERE ur.user_id = u.id AND ur.role = 'author') AS autor,
            (s.last_seen_at < UTC_TIMESTAMP(3) - INTERVAL 1 HOUR) AS renovar
       FROM sessions s JOIN users u ON u.id = s.user_id LEFT JOIN profiles p ON p.id = u.id
      WHERE s.id = ? AND s.expires_at > UTC_TIMESTAMP(3)`,
    [sha(token)],
  );
  if (!r || !podeEntrar(r, modo).ok) return null;
  if (Number(r.renovar)) await exec(`UPDATE sessions SET last_seen_at = UTC_TIMESTAMP(3), expires_at = UTC_TIMESTAMP(3) + INTERVAL ${DIAS} DAY WHERE id = ?`, [sha(token)]);
  const nome = r.display_name?.trim() || r.username || "Otaku";
  return { userId: r.user_id, nome, username: r.username, avatar: r.avatar_url, termsVersion: r.terms_version, autor: !!Number(r.autor) };
}

/** Apaga a sessão deste navegador e devolve os cookies zerados. */
export async function encerrarSessao(request: Request): Promise<string[]> {
  const token = tokenDoCookie(request);
  if (token) await exec("DELETE FROM sessions WHERE id = ?", [sha(token)]);
  return [cookieSessao(null), hintCookie(null)];
}

/** Derruba todas as sessões de uma conta (ou de todas, sem `userId`). Devolve quantas. */
export async function encerrarTodas(userId?: string): Promise<number> {
  const r = userId ? await exec("DELETE FROM sessions WHERE user_id = ?", [userId]) : await exec("DELETE FROM sessions");
  return r.affected;
}

/** Derruba as sessões da conta menos a atual (`idAtual` = idDaSessao do cookie; sem ele, todas). */
export async function encerrarOutras(userId: string, idAtual: string | null): Promise<number> {
  const r = idAtual ? await exec("DELETE FROM sessions WHERE user_id = ? AND id <> ?", [userId, idAtual]) : await exec("DELETE FROM sessions WHERE user_id = ?", [userId]);
  return r.affected;
}
