// Escrita do blog dos usuários: rascunho, publicar, editar, voltar para rascunho e apagar. Só mexe nos posts do próprio autor: o dono vem
// do parâmetro `userId` (sessão ou prévia do admin), nunca de um id do formulário. Tudo em transação, com `version` contra duas abas.
// docs/plano-blog-usuarios.md, passo 12.
import { apagarComentariosDoPost } from "./comentarios.server";
import type { PoolConnection, RowDataPacket } from "mysql2/promise";
import { BLOG_SITE_OWNER, CATEGORIAS_BLOG, REGRAS, conferirPost, normalizarTag, qualidade, slugDoTexto, slugDoTitulo, tagsLimpas, textoDoHtml, type Pendencia } from "~/lib/blog-regras";
import { iso, query, sqlDate, tx, uuidv7 } from "../db.server";
import { readingMinutes, sanitizeUserHtml } from "../content/sanitize.server";
import { registrarEvento } from "../missoes/progresso.server";

export type DadosPost = {
  id?: string | null;
  titulo: string;
  resumo?: string | null;
  html: string;
  categoria?: string | null; // slug da lista fixa
  tags?: string[];
  capaUrl?: string | null;
};

export type PostEditavel = {
  id: string;
  titulo: string;
  resumo: string | null;
  html: string;
  categoria: string | null;
  tags: string[];
  capaUrl: string | null;
  status: "draft" | "published";
  version: number;
  slug: string;
  publishedAt: string | null;
  editedAt: string | null;
  hiddenAt: string | null;
  hiddenReason: string | null;
  updatedAt: string;
};

export type ResultadoEscrita =
  | { ok: true; id: string; version: number; slug: string; status: "draft" | "published" }
  | { ok: false; conflito: true }
  | { ok: false; conflito?: false; erro: string; pendencias?: Pendencia[] };

const ID = /^[0-9a-f-]{36}$/;
const falha = (erro: string, pendencias?: Pendencia[]): ResultadoEscrita => ({ ok: false, erro, ...(pendencias ? { pendencias } : {}) });
const MIN_PARA_EDITADO_MS = 10 * 60 * 1000;
const IMAGEM_DO_SITE = /^(https:\/\/(www\.)?animeprofile\.com\.br)?\/media\//i;

type Linha = RowDataPacket & {
  id: string; author_id: string; slug: string; title: string; excerpt: string | null; content_html: string; cover_url: string | null; status: string;
  version: number; published_at: string | null; edited_at: string | null; hidden_at: string | null; hidden_reason: string | null; updated_at: string;
};

/** HTML do editor limpo: só as etiquetas permitidas aos usuários e imagens só do próprio site (`/media/`). */
export function limparHtmlDoPost(html: string): string {
  return sanitizeUserHtml(html).replace(/<img\b[^>]*>/gi, (tag) => {
    const src = /\bsrc="([^"]*)"/i.exec(tag)?.[1] ?? "";
    return IMAGEM_DO_SITE.test(src) ? tag : "";
  });
}

/** A capa também só pode ser do próprio site. */
const capaValida = (u: string | null | undefined) => (u && IMAGEM_DO_SITE.test(u) ? u.slice(0, 600) : null);

async function categoriasETags(conn: PoolConnection | undefined, ids: string[]) {
  if (!ids.length) return new Map<string, { categoria: string | null; tags: string[] }>();
  const cats = await query<{ blog_post_id: string; slug: string }>(
    "SELECT x.blog_post_id, c.slug FROM blog_post_categories x JOIN blog_categories c ON c.id = x.category_id WHERE x.blog_post_id IN (?)",
    [ids],
    conn,
  );
  const tags = await query<{ blog_post_id: string; name: string }>(
    "SELECT x.blog_post_id, t.name FROM blog_post_tags x JOIN blog_tags t ON t.id = x.tag_id WHERE x.blog_post_id IN (?) ORDER BY t.name",
    [ids],
    conn,
  );
  const m = new Map<string, { categoria: string | null; tags: string[] }>();
  for (const id of ids) m.set(id, { categoria: null, tags: [] });
  for (const c of cats) m.get(c.blog_post_id)!.categoria ??= c.slug;
  for (const t of tags) m.get(t.blog_post_id)!.tags.push(t.name);
  return m;
}

