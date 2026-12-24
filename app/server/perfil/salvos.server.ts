// Salvos: matérias (notícias e artigos) e posts do blog que a pessoa guardou. Tabelas post_bookmarks e blog_post_bookmarks
// (as importadas do site antigo entram junto).
import type { Salvo } from "~/lib/salvos";
import { exec, iso, query, sqlDate } from "../db.server";
import { registrarEvento } from "../missoes/progresso.server";

/** `blog: false` deixa de fora os posts do Blog (sistema fechado: os links dariam 404). */
export async function listarSalvos(userId: string, { blog: comBlog = true }: { blog?: boolean } = {}): Promise<Salvo[]> {
  const materias = await query<{ id: string; title: string; excerpt: string | null; slug: string; post_type: string; featured_image: string | null; created_at: string }>(
    `SELECT p.id, p.title, p.excerpt, p.slug, p.post_type, p.featured_image, b.created_at FROM post_bookmarks b JOIN posts p ON p.id = b.post_id
      WHERE b.user_id = ? AND p.status = 'published' AND (p.sponsored_until IS NULL OR p.sponsored_until > UTC_TIMESTAMP(3)) ORDER BY b.created_at DESC LIMIT 200`,
    [userId],
  );
  const blog = !comBlog ? [] : await query<{ id: string; title: string; excerpt: string | null; slug: string; cover_url: string | null; author: string; created_at: string }>(
    `SELECT p.id, p.title, p.excerpt, p.slug, p.cover_url, a.slug AS author, b.created_at FROM blog_post_bookmarks b JOIN blog_posts p ON p.id = b.post_id JOIN post_authors a ON a.id = p.author_id
      WHERE b.user_id = ? AND p.status = 'published' ORDER BY b.created_at DESC LIMIT 200`,
    [userId],
  ).catch(() => []);
  return [
    ...materias.map((m): Salvo => ({ tipo: m.post_type === "article" ? "artigo" : "noticia", id: m.id, titulo: m.title, resumo: m.excerpt ?? "", autor: null, url: `/${m.post_type === "article" ? "artigos" : "noticias"}/${m.slug}`, imagem: m.featured_image, quando: iso(m.created_at)! })),
    ...blog.map((m): Salvo => ({ tipo: "blog", id: m.id, titulo: m.title, resumo: m.excerpt ?? "", autor: m.author, url: `/blog/${m.author}/${m.slug}`, imagem: m.cover_url, quando: iso(m.created_at)! })),
  ].sort((a, b) => b.quando.localeCompare(a.quando));
}

export async function materiaSalva(userId: string, postId: string): Promise<boolean> {
  const [r] = await query<{ n: number }>("SELECT COUNT(*) AS n FROM post_bookmarks WHERE user_id = ? AND post_id = ?", [userId, postId]);
  return Number(r?.n ?? 0) > 0;
}

/** Salva ou tira dos salvos uma notícia ou artigo publicado. Devolve o estado novo, ou null se a matéria não existe. */
export async function alternarMateria(userId: string, postId: string, ligar: boolean): Promise<boolean | null> {
  const [p] = await query<{ id: string }>("SELECT id FROM posts WHERE id = ? AND status = 'published' AND (sponsored_until IS NULL OR sponsored_until > UTC_TIMESTAMP(3))", [postId]);
  if (!p) return null;
  if (ligar) {
    await exec("INSERT IGNORE INTO post_bookmarks (user_id, post_id) VALUES (?, ?)", [userId, postId]);
    await registrarEvento(userId, "salvar_item", { ref: postId });
  } else await exec("DELETE FROM post_bookmarks WHERE user_id = ? AND post_id = ?", [userId, postId]);
  return ligar;
}

export async function removerSalvo(userId: string, tipo: string, id: string) {
  if (tipo === "blog") await exec("DELETE FROM blog_post_bookmarks WHERE user_id = ? AND post_id = ?", [userId, id]);
  else await exec("DELETE FROM post_bookmarks WHERE user_id = ? AND post_id = ?", [userId, id]);
}

/** "Desfazer": guarda de novo com a data original, para voltar ao mesmo lugar da lista. Não conta para missão. */
export async function devolverSalvo(userId: string, tipo: string, id: string, quando: string) {
  const t = Date.parse(quando);
  const data = sqlDate(new Date(Number.isFinite(t) ? Math.min(t, Date.now()) : Date.now()));
  const [tabela, origem] = tipo === "blog" ? ["blog_post_bookmarks", "blog_posts"] : ["post_bookmarks", "posts"];
  await exec(`INSERT IGNORE INTO ${tabela} (user_id, post_id, created_at) SELECT ?, id, ? FROM ${origem} WHERE id = ? AND status = 'published'`, [userId, data, id]);
}
