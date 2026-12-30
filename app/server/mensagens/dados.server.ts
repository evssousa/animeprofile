// As Mensagens na conta da pessoa: o que vai em "Baixar meus dados" e o que some quando ela exclui a conta. docs/plano-mensagens.md.
import type { PoolConnection } from "mysql2/promise";
import { query } from "../db.server";

/** Só o que a própria pessoa escreveu; do outro lado, apenas o @. O que os outros escreveram é dado deles. */
export async function exportarMensagens(userId: string) {
  const conversas = await query<{ id: string; grupo: number; titulo: string | null; com: string | null }>(
    `SELECT t.id, t.is_group AS grupo, t.title AS titulo,
       (SELECT pr.username FROM chat_participants o JOIN profiles pr ON pr.id = o.user_id WHERE o.thread_id = t.id AND o.user_id <> p.user_id LIMIT 1) AS com
     FROM chat_participants p JOIN chat_threads t ON t.id = p.thread_id WHERE p.user_id = ? ORDER BY t.last_message_at DESC`,
    [userId],
  );
  const enviadas = await query<{ thread_id: string; content: string | null; attach_type: string | null; attach_id: string | null; gif_url: string | null; created_at: string }>(
    "SELECT thread_id, content, attach_type, attach_id, gif_url, created_at FROM chat_messages WHERE sender_id = ? AND deleted_at IS NULL ORDER BY created_at LIMIT 20000",
    [userId],
  );
  const votos = await query<{ question: string; options: unknown; option_index: number }>(
    "SELECT e.question, e.options, v.option_index FROM chat_poll_votes v JOIN chat_polls e ON e.id = v.poll_id WHERE v.user_id = ?",
    [userId],
  );
  return {
    conversas: conversas.map((c) => ({
      ...(Number(c.grupo) ? { grupo: c.titulo || "Grupo" } : { com: c.com ?? "conta removida" }),
      enviadas: enviadas
        .filter((m) => m.thread_id === c.id)
        .map((m) => ({ quando: m.created_at, texto: m.content || null, ...(m.attach_type ? { [m.attach_type]: m.attach_id } : {}), ...(m.gif_url ? { gif: m.gif_url } : {}) })),
    })),
    votos_em_enquetes: votos.map((v) => {
      const o = (typeof v.options === "string" ? JSON.parse(v.options) : v.options) as unknown[];
      return { pergunta: v.question, escolha: String(o?.[Number(v.option_index)] ?? "") };
    }),
  };
}

/**
 * Parte das Mensagens na exclusão da conta (dentro da transação dela). Apaga o que a pessoa mandou e os votos, esvazia as enquetes dela
 * e acerta o número da última mensagem, para não sobrar linha vazia na lista de quem ficou. Ninguém escreve mais nessas conversas.
 */
export async function apagarMensagensDaConta(userId: string, conn: PoolConnection): Promise<void> {
  const mexidas = (await query<{ id: string }>("SELECT DISTINCT thread_id AS id FROM chat_messages WHERE sender_id = ?", [userId], conn)).map((t) => t.id);
  // Pedidos sem resposta, mandados ou recebidos, ficam recusados. Precisa rodar antes de a conta sair dos participantes.
  await conn.query(
    "UPDATE chat_threads t JOIN chat_participants p ON p.thread_id = t.id SET t.status = 'recusada' WHERE p.user_id = ? AND t.is_group = 0 AND t.status = 'pedido'",
    [userId],
  );
  await conn.query("DELETE FROM chat_messages WHERE sender_id = ?", [userId]);
  await conn.query("DELETE FROM chat_poll_votes WHERE user_id = ?", [userId]);
  await conn.query("UPDATE chat_polls SET question = 'Enquete apagada', options = '[]' WHERE created_by = ?", [userId]);
  if (mexidas.length)
    await conn.query(
      "UPDATE chat_threads t SET t.last_seq = COALESCE((SELECT MAX(m.seq) FROM chat_messages m WHERE m.thread_id = t.id), 0), t.rev = t.rev + 1 WHERE t.id IN (?)",
      [mexidas],
    );
}
