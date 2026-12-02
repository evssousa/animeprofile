// Só para testes: grava um "retrato" do blog do site antigo (a importação saiu do app; docs/plano-blog-usuarios.md, passo 1).
import type { RowDataPacket } from "mysql2/promise";
import { stripMarkdown } from "~/lib/blog";
import { query, tx } from "~/server/db.server";
import { toSqlDate, upsert } from "~/server/content/import-old.server";
import { readingMinutes } from "~/server/content/sanitize.server";
import { markdownToHtml } from "~/server/blog/markdown.server";


export type OldBlogSnapshot = {
  blog_posts?: {
    id: string; author_id: string; slug: string; title: string; content: unknown; excerpt: string | null; cover_url: string | null; focus_keyword: string | null;
    status: string; promoted_post_id: string | null; views_count: number | null; likes_count: number | null; claps_count: number | null;
    bookmarks_count: number | null; comments_count: number | null; quality_score: number | null; published_at: string | null; created_at: string; updated_at: string;
  }[];
  blog_categories?: { id: string; user_id: string; name: string; slug: string }[];
  blog_tags?: { id: string; user_id: string; name: string; slug: string }[];
  blog_post_categories?: { blog_post_id: string; category_id: string }[];
  blog_post_tags?: { blog_post_id: string; tag_id: string }[];
  blog_post_comments?: { id: string; blog_post_id: string; author_id: string; parent_id: string | null; content: string; created_at: string }[];
};

async function replaceLinks(conn: import("mysql2/promise").PoolConnection, table: string, col: string, rows: [string, string][]) {
  await conn.query(`DELETE FROM ${table}`);
  for (let i = 0; i < rows.length; i += 500) {
    const chunk = rows.slice(i, i + 500);
    await conn.query(`INSERT IGNORE INTO ${table} (blog_post_id, ${col}) VALUES ${chunk.map(() => "(?, ?)").join(", ")}`, chunk.flat());
  }
}

/** Grava o blog do retrato. Precisa rodar depois de post_authors (os autores vêm do applySnapshot). */
export async function seedBlog(s: OldBlogSnapshot) {
  const skipped: string[] = [];
  const known = new Set((await query<{ id: string }>("SELECT id FROM post_authors WHERE kind = 'user'")).map((r) => r.id));
  const rows: Record<string, unknown>[] = [];
  for (const p of s.blog_posts ?? []) {
    if (p.status !== "published") continue;
    if (typeof p.content !== "string" || !p.content.trim()) {
      skipped.push(`${p.slug}: conteúdo que não é texto`);
      continue;
    }
    if (!known.has(p.author_id)) {
      skipped.push(`${p.slug}: autor desconhecido`);
      continue;
    }
    const html = markdownToHtml(p.content);
    rows.push({
      id: p.id,
      author_id: p.author_id,
      slug: p.slug,
      title: p.title.slice(0, 300),
      excerpt: stripMarkdown(p.excerpt).slice(0, 300) || null,
      content_md: p.content,
      content_html: html,
      cover_url: p.cover_url,
      focus_keyword: p.focus_keyword,
      status: "published",
      promoted_post_id: p.promoted_post_id,
      views_count: p.views_count ?? 0,
      likes_count: p.likes_count ?? 0,
      claps_count: p.claps_count ?? 0,
      bookmarks_count: p.bookmarks_count ?? 0,
      comments_count: p.comments_count ?? 0,
      quality_score: p.quality_score ?? 0,
      reading_minutes: readingMinutes(html),
      published_at: toSqlDate(p.published_at),
      created_at: toSqlDate(p.created_at),
      updated_at: toSqlDate(p.updated_at),
    });
  }
  const ids = new Set(rows.map((r) => r.id as string));
  const cats = s.blog_categories ?? [];
  const tags = s.blog_tags ?? [];
  const comments = (s.blog_post_comments ?? []).filter((c) => ids.has(c.blog_post_id) && known.has(c.author_id) && c.content?.trim());

  await tx(async (conn) => {
    await upsert(conn, "blog_posts", rows, ["id"]);
    await upsert(conn, "blog_categories", cats, ["id"]);
    await upsert(conn, "blog_tags", tags, ["id"]);
    await replaceLinks(conn, "blog_post_categories", "category_id", (s.blog_post_categories ?? []).filter((r) => ids.has(r.blog_post_id)).map((r) => [r.blog_post_id, r.category_id]));
    await replaceLinks(conn, "blog_post_tags", "tag_id", (s.blog_post_tags ?? []).filter((r) => ids.has(r.blog_post_id)).map((r) => [r.blog_post_id, r.tag_id]));
    await conn.query("DELETE FROM blog_post_comments");
    await upsert(
      conn,
      "blog_post_comments",
      comments.map((c) => ({ id: c.id, blog_post_id: c.blog_post_id, author_id: c.author_id, parent_id: c.parent_id, content: c.content.trim().slice(0, 5000), created_at: toSqlDate(c.created_at) })),
      ["id"],
    );
    // O que saiu do site antigo sai daqui.
    const prune = async (table: string, keep: Set<string>) => {
      const [existing] = await conn.query<RowDataPacket[]>(`SELECT id FROM ${table}`);
      const gone = existing.map((r) => r.id as string).filter((id) => !keep.has(id));
      for (let i = 0; i < gone.length; i += 500) await conn.query(`DELETE FROM ${table} WHERE id IN (?)`, [gone.slice(i, i + 500)]);
    };
    await prune("blog_posts", ids);
    await prune("blog_categories", new Set(cats.map((c) => c.id)));
    await prune("blog_tags", new Set(tags.map((t) => t.id)));
  });
  return { posts: rows.length, comentarios: comments.length, pulados: skipped.slice(0, 10) };
}

