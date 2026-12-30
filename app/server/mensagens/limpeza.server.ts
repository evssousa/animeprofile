// Limpeza diária das Mensagens (tarefa "limpeza"). Os prazos são os do docs/plano-mensagens.md.
import { exec, query, tx } from "../db.server";

/**
 * Pedido sem resposta, ou recusado, há 30 dias: o texto sai do banco e o pedido some das duas listas. A conversa fica marcada como recusada
 * nos dois casos, para quem pediu não descobrir qual foi. Os importados não entram.
 */
async function pedidosVencidos(): Promise<number> {
  const vencidos = await query<{ id: string }>(
    `SELECT t.id FROM chat_threads t WHERE t.is_group = 0 AND t.status IN ('pedido', 'recusada') AND t.imported_at IS NULL
     AND t.last_message_at < UTC_TIMESTAMP(3) - INTERVAL 30 DAY AND EXISTS (SELECT 1 FROM chat_messages m WHERE m.thread_id = t.id) LIMIT 500`,
  );
  for (const { id } of vencidos) {
    await tx(async (conn) => {
      const [t] = await query<{ status: string; last_seq: number }>("SELECT status, last_seq FROM chat_threads WHERE id = ? FOR UPDATE", [id], conn);
      if (!t || t.status === "aceita") return;
      await exec("DELETE FROM chat_messages WHERE thread_id = ?", [id], conn);
      await exec("UPDATE chat_threads SET status = 'recusada' WHERE id = ?", [id], conn);
      await exec("UPDATE chat_participants SET cleared_seq = ?, last_read_seq = ? WHERE thread_id = ?", [t.last_seq, t.last_seq, id], conn);
    });
  }
  return vencidos.length;
}

export async function limparMensagens() {
  const pedidos = await pedidosVencidos();
  // "Apagar conversa": o que todos os participantes já apagaram sai do banco de verdade.
  const limpas = await exec(
    `DELETE m FROM chat_messages m
     JOIN chat_threads t ON t.id = m.thread_id AND t.is_group = 0
     JOIN (SELECT thread_id, MIN(cleared_seq) AS ate FROM chat_participants GROUP BY thread_id) x ON x.thread_id = m.thread_id
     WHERE m.seq <= x.ate`,
  );
  // Seis meses depois de encerrada, a denúncia fica só como registro, sem texto.
  const trechos = await exec(
    `UPDATE chat_reports c JOIN reports r ON r.id = c.report_id SET c.excerpt = NULL, r.note = NULL
     WHERE r.status <> 'aberta' AND r.resolved_at < UTC_TIMESTAMP(3) - INTERVAL 6 MONTH AND (c.excerpt IS NOT NULL OR r.note IS NOT NULL)`,
  );
  return { pedidosDeConversaVencidos: pedidos, mensagensApagadasPelosDois: limpas.affected, trechosApagados: trechos.affected };
}
