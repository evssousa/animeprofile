// Moderação do blog dos usuários (/admin/blog): lista com abas, números e as ações da equipe (esconder, reexibir, voltar para rascunho,
// apagar, destacar, tornar artigo). Toda ação grava em blog_moderation_log. docs/plano-blog-usuarios.md, passo 21.
import { apagarComentariosDoPost } from "../blog/comentarios.server";
import type { RowDataPacket } from "mysql2/promise";
import { iso, query, sqlDate, tx, uuidv7 } from "../db.server";
import { slugDoTexto } from "~/lib/blog-regras";
import { denunciasAbertasPorPost } from "../blog/leitor.server";

export type AbaAdmin = "publicados" | "podem" | "artigo" | "escondidos" | "rascunhos" | "denunciados";
export type OrdemAdmin = "recentes" | "qualidade" | "leituras";

export type PostAdmin = {
  id: string; titulo: string; slug: string; capaUrl: string | null; status: "draft" | "published"; publishedAt: string | null; updatedAt: string;
  autor: { id: string; nome: string; slug: string }; leituras: number; curtidas: number; comentarios: number; qualidade: number;
  hiddenAt: string | null; hiddenReason: string | null; featuredAt: string | null; promovidoPara: string | null;
  denuncias: { motivo: string; nota: string | null; quando: string }[];
};

const FILTRO: Record<AbaAdmin, string> = {
  publicados: "b.status = 'published' AND b.hidden_at IS NULL",
  podem: "b.status = 'published' AND b.hidden_at IS NULL AND b.promoted_post_id IS NULL AND b.quality_score >= 60",
  artigo: "b.promoted_post_id IS NOT NULL",
  escondidos: "b.hidden_at IS NOT NULL",
  rascunhos: "b.status = 'draft' AND b.hidden_at IS NULL",
  denunciados: "EXISTS (SELECT 1 FROM reports r WHERE r.target_type = 'blog_post' AND r.target_id = b.id AND r.status = 'aberta')",
};

const ORDEM: Record<OrdemAdmin, string> = {
  recentes: "COALESCE(b.published_at, b.updated_at) DESC, b.id DESC",
  qualidade: "b.quality_score DESC, b.views_count DESC, b.id DESC",
  leituras: "b.views_count DESC, b.id DESC",
};

export type NumerosAdmin = { publicados: number; autores: number; leituras: number; artigos: number; podem: number; escondidos: number; rascunhos: number; denunciados: number };

export async function numerosBlogAdmin(): Promise<NumerosAdmin> {
  const [r] = await query<RowDataPacket>(
    `SELECT SUM(status = 'published' AND hidden_at IS NULL) AS pub, COUNT(DISTINCT CASE WHEN status = 'published' AND hidden_at IS NULL THEN author_id END) AS autores,
            COALESCE(SUM(CASE WHEN status = 'published' AND hidden_at IS NULL THEN views_count END), 0) AS leituras, SUM(promoted_post_id IS NOT NULL) AS artigos,
            SUM(status = 'published' AND hidden_at IS NULL AND promoted_post_id IS NULL AND quality_score >= 60) AS podem, SUM(hidden_at IS NOT NULL) AS esc,
            SUM(status = 'draft' AND hidden_at IS NULL) AS rasc FROM blog_posts`,
  );
  const [d] = await query<RowDataPacket>("SELECT COUNT(DISTINCT target_id) AS n FROM reports WHERE target_type = 'blog_post' AND status = 'aberta'");
  return {
    publicados: Number(r?.pub ?? 0), autores: Number(r?.autores ?? 0), leituras: Number(r?.leituras ?? 0), artigos: Number(r?.artigos ?? 0),
    podem: Number(r?.podem ?? 0), escondidos: Number(r?.esc ?? 0), rascunhos: Number(r?.rasc ?? 0), denunciados: Number(d?.n ?? 0),
  };
}