const paraEditavel = (l: Linha, extra: { categoria: string | null; tags: string[] }): PostEditavel => ({
  id: l.id,
  titulo: l.title,
  resumo: l.excerpt,
  html: l.content_html,
  categoria: extra.categoria,
  tags: extra.tags,
  capaUrl: l.cover_url,
  status: l.status === "published" ? "published" : "draft",
  version: Number(l.version),
  slug: l.slug,
  publishedAt: iso(l.published_at) ?? null,
  editedAt: iso(l.edited_at) ?? null,
  hiddenAt: iso(l.hidden_at) ?? null,
  hiddenReason: l.hidden_reason,
  updatedAt: iso(l.updated_at) ?? "",
});

const COLUNAS = "id, author_id, slug, title, excerpt, content_html, cover_url, status, version, published_at, edited_at, hidden_at, hidden_reason, updated_at";

/** Um post do próprio autor, ou null (id de outra pessoa = não existe). */
export async function carregarParaEditar(userId: string, id: string): Promise<PostEditavel | null> {
  if (!ID.test(id)) return null;
  const [l] = await query<Linha>(`SELECT ${COLUNAS} FROM blog_posts WHERE id = ? AND author_id = ?`, [id, userId]);
  if (!l) return null;
  return paraEditavel(l, (await categoriasETags(undefined, [l.id])).get(l.id)!);
}

export type AbaBlog = "publicados" | "rascunhos" | "escondidos";

export type PostDoAutor = {
  id: string; titulo: string; slug: string; capaUrl: string | null; status: "draft" | "published"; publishedAt: string | null; updatedAt: string;
  hiddenAt: string | null; hiddenReason: string | null; leituras: number; curtidas: number; comentarios: number; promovido: boolean; version: number;
};

/** Posts do autor numa aba do "Meu blog" (mais recentes primeiro). */
export async function meusPosts(userId: string, aba: AbaBlog): Promise<PostDoAutor[]> {
  const filtro = aba === "publicados" ? "status = 'published' AND hidden_at IS NULL" : aba === "rascunhos" ? "status = 'draft'" : "hidden_at IS NOT NULL";
  const rows = await query<RowDataPacket>(
    `SELECT id, slug, title, cover_url, status, version, published_at, updated_at, hidden_at, hidden_reason, views_count, likes_count, claps_count, comments_count, promoted_post_id
     FROM blog_posts WHERE author_id = ? AND ${filtro} ORDER BY COALESCE(published_at, updated_at) DESC, id DESC LIMIT 200`,
    [userId],
  );
  return rows.map((r) => ({
    id: r.id, titulo: r.title, slug: r.slug, capaUrl: r.cover_url, status: r.status === "published" ? "published" : "draft", publishedAt: iso(r.published_at) ?? null,
    updatedAt: iso(r.updated_at) ?? "", hiddenAt: iso(r.hidden_at) ?? null, hiddenReason: r.hidden_reason, leituras: Number(r.views_count), curtidas: Number(r.likes_count) + Number(r.claps_count),
    comentarios: Number(r.comments_count), promovido: Boolean(r.promoted_post_id), version: Number(r.version),
  }));
}

export type NumerosDoAutor = { publicados: number; rascunhos: number; escondidos: number; leituras: number; curtidas: number; seguidores: number; publicadosHoje: number };

export async function numerosDoAutor(userId: string, agora = new Date()): Promise<NumerosDoAutor> {
  const [r] = await query<RowDataPacket>(
    `SELECT SUM(status = 'published' AND hidden_at IS NULL) AS pub, SUM(status = 'draft') AS rasc, SUM(hidden_at IS NOT NULL) AS esc,
            COALESCE(SUM(CASE WHEN status = 'published' AND hidden_at IS NULL THEN views_count END), 0) AS leituras,
            COALESCE(SUM(CASE WHEN status = 'published' AND hidden_at IS NULL THEN likes_count + claps_count END), 0) AS curtidas,
            SUM(status = 'published' AND published_at > ?) AS hoje
     FROM blog_posts WHERE author_id = ?`,
    [sqlDate(new Date(agora.getTime() - 24 * 3600 * 1000)), userId],
  );
  const [s] = await query<RowDataPacket>("SELECT COUNT(*) AS n FROM blog_author_followers WHERE author_id = ?", [userId]);
  return {
    publicados: Number(r?.pub ?? 0), rascunhos: Number(r?.rasc ?? 0), escondidos: Number(r?.esc ?? 0), leituras: Number(r?.leituras ?? 0),
    curtidas: Number(r?.curtidas ?? 0), seguidores: Number(s?.n ?? 0), publicadosHoje: Number(r?.hoje ?? 0),
  };
}

