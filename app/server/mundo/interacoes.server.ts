// Interações entre bonecos (Buddypoke, docs/plano-quarto-otaku-social.md): enviar (com aviso no sino e missão), listar as
// recebidas, marcar como vistas e quem interagiu. Quem recebe é achado pelo @; o id de ninguém vai para a página.
import { exec, query, tx } from "~/server/db.server";
import { conferirEnvio, frase, interacaoPorId, type TipoInteracao } from "~/lib/mundo/interacoes";
import { notificar } from "~/server/notificacoes/notificacoes.server";
import { registrarEvento } from "~/server/missoes/progresso.server";
import type { Look } from "~/lib/mundo/avatar";
import { obterBonecoDoUsuario } from "./avatares.server";
import { vestiveisDoLook } from "./editor-lugar.server";

const USERNAME = /^[A-Za-z0-9_.-]{1,40}$/;
const nomeDe = (display: string | null, username: string | null) => display?.trim() || username || "Alguém";

type Pessoa = { id: string; nome: string; username: string; retrato: string | null; status: string };

async function pessoaPorUsername(username: string): Promise<Pessoa | null> {
  if (!USERNAME.test(username)) return null;
  const [l] = await query<{ id: string; username: string; display_name: string | null; avatar_url: string | null; face_url: string | null; status: string }>(
    `SELECT u.id, pr.username, pr.display_name, pr.avatar_url, a.face_url, u.status
     FROM profiles pr JOIN users u ON u.id = pr.id LEFT JOIN avatars a ON a.user_id = u.id WHERE pr.username = ? LIMIT 1`,
    [username],
  );
  return l ? { id: l.id, nome: nomeDe(l.display_name, l.username), username: l.username, retrato: l.face_url ?? l.avatar_url ?? null, status: l.status } : null;
}

export type RespostaInteracao = { ok: true; tipo: TipoInteracao; para: string } | { ok: false; erro: string };

/** Manda uma interação de `deId` para o dono do @. */
export async function enviarInteracao(deId: string, paraUsername: string, tipo: string): Promise<RespostaInteracao> {
  const alvo = await pessoaPorUsername(paraUsername);
  if (!alvo || alvo.status !== "ativo") return { ok: false, erro: "Essa pessoa não pode receber interações agora." };
  const [eu] = await query<{ status: string; username: string | null; display_name: string | null }>(
    "SELECT u.status, pr.username, pr.display_name FROM users u LEFT JOIN profiles pr ON pr.id = u.id WHERE u.id = ?",
    [deId],
  );
  if (!eu || eu.status !== "ativo") return { ok: false, erro: "Sua conta não pode fazer isso agora." };
  if (!eu.username) return { ok: false, erro: "Escolha seu @ em Editar perfil para interagir." };
  const [c] = await query<{ noDia: number | string | null; paraEla: number | string | null }>(
    "SELECT COUNT(*) AS noDia, SUM(to_user = ?) AS paraEla FROM room_interactions WHERE from_user = ? AND created_at >= NOW(3) - INTERVAL 1 DAY",
    [alvo.id, deId],
  );
  const erro = conferirEnvio({ tipo, deMim: deId, paraQuem: alvo.id, c: { noDia: Number(c?.noDia ?? 0), paraEla: Number(c?.paraEla ?? 0) } });
  if (erro) return { ok: false, erro };
  const meuNome = nomeDe(eu.display_name, eu.username);
  await tx(async (conn) => {
    await exec("INSERT INTO room_interactions (from_user, to_user, kind) VALUES (?, ?, ?)", [deId, alvo.id, tipo], conn);
    await notificar(conn, alvo.id, { type: `quarto_interacao:${tipo}`, message: frase(meuNome, tipo), link: "/quarto#interacoes" });
  });
  await registrarEvento(deId, "interagir_quarto", { ref: alvo.id });
  return { ok: true, tipo: tipo as TipoInteracao, para: alvo.nome };
}