export async function listarBlogAdmin(f: { aba: AbaAdmin; ordem?: OrdemAdmin; q?: string; limite?: number }): Promise<PostAdmin[]> {
  const params: unknown[] = [];
  let busca = "";
  const q = (f.q ?? "").trim().slice(0, 60);
  if (q) {
    const like = `%${q.replace(/[%_\\]/g, (c) => `\\${c}`)}%`;
    busca = " AND (b.title LIKE ? OR a.slug LIKE ? OR a.name LIKE ?)";
    params.push(like, like, like);
  }
  const rows = await query<RowDataPacket>(
    `SELECT b.id, b.title, b.slug, b.cover_url, b.status, b.published_at, b.updated_at, b.views_count, b.likes_count, b.claps_count, b.comments_count, b.quality_score,
            b.hidden_at, b.hidden_reason, b.featured_at, b.promoted_post_id, a.id AS a_id, a.name AS a_name, a.slug AS a_slug
     FROM blog_posts b JOIN post_authors a ON a.id = b.author_id WHERE ${FILTRO[f.aba]}${busca} ORDER BY ${ORDEM[f.ordem ?? "recentes"]} LIMIT ?`,
    [...params, Math.min(200, f.limite ?? 100)],
  );
  const den = await denunciasAbertasPorPost();
  return rows.map((r) => ({
    id: r.id, titulo: r.title, slug: r.slug, capaUrl: r.cover_url, status: r.status === "published" ? "published" : "draft", publishedAt: iso(r.published_at) ?? null, updatedAt: iso(r.updated_at) ?? "",
    autor: { id: r.a_id, nome: r.a_name, slug: r.a_slug }, leituras: Number(r.views_count), curtidas: Number(r.likes_count) + Number(r.claps_count), comentarios: Number(r.comments_count),
    qualidade: Number(r.quality_score), hiddenAt: iso(r.hidden_at) ?? null, hiddenReason: r.hidden_reason, featuredAt: iso(r.featured_at) ?? null, promovidoPara: r.promoted_post_id, denuncias: den.get(r.id) ?? [],
  }));
}

export type ResultadoModeracao = { ok: true; artigoId?: string } | { ok: false; erro: string };
const ID = /^[0-9a-f-]{36}$/;
const motivoLimpo = (m: string | null | undefined) => (m ?? "").trim().slice(0, 200);

async function registrar(conn: Parameters<Parameters<typeof tx>[0]>[0], postId: string, titulo: string, acao: string, motivo: string | null, feitoPor: string) {
  await conn.query("INSERT INTO blog_moderation_log (blog_post_id, post_title, action, reason, done_by) VALUES (?, ?, ?, ?, ?)", [postId, titulo.slice(0, 300), acao, motivo || null, feitoPor.slice(0, 40)]);
}

async function comPost<T>(id: string, fn: (conn: Parameters<Parameters<typeof tx>[0]>[0], p: RowDataPacket) => Promise<T>): Promise<T | { ok: false; erro: string }> {
  if (!ID.test(id)) return { ok: false, erro: "Post não encontrado." };
  return tx(async (conn) => {
    const [p] = await query<RowDataPacket>("SELECT * FROM blog_posts WHERE id = ? FOR UPDATE", [id], conn);
    if (!p) return { ok: false as const, erro: "Post não encontrado." };
    return fn(conn, p);
  });
}

/** Esconde o post do site (motivo obrigatório; o autor vê). */
export async function esconder(id: string, motivo: string, feitoPor: string, agora = new Date()): Promise<ResultadoModeracao> {
  const m = motivoLimpo(motivo);
  if (!m) return { ok: false, erro: "Diga o motivo: o autor vai ver." };
  return comPost(id, async (conn, p) => {
    await conn.query("UPDATE blog_posts SET hidden_at = ?, hidden_reason = ?, featured_at = NULL, version = version + 1 WHERE id = ?", [sqlDate(agora), m, id]);
    await registrar(conn, id, p.title, "esconder", m, feitoPor);
    return { ok: true as const };
  });
}

export async function reexibir(id: string, feitoPor: string): Promise<ResultadoModeracao> {
  return comPost(id, async (conn, p) => {
    if (!p.hidden_at) return { ok: false as const, erro: "Este post não está escondido." };
    await conn.query("UPDATE blog_posts SET hidden_at = NULL, hidden_reason = NULL, version = version + 1 WHERE id = ?", [id]);
    await registrar(conn, id, p.title, "reexibir", null, feitoPor);
    return { ok: true as const };
  });
}

/** Volta o post a rascunho (sai do site; o autor pode editar e publicar de novo). */
export async function voltarRascunho(id: string, motivo: string, feitoPor: string, agora = new Date()): Promise<ResultadoModeracao> {
  const m = motivoLimpo(motivo);
  return comPost(id, async (conn, p) => {
    if (p.status !== "published") return { ok: false as const, erro: "Este post já é um rascunho." };
    await conn.query("UPDATE blog_posts SET status = 'draft', featured_at = NULL, version = version + 1, updated_at = ? WHERE id = ?", [sqlDate(agora), id]);
    await registrar(conn, id, p.title, "rascunho", m, feitoPor);
    return { ok: true as const };
  });
}