/** Slug livre: o do título e, se já existir em outro post, com -2, -3... */
async function slugLivre(conn: PoolConnection, titulo: string, ignorarId: string | null): Promise<string> {
  const base = slugDoTitulo(titulo);
  for (let n = 1; n < 200; n++) {
    const slug = n === 1 ? base : `${base.slice(0, 77)}-${n}`;
    const [x] = await query<RowDataPacket>("SELECT id FROM blog_posts WHERE slug = ? AND id <> ? LIMIT 1", [slug, ignorarId ?? ""], conn);
    if (!x) return slug;
  }
  return `${base.slice(0, 60)}-${uuidv7().slice(-8)}`;
}

/** Liga a categoria fixa e as tags (do próprio autor) ao post, trocando as ligações antigas. */
async function ligarCategoriaETags(conn: PoolConnection, postId: string, userId: string, categoria: string | null | undefined, tags: string[]) {
  await conn.query("DELETE FROM blog_post_categories WHERE blog_post_id = ?", [postId]);
  await conn.query("DELETE FROM blog_post_tags WHERE blog_post_id = ?", [postId]);
  const cat = categoria && CATEGORIAS_BLOG.some((c) => c.slug === categoria) ? categoria : null;
  if (cat) {
    const [c] = await query<{ id: string }>("SELECT id FROM blog_categories WHERE user_id = ? AND slug = ? LIMIT 1", [BLOG_SITE_OWNER, cat], conn);
    if (c) await conn.query("INSERT IGNORE INTO blog_post_categories (blog_post_id, category_id) VALUES (?, ?)", [postId, c.id]);
  }
  for (const nome of tags) {
    const slug = slugDoTexto(nome);
    let [t] = await query<{ id: string }>("SELECT id FROM blog_tags WHERE user_id = ? AND slug = ? LIMIT 1", [userId, slug], conn);
    if (!t) {
      const id = uuidv7();
      await conn.query("INSERT IGNORE INTO blog_tags (id, user_id, name, slug) VALUES (?, ?, ?, ?)", [id, userId, nome, slug]);
      [t] = await query<{ id: string }>("SELECT id FROM blog_tags WHERE user_id = ? AND slug = ? LIMIT 1", [userId, slug], conn);
    }
    if (t) await conn.query("INSERT IGNORE INTO blog_post_tags (blog_post_id, tag_id) VALUES (?, ?)", [postId, t.id]);
  }
}

/** Garante a linha do autor em post_authors (nome, @, avatar e bio vêm da conta). Sem @, não dá para publicar. */
export async function garantirAutor(conn: PoolConnection, userId: string): Promise<boolean> {
  const [p] = await query<{ username: string | null; display_name: string | null; avatar_url: string | null; bio: string | null }>(
    "SELECT username, display_name, avatar_url, bio FROM profiles WHERE id = ?",
    [userId],
    conn,
  );
  if (!p?.username) return false;
  await conn.query(
    `INSERT INTO post_authors (id, kind, slug, name, avatar_url, bio) VALUES (?, 'user', ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE slug = VALUES(slug), name = VALUES(name), avatar_url = VALUES(avatar_url), bio = VALUES(bio)`,
    [userId, p.username, (p.display_name?.trim() || p.username).slice(0, 120), p.avatar_url, p.bio],
  );
  return true;
}

function preparar(d: DadosPost) {
  const html = limparHtmlDoPost(d.html || "");
  const resumo = (d.resumo ?? "").trim().slice(0, REGRAS.resumoMax + 1) || null;
  const tags = tagsLimpas(d.tags).slice(0, REGRAS.tagsMax + 1);
  return { titulo: d.titulo.trim().slice(0, 300), resumo, html, tags, capa: capaValida(d.capaUrl), categoria: d.categoria ?? null };
}

