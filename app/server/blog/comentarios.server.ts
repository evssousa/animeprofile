// O que os comentários (tabela post_comments, a mesma das matérias) têm de próprio no Blog: o post alvo, a contagem e a limpeza.
import type { PoolConnection } from "mysql2/promise";
import { blogUrl } from "~/lib/blog";
import { exec, query } from "../db.server";

export type AlvoBlog = { titulo: string; url: string; autorId: string };

/** Post do Blog publicado e visível, para receber comentário. */
export async function alvoDoBlog(postId: string): Promise<AlvoBlog | null> {
  const [b] = await query<{ title: string; slug: string; author_id: string; autor: string }>(
    `SELECT b.title, b.slug, b.author_id, a.slug AS autor FROM blog_posts b JOIN post_authors a ON a.id = b.author_id AND a.kind = 'user'
      WHERE b.id = ? AND b.status = 'published' AND b.hidden_at IS NULL AND b.published_at <= UTC_TIMESTAMP(3)`,
    [postId],
  );
  return b ? { titulo: b.title, url: blogUrl(b.autor, b.slug), autorId: b.author_id } : null;
}

/** Refaz a contagem que a lista do Blog mostra. Em matéria não faz nada (o id não é de um post do Blog). */
export const contarNoBlog = (postId: string, conn?: PoolConnection) =>
  exec("UPDATE blog_posts SET comments_count = (SELECT COUNT(*) FROM post_comments WHERE post_id = ? AND deleted_at IS NULL AND hidden_at IS NULL) WHERE id = ?", [postId, postId], conn);

/** Antes de apagar um post do Blog: leva os comentários, as curtidas e as denúncias deles. */
export async function apagarComentariosDoPost(conn: PoolConnection, postId: string) {
  await exec("DELETE FROM reports WHERE target_type = 'post_comment' AND target_id IN (SELECT id FROM post_comments WHERE post_id = ?)", [postId], conn);
  await exec("DELETE FROM post_comment_likes WHERE comment_id IN (SELECT id FROM post_comments WHERE post_id = ?)", [postId], conn);
  await exec("DELETE FROM post_comments WHERE post_id = ?", [postId], conn);
}