/** Apaga o post (motivo obrigatório) com as ligações, reações, salvos e comentários. O registro de moderação fica. */
export async function apagarComoEquipe(id: string, motivo: string, feitoPor: string): Promise<ResultadoModeracao> {
  const m = motivoLimpo(motivo);
  if (!m) return { ok: false, erro: "Diga o motivo da exclusão." };
  return comPost(id, async (conn, p) => {
    for (const t of ["blog_post_categories", "blog_post_tags", "blog_post_comments"]) await conn.query(`DELETE FROM ${t} WHERE blog_post_id = ?`, [id]);
    for (const t of ["blog_post_reactions", "blog_post_bookmarks"]) await conn.query(`DELETE FROM ${t} WHERE post_id = ?`, [id]);
    await apagarComentariosDoPost(conn, id);
    await conn.query("DELETE FROM blog_posts WHERE id = ?", [id]);
    await registrar(conn, id, p.title, "apagar", m, feitoPor);
    return { ok: true as const };
  });
}

/** Escolhido da equipe: um só por vez (tira o destaque do anterior). Só post publicado e visível. */
export async function destacar(id: string, ligar: boolean, feitoPor: string, agora = new Date()): Promise<ResultadoModeracao> {
  return comPost(id, async (conn, p) => {
    if (ligar) {
      if (p.status !== "published" || p.hidden_at) return { ok: false as const, erro: "Só um post publicado pode ser destaque." };
      await conn.query("UPDATE blog_posts SET featured_at = NULL WHERE featured_at IS NOT NULL");
      await conn.query("UPDATE blog_posts SET featured_at = ? WHERE id = ?", [sqlDate(agora), id]);
    } else await conn.query("UPDATE blog_posts SET featured_at = NULL WHERE id = ?", [id]);
    await registrar(conn, id, p.title, "destacar", ligar ? null : "tirou o destaque", feitoPor);
    return { ok: true as const };
  });
}

/**
 * Tornar artigo oficial: cria um RASCUNHO de artigo (posts, post_type 'article') com o texto e a capa do post, e grava o `promoted_post_id`.
 * Nada vai ao ar sozinho: a equipe revisa e publica em /admin/posts/<id>. O canonical do post só muda quando o artigo for publicado.
 */
export async function promoverAArtigo(id: string, feitoPor: string): Promise<ResultadoModeracao> {
  return comPost(id, async (conn, p) => {
    if (p.status !== "published" || p.hidden_at) return { ok: false as const, erro: "Só um post publicado e visível pode virar artigo." };
    if (p.promoted_post_id) return { ok: false as const, erro: "Este post já virou artigo." };
    const artigoId = uuidv7();
    const base = slugDoTexto(p.title, 150) || "artigo";
    let slug = base;
    for (let n = 2; n < 100; n++) {
      const [x] = await query<RowDataPacket>("SELECT id FROM posts WHERE slug = ? LIMIT 1", [slug], conn);
      if (!x) break;
      slug = `${base}-${n}`;
    }
    await conn.query(
      `INSERT INTO posts (id, post_type, slug, status, title, excerpt, content_html, featured_image, author_id, reading_minutes, origin, edited_at)
       VALUES (?, 'article', ?, 'draft', ?, ?, ?, ?, ?, ?, 'painel', UTC_TIMESTAMP(3))`,
      [artigoId, slug, p.title, p.excerpt, p.content_html, p.cover_url, p.author_id, p.reading_minutes],
    );
    await conn.query("UPDATE blog_posts SET promoted_post_id = ?, version = version + 1 WHERE id = ?", [artigoId, id]);
    await registrar(conn, id, p.title, "promover", `rascunho de artigo ${slug}`, feitoPor);
    return { ok: true as const, artigoId };
  });
}

export async function historicoModeracao(limite = 30) {
  const rows = await query<RowDataPacket>("SELECT blog_post_id, post_title, action, reason, done_by, created_at FROM blog_moderation_log ORDER BY id DESC LIMIT ?", [limite]);
  return rows.map((r) => ({ postId: r.blog_post_id as string, titulo: r.post_title as string, acao: r.action as string, motivo: r.reason as string | null, feitoPor: r.done_by as string, quando: iso(r.created_at) ?? "" }));
}