/**
 * Salva o post do autor. Sem `id` cria um rascunho (até 30). Rascunho salva sem conferir nada; post publicado só salva se continuar
 * cumprindo as regras (o endereço não muda; "Editado em" aparece se passaram 10 minutos da publicação). `version` é a que a tela leu:
 * se mudou em outra aba, devolve `conflito`.
 */
export async function salvar(userId: string, dados: DadosPost, version: number | null, agora = new Date()): Promise<ResultadoEscrita> {
  const p = preparar(dados);
  if (p.titulo.length < 1 && !dados.id) p.titulo = "Sem título";
  return tx(async (conn) => {
    if (!dados.id) {
      const [n] = await query<RowDataPacket>("SELECT COUNT(*) AS n FROM blog_posts WHERE author_id = ? AND status = 'draft'", [userId], conn);
      if (Number(n?.n ?? 0) >= REGRAS.rascunhosMax) return falha(`Você já tem ${REGRAS.rascunhosMax} rascunhos. Apague ou publique algum.`);
      const id = uuidv7(agora.getTime());
      const agoraSql = sqlDate(agora);
      // slug provisório e único até a publicação (o definitivo sai do título na hora de publicar)
      const provisorio = `rascunho-${id.slice(-12)}`;
      await conn.query(
        `INSERT INTO blog_posts (id, author_id, slug, title, excerpt, content_html, cover_url, status, version, reading_minutes, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'draft', 1, ?, ?, ?)`,
        [id, userId, provisorio, p.titulo || "Sem título", p.resumo, p.html, p.capa, readingMinutes(p.html), agoraSql, agoraSql],
      );
      await ligarCategoriaETags(conn, id, userId, p.categoria, p.tags);
      return { ok: true, id, version: 1, slug: provisorio, status: "draft" } satisfies ResultadoEscrita;
    }
    if (!ID.test(dados.id)) return falha("Post não encontrado.");
    const [atual] = await query<Linha>(`SELECT ${COLUNAS} FROM blog_posts WHERE id = ? AND author_id = ? FOR UPDATE`, [dados.id, userId], conn);
    if (!atual) return falha("Post não encontrado.");
    if (version !== null && Number(atual.version) !== version) return { ok: false, conflito: true };
    const publicado = atual.status === "published";
    if (publicado) {
      const pend = conferirPost({ titulo: p.titulo, resumo: p.resumo, html: p.html, categoria: p.categoria, tags: p.tags, capaUrl: p.capa }).filter((x) => x.bloqueia);
      if (pend.length) return falha("O post publicado precisa continuar cumprindo as regras.", pend);
    }
    const editado = publicado && atual.published_at && agora.getTime() - new Date(iso(atual.published_at) ?? "").getTime() > MIN_PARA_EDITADO_MS;
    await conn.query(
      `UPDATE blog_posts SET title = ?, excerpt = ?, content_html = ?, cover_url = ?, reading_minutes = ?, quality_score = ?, version = version + 1, updated_at = ?,
         edited_at = ${editado ? "?" : "edited_at"} WHERE id = ?`,
      [p.titulo || atual.title, p.resumo, p.html, p.capa, readingMinutes(p.html), publicado ? qualidade(p.html, p.resumo, p.capa) : 0, sqlDate(agora), ...(editado ? [sqlDate(agora)] : []), atual.id],
    );
    await ligarCategoriaETags(conn, atual.id, userId, p.categoria, p.tags);
    return { ok: true, id: atual.id, version: Number(atual.version) + 1, slug: atual.slug, status: publicado ? "published" : "draft" } satisfies ResultadoEscrita;
  });
}

/** Publica um rascunho: confere as regras e o limite de 3 por dia, define o endereço (slug do título) e a data de publicação. */
export async function publicar(userId: string, id: string, version: number, agora = new Date()): Promise<ResultadoEscrita> {
  const r = await publicarNoBanco(userId, id, version, agora);
  if (r.ok) await registrarEvento(userId, "publicar_blog", { ref: r.id, agora });
  return r;
}

