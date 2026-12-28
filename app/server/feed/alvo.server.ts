// O que os comentários (tabela post_comments) têm de próprio numa publicação do Feed: o alvo, a contagem e a limpeza.
import type { PoolConnection } from "mysql2/promise";
import { publicacaoUrl, tituloDaPublicacao } from "~/lib/feed";
import { contarNoBlog } from "../blog/comentarios.server";
import { exec, query } from "../db.server";
import { haBloqueio } from "../social/bloqueio.server";

/** Publicação visível que `userId` pode responder (bloqueio de qualquer lado = não existe). */
export async function alvoDoFeed(postId: string, userId: string): Promise<{ titulo: string; url: string; autorId: string } | null> {
  const [p] = await query<{ id: string; content: string; spoiler: number; author_id: string }>(
    `SELECT f.id, f.content, f.spoiler, f.author_id FROM feed_posts f JOIN users u ON u.id = f.author_id
      WHERE f.id = ? AND f.deleted_at IS NULL AND f.hidden_at IS NULL AND u.status = 'ativo' AND u.deletion_requested_at IS NULL`,
    [postId],
  );
  if (!p || (p.author_id !== userId && (await haBloqueio(userId, p.author_id)))) return null;
  return { titulo: tituloDaPublicacao({ texto: p.content, spoiler: Boolean(Number(p.spoiler)) }), url: publicacaoUrl(p.id), autorId: p.author_id };
}

/** Refaz a contagem de comentários do alvo, seja post do Blog ou publicação do Feed (em matéria não faz nada: os ids são UUID). */
export async function contarComentarios(postId: string, conn?: PoolConnection) {
  await contarNoBlog(postId, conn);
  await exec("UPDATE feed_posts SET comments_count = (SELECT COUNT(*) FROM post_comments WHERE post_id = ? AND deleted_at IS NULL AND hidden_at IS NULL) WHERE id = ?", [postId, postId], conn);
}
