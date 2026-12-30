// Denúncias das Mensagens. Denuncia-se a pessoa, e vai junto uma cópia das últimas mensagens da conversa; a equipe lê só essa cópia, e
// cada abertura fica no registro. Texto de mensagem nunca vai para console, admin_log ou e-mail. docs/plano-mensagens.md.
import { MOTIVOS_MENSAGEM, REGRAS_MENSAGENS, rotuloAnexo, type MotivoMensagem } from "~/lib/mensagens";
import { suspender } from "../admin/contas-admin.server";
import { log } from "../admin/log.server";
import { exec, iso, query, sqlDate, tx } from "../db.server";
import { minhaConversa } from "./comum.server";

type Falha = { ok: false; erro: string; codigo: 400 | 404 | 429 };
const erro = (e: string, codigo: Falha["codigo"] = 400): Falha => ({ ok: false, erro: e, codigo });
const ULTIMAS = 20;

/** Um pedaço do trecho: quem falou (o denunciado ou quem denunciou), quando e o texto (null = já estava apagada). */
export type Trecho = { denunciado: boolean; quando: string; texto: string | null };

/** No trecho, o que veio junto aparece como [Figurinha], [Anime] ou [GIF]. */
const comAnexo = (l: { content: string | null; attach_type: string | null; gif_url: string | null }) => {
  const r = rotuloAnexo(l.attach_type, l.gif_url);
  return [l.content, r && `[${r}]`].filter(Boolean).join(" ");
};

/** Uma denúncia aberta por pessoa e por quem denuncia; depois de resolvida, denunciar de novo reabre com o trecho novo. */
export async function denunciar(eu: string, conversa: string, motivo: string, nota?: string | null, agora = new Date()): Promise<{ ok: true; outro: string } | Falha> {
  if (!(MOTIVOS_MENSAGEM as readonly string[]).includes(motivo)) return erro("Escolha um motivo.");
  return tx(async (conn) => {
    const c = await minhaConversa(eu, conversa, conn, true);
    if (!c) return erro("Conversa não encontrada.", 404);
    const [m] = await query<{ sender_id: string }>("SELECT sender_id FROM chat_messages WHERE thread_id = ? AND sender_id <> ? AND seq > ? LIMIT 1", [conversa, eu, c.cleared_seq], conn);
    if (!m) return erro("Essa pessoa ainda não mandou nada nesta conversa.", 404);
    const outro = m.sender_id;
    const feito = { ok: true as const, outro };
    const [ja] = await query<{ id: number; status: string }>("SELECT id, status FROM reports WHERE target_type = 'mensagem' AND target_id = ? AND reporter_id = ?", [outro, eu], conn);
    if (ja?.status === "aberta") return feito;
    const [dia] = await query<{ n: number }>("SELECT COUNT(*) n FROM reports WHERE reporter_id = ? AND created_at >= ?", [eu, sqlDate(new Date(agora.getTime() - 86_400_000))], conn);
    if (Number(dia?.n) >= REGRAS_MENSAGENS.denunciasDia) return erro("Você já enviou muitas denúncias hoje. Tente amanhã.", 429);
    const linhas = await query<{ sender_id: string; content: string | null; deleted_at: string | null; created_at: string; attach_type: string | null; gif_url: string | null }>(
      "SELECT sender_id, content, deleted_at, created_at, attach_type, gif_url FROM chat_messages WHERE thread_id = ? AND seq > ? ORDER BY seq DESC LIMIT ?",
      [conversa, c.cleared_seq, ULTIMAS],
      conn,
    );
    const trecho = JSON.stringify(linhas.reverse().map((l): Trecho => ({ denunciado: l.sender_id === outro, quando: iso(l.created_at)!, texto: l.deleted_at ? null : comAnexo(l) })));
    const texto = (nota ?? "").trim().slice(0, 300) || null;
    if (ja) {
      await exec("UPDATE reports SET status = 'aberta', reason = ?, note = ?, resolved_by = NULL, resolved_at = NULL, created_at = ? WHERE id = ?", [motivo, texto, sqlDate(agora), ja.id], conn);
      await exec("UPDATE chat_reports SET thread_id = ?, excerpt = ?, created_at = ? WHERE report_id = ?", [conversa, trecho, sqlDate(agora), ja.id], conn);
    } else {
      await exec("INSERT INTO reports (target_type, target_id, reporter_id, reason, note, created_at) VALUES ('mensagem', ?, ?, ?, ?, ?)", [outro, eu, motivo, texto, sqlDate(agora)], conn);
      await exec("INSERT INTO chat_reports (report_id, thread_id, reported_user_id, excerpt, created_at) VALUES (LAST_INSERT_ID(), ?, ?, ?, ?)", [conversa, outro, trecho, sqlDate(agora)], conn);
    }
    return feito;
  });
}

export type Denuncia = {
  id: number;
  motivo: MotivoMensagem;
  nota: string | null;
  quando: string;
  situacao: "aberta" | "resolvida" | "descartada";
  resolvidaEm: string | null;
  temTrecho: boolean;
  denunciado: { id: string; username: string | null; total: number; suspenso: boolean; impedidoAte: string | null };
  quemDenunciou: string | null;
};