async function publicarNoBanco(userId: string, id: string, version: number, agora: Date): Promise<ResultadoEscrita> {
  if (!ID.test(id)) return falha("Post não encontrado.");
  return tx(async (conn) => {
    const [atual] = await query<Linha>(`SELECT ${COLUNAS} FROM blog_posts WHERE id = ? AND author_id = ? FOR UPDATE`, [id, userId], conn);
    if (!atual) return falha("Post não encontrado.");
    if (Number(atual.version) !== version) return { ok: false, conflito: true };
    if (atual.status === "published") return falha("Este post já está publicado.");
    if (atual.hidden_at) return falha("Este post foi escondido pela equipe.");
    const extra = (await categoriasETags(conn, [id])).get(id)!;
    const pend = conferirPost({ titulo: atual.title, resumo: atual.excerpt, html: atual.content_html, categoria: extra.categoria, tags: extra.tags, capaUrl: atual.cover_url });
    if (pend.some((x) => x.bloqueia)) return falha("Faltam itens para publicar.", pend);
    const [hoje] = await query<RowDataPacket>(
      "SELECT COUNT(*) AS n FROM blog_posts WHERE author_id = ? AND status = 'published' AND published_at > ?",
      [userId, sqlDate(new Date(agora.getTime() - 24 * 3600 * 1000))],
      conn,
    );
    if (Number(hoje?.n ?? 0) >= REGRAS.publicacoesPorDia) return falha(`Limite de ${REGRAS.publicacoesPorDia} publicações por dia. Tente de novo amanhã.`);
    if (!(await garantirAutor(conn, userId))) return falha("Escolha o seu @ no perfil antes de publicar.");
    const slug = await slugLivre(conn, atual.title, atual.id);
    const resumo = atual.excerpt?.trim() || textoDoHtml(atual.content_html).slice(0, 200).trim() || null;
    await conn.query(
      `UPDATE blog_posts SET status = 'published', slug = ?, excerpt = ?, published_at = ?, quality_score = ?, version = version + 1, updated_at = ? WHERE id = ?`,
      [slug, resumo, sqlDate(agora), qualidade(atual.content_html, resumo, atual.cover_url), sqlDate(agora), atual.id],
    );
    return { ok: true, id: atual.id, version: Number(atual.version) + 1, slug, status: "published" } satisfies ResultadoEscrita;
  });
}

/** Tira o post do site e o devolve a rascunho (o endereço passa a dar 404). A data da primeira publicação fica. */
export async function voltarParaRascunho(userId: string, id: string, version: number, agora = new Date()): Promise<ResultadoEscrita> {
  if (!ID.test(id)) return falha("Post não encontrado.");
  return tx(async (conn) => {
    const [atual] = await query<Linha>(`SELECT ${COLUNAS} FROM blog_posts WHERE id = ? AND author_id = ? FOR UPDATE`, [id, userId], conn);
    if (!atual) return falha("Post não encontrado.");
    if (Number(atual.version) !== version) return { ok: false, conflito: true };
    if (atual.status !== "published") return falha("Este post já é um rascunho.");
    await conn.query("UPDATE blog_posts SET status = 'draft', version = version + 1, updated_at = ? WHERE id = ?", [sqlDate(agora), atual.id]);
    return { ok: true, id: atual.id, version: Number(atual.version) + 1, slug: atual.slug, status: "draft" } satisfies ResultadoEscrita;
  });
}

/** Apaga o post do autor com as ligações, reações, salvos e comentários. O artigo para onde o post foi promovido fica. */
export async function apagar(userId: string, id: string): Promise<{ ok: boolean }> {
  if (!ID.test(id)) return { ok: false };
  return tx(async (conn) => {
    const [atual] = await query<RowDataPacket>("SELECT id FROM blog_posts WHERE id = ? AND author_id = ? FOR UPDATE", [id, userId], conn);
    if (!atual) return { ok: false };
    for (const t of ["blog_post_categories", "blog_post_tags", "blog_post_comments"]) await conn.query(`DELETE FROM ${t} WHERE blog_post_id = ?`, [id]);
    for (const t of ["blog_post_reactions", "blog_post_bookmarks"]) await conn.query(`DELETE FROM ${t} WHERE post_id = ?`, [id]);
    await apagarComentariosDoPost(conn, id);
    await conn.query("DELETE FROM blog_posts WHERE id = ?", [id]);
    return { ok: true };
  });
}

export { normalizarTag };
