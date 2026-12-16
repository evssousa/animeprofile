// Comentários da matéria patrocinada [SITE]: o anunciante escolhe (fechados por padrão) e o painel pode travar.
import { exec, query } from "./db";
import { evento } from "./pedidos.server";

export type ModoComentarios = "fechados" | "abertos";

export async function comentariosDoPedido(orderId: number): Promise<{ modo: ModoComentarios; travado: boolean; total: number }> {
  const [r] = await query<{ comments: ModoComentarios; comments_locked: number; total: number }>(
    `SELECT o.comments, o.comments_locked,
            (SELECT COUNT(*) FROM post_comments c WHERE c.post_id = o.post_id AND c.deleted_at IS NULL) total
       FROM sponsored_orders o WHERE o.id = ?`,
    [orderId],
  );
  return { modo: r?.comments ?? "fechados", travado: Boolean(Number(r?.comments_locked)), total: Number(r?.total ?? 0) };
}

/** Grava a escolha. O cliente não muda o que o painel travou: devolve a mensagem de erro. */
export async function definirComentarios(orderId: number, modo: ModoComentarios, quem: "cliente" | "painel"): Promise<string | null> {
  const trava = quem === "cliente" ? " AND comments_locked = 0" : "";
  const r = await exec(`UPDATE sponsored_orders SET comments = ? WHERE id = ?${trava}`, [modo, orderId]);
  if (!r.affected) return "Os comentários foram fechados pela equipe. Responda o e-mail se quiser conversar.";
  await evento(orderId, "comentarios", { modo, quem });
  return null;
}

/** Travar também fecha; destravar devolve a escolha ao anunciante (continua fechado até ele abrir). */
export async function travarComentarios(orderId: number, travar: boolean) {
  await exec(travar ? "UPDATE sponsored_orders SET comments_locked = 1, comments = 'fechados' WHERE id = ?" : "UPDATE sponsored_orders SET comments_locked = 0 WHERE id = ?", [orderId]);
  await evento(orderId, "comentarios", { travado: travar, quem: "painel" });
}

export async function abertosNaMateria(postId: string): Promise<boolean> {
  const [r] = await query<{ n: number }>(
    "SELECT COUNT(*) n FROM posts p JOIN sponsored_orders o ON o.id = p.sponsor_order_id WHERE p.id = ? AND o.comments = 'abertos' AND o.comments_locked = 0",
    [postId],
  );
  return Number(r?.n) > 0;
}
