// Biblioteca de mídias do editor de Posts: as imagens que já foram usadas nas notícias e artigos do site (capa e imagens do
// texto), das matérias mais novas para as mais antigas, com busca pelo título da matéria. Sem tabela própria: lê de `posts`.
import { query } from "../db.server";
import { imagensDaMateria } from "../robot/artigos/artigo";

export type Midia = { url: string; legenda: string | null; materia: string; capa: boolean };
const POSTS_POR_PAGINA = 24;

export async function listarMidias(opts: { q?: string; pagina?: number; anime?: number | null; dono?: string }): Promise<{ itens: Midia[]; mais: boolean }> {
  const q = (opts.q ?? "").trim().slice(0, 80);
  const pagina = Math.max(0, Math.min(200, Math.floor(opts.pagina ?? 0)));
  const where: string[] = ["(featured_image IS NOT NULL OR content_html LIKE '%<img%')"];
  const params: unknown[] = [];
  if (q) {
    where.push("(title LIKE ? OR slug LIKE ?)");
    params.push(`%${q}%`, `%${q.replace(/\s+/g, "-")}%`);
  }
  if (opts.anime) {
    where.push("anilist_id = ?");
    params.push(opts.anime);
  }
  // Autor: não vê imagens nem títulos de matérias dos outros que ainda não foram ao ar.
  if (opts.dono !== undefined) {
    where.push("(status = 'published' OR author_id = ?)");
    params.push(opts.dono);
  }
  const rows = await query<{ title: string; featured_image: string | null; content_html: string | null }>(
    `SELECT title, featured_image, content_html FROM posts WHERE ${where.join(" AND ")}
      ORDER BY COALESCE(published_at, updated_at) DESC LIMIT ${POSTS_POR_PAGINA + 1} OFFSET ${pagina * POSTS_POR_PAGINA}`,
    params,
  );
  const vistos = new Set<string>();
  const itens: Midia[] = [];
  for (const r of rows.slice(0, POSTS_POR_PAGINA)) {
    for (const [i, img] of imagensDaMateria({ capa: r.featured_image, html: r.content_html ?? "" }).entries()) {
      if (vistos.has(img.url)) continue;
      vistos.add(img.url);
      itens.push({ url: img.url, legenda: img.legenda, materia: r.title, capa: i === 0 && img.url === r.featured_image });
    }
  }
  return { itens, mais: rows.length > POSTS_POR_PAGINA };
}