export type InteracaoRecebida = { id: number; tipo: TipoInteracao; de: { nome: string; username: string | null; retrato: string | null }; quando: string; nova: boolean };

/** As últimas interações recebidas (só as de tipos conhecidos). */
export async function interacoesRecebidas(userId: string, limite = 20): Promise<InteracaoRecebida[]> {
  const linhas = await query<{ id: number; kind: string; created_at: string; seen_at: string | null; username: string | null; display_name: string | null; avatar_url: string | null; face_url: string | null }>(
    `SELECT ri.id, ri.kind, ri.created_at, ri.seen_at, pr.username, pr.display_name, pr.avatar_url, a.face_url
     FROM room_interactions ri JOIN users u ON u.id = ri.from_user LEFT JOIN profiles pr ON pr.id = u.id LEFT JOIN avatars a ON a.user_id = u.id
     WHERE ri.to_user = ? AND u.status = 'ativo' ORDER BY ri.id DESC LIMIT ${Math.max(1, Math.min(limite, 50))}`,
    [userId],
  );
  return linhas
    .filter((l) => interacaoPorId(l.kind))
    .map((l) => ({
      id: Number(l.id),
      tipo: l.kind as TipoInteracao,
      de: { nome: nomeDe(l.display_name, l.username), username: l.username, retrato: l.face_url ?? l.avatar_url ?? null },
      quando: new Date(l.created_at).toISOString(),
      nova: l.seen_at === null,
    }));
}

export async function contarNovas(userId: string): Promise<number> {
  const [r] = await query<{ n: number }>("SELECT COUNT(*) AS n FROM room_interactions WHERE to_user = ? AND seen_at IS NULL", [userId]);
  return Number(r?.n ?? 0);
}

export async function marcarVistas(userId: string): Promise<void> {
  await exec("UPDATE room_interactions SET seen_at = NOW(3) WHERE to_user = ? AND seen_at IS NULL", [userId]);
}

export type BonecoPublico = { nome: string; username: string; look: Look; vestiveis: Awaited<ReturnType<typeof vestiveisDoLook>> };

/** O boneco de um @ (o visual é público: aparece no quarto e no perfil). Null se a conta não está ativa. */
export async function bonecoPublico(username: string): Promise<BonecoPublico | null> {
  const p = await pessoaPorUsername(username);
  if (!p || p.status !== "ativo") return null;
  const b = await obterBonecoDoUsuario(p.id);
  return { nome: p.nome, username: p.username, look: b.look, vestiveis: await vestiveisDoLook(b.look) };
}

export type Amigo ={ nome: string; username: string; retrato: string | null; vezes: number };

/** Quem mais interagiu com a conta nos últimos 30 dias (nos dois sentidos), para "Seus amigos do quarto". */
export async function amigosDoQuarto(userId: string, limite = 8): Promise<Amigo[]> {
  const linhas = await query<{ outro: string; vezes: number | string; username: string | null; display_name: string | null; avatar_url: string | null; face_url: string | null }>(
    `SELECT x.outro, x.vezes, pr.username, pr.display_name, pr.avatar_url, a.face_url FROM (
       SELECT IF(from_user = ?, to_user, from_user) AS outro, COUNT(*) AS vezes FROM room_interactions
       WHERE (from_user = ? OR to_user = ?) AND created_at >= NOW(3) - INTERVAL 30 DAY GROUP BY outro
     ) x JOIN users u ON u.id = x.outro AND u.status = 'ativo' JOIN profiles pr ON pr.id = u.id LEFT JOIN avatars a ON a.user_id = u.id
     WHERE pr.username IS NOT NULL ORDER BY x.vezes DESC LIMIT ${Math.max(1, Math.min(limite, 24))}`,
    [userId, userId, userId],
  );
  return linhas.map((l) => ({ nome: nomeDe(l.display_name, l.username), username: l.username!, retrato: l.face_url ?? l.avatar_url ?? null, vezes: Number(l.vezes) }));
}