/** Abertas: "Risco a menor" primeiro e depois as mais antigas. Resolvidas: as mais novas. */
export async function filaDenuncias(abertas: boolean): Promise<Denuncia[]> {
  const linhas = await query<{
    id: number; reason: MotivoMensagem; note: string | null; created_at: string; status: Denuncia["situacao"]; resolved_at: string | null; tem: number;
    uid: string; username: string | null; total: number; estado: string | null; ate: string | null; quem: string | null;
  }>(
    `SELECT r.id, r.reason, r.note, r.created_at, r.status, r.resolved_at, (c.excerpt IS NOT NULL) AS tem, c.reported_user_id AS uid, p.username,
       (SELECT COUNT(*) FROM chat_reports x WHERE x.reported_user_id = c.reported_user_id) AS total, u.status AS estado,
       p.dm_blocked_until AS ate, q.username AS quem
     FROM reports r JOIN chat_reports c ON c.report_id = r.id
     LEFT JOIN users u ON u.id = c.reported_user_id LEFT JOIN profiles p ON p.id = c.reported_user_id LEFT JOIN profiles q ON q.id = r.reporter_id
     WHERE r.status ${abertas ? "= 'aberta'" : "<> 'aberta'"}
     ORDER BY ${abertas ? "(r.reason = 'menor') DESC, r.created_at" : "r.resolved_at DESC"} LIMIT 100`,
  );
  return linhas.map((l) => {
    const ate = l.ate ? iso(l.ate)! : null;
    return {
      id: Number(l.id),
      motivo: l.reason,
      nota: l.note,
      quando: iso(l.created_at)!,
      situacao: l.status,
      resolvidaEm: l.resolved_at ? iso(l.resolved_at)! : null,
      temTrecho: Boolean(Number(l.tem)),
      denunciado: { id: l.uid, username: l.username, total: Number(l.total), suspenso: l.estado === "suspenso", impedidoAte: ate && Date.parse(ate) > Date.now() ? ate : null },
      quemDenunciou: l.quem,
    };
  });
}

export async function numerosMensagens(): Promise<{ abertas: number; ativas: number; recusados: number }> {
  const [r] = await query<{ abertas: number; ativas: number; recusados: number }>(
    `SELECT (SELECT COUNT(*) FROM reports WHERE target_type = 'mensagem' AND status = 'aberta') AS abertas,
       (SELECT COUNT(*) FROM chat_threads WHERE is_group = 0 AND last_seq > 0 AND last_message_at >= UTC_TIMESTAMP(3) - INTERVAL 7 DAY) AS ativas,
       (SELECT COUNT(*) FROM chat_threads WHERE status = 'recusada' AND last_message_at >= UTC_TIMESTAMP(3) - INTERVAL 7 DAY) AS recusados`,
  );
  return { abertas: Number(r?.abertas ?? 0), ativas: Number(r?.ativas ?? 0), recusados: Number(r?.recusados ?? 0) };
}

async function alvoDe(id: number) {
  const [a] = await query<{ target_id: string; status: string; uid: string; excerpt: unknown }>(
    "SELECT r.target_id, r.status, c.reported_user_id AS uid, c.excerpt FROM reports r JOIN chat_reports c ON c.report_id = r.id WHERE r.id = ?",
    [id],
  );
  return a;
}

/** Abre a cópia do trecho e deixa registrado que foi aberta. */
export async function verTrecho(id: number): Promise<Trecho[] | null> {
  const a = await alvoDe(id);
  if (!a?.excerpt) return null;
  await log(a.uid, "mensagem_denuncia_ver", { denuncia: id });
  // O MySQL devolve a coluna JSON pronta; o MariaDB, como texto.
  return (typeof a.excerpt === "string" ? JSON.parse(a.excerpt) : a.excerpt) as Trecho[];
}

export const DECISOES = ["descartar", "impedir7", "impedir30", "suspender"] as const;
export type Decisao = (typeof DECISOES)[number];

/** A decisão vale para todas as denúncias abertas contra a mesma pessoa. */
export async function decidir(id: number, decisao: string, motivo: string): Promise<{ ok: true } | Falha> {
  if (!(DECISOES as readonly string[]).includes(decisao)) return erro("Escolha o que fazer.");
  const m = motivo.trim().slice(0, 500);
  if (!m) return erro("Escreva o motivo da decisão.");
  const a = await alvoDe(id);
  if (!a || a.status !== "aberta") return erro("Essa denúncia já foi resolvida.", 404);
  if (decisao === "suspender") await suspender(a.uid, null, m);
  else if (decisao === "descartar") await log(a.uid, "mensagem_denuncia_descartar", { denuncia: id }, m);
  else {
    const dias = decisao === "impedir7" ? 7 : 30;
    await exec(`UPDATE profiles SET dm_blocked_until = UTC_TIMESTAMP(3) + INTERVAL ${dias} DAY WHERE id = ?`, [a.uid]);
    await log(a.uid, "mensagem_impedir", { denuncia: id, dias }, m);
  }
  await exec("UPDATE reports SET status = ?, resolved_by = 'admin', resolved_at = UTC_TIMESTAMP(3) WHERE target_type = 'mensagem' AND target_id = ? AND status = 'aberta'", [decisao === "descartar" ? "descartada" : "resolvida", a.target_id]);
  return { ok: true };
}
