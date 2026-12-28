// Moderação dos comentários das matérias e do Blog (/admin/comentarios). Ocultar é reversível; apagar não. Cada ação grava no admin_log
// (sem o texto do comentário) e fecha as denúncias abertas daquele comentário. docs/plano-comentarios-materias.md, fatia 5.
import { exec, iso, query, sqlDate, tx } from "../db.server";
import { log } from "../admin/log.server";
import { blogUrl } from "~/lib/blog";
import { publicacaoUrl } from "~/lib/feed";
import { contarComentarios } from "../feed/alvo.server";
import { postUrl, type PostType } from "../content/posts.server";

export type AbaComentarios = "denunciados" | "ocultos" | "recentes";
export type LinhaModeracao = {
  id: string;
  texto: string;
  criadoEm: string;
  estado: "ok" | "oculto" | "apagado";
  origem: "old" | "site";
  curtidas: number;
  respostaDe: string | null;
  motivoOculto: string | null;
  ocultoPor: string | null;
  autor: { id: string | null; nome: string; username: string | null };
  materia: { titulo: string; url: string; paga: boolean };
  denuncias: { motivo: string; nota: string | null; quando: string }[];
};
export type NumerosComentarios = { denunciados: number; ocultos: number; hoje: number };

const ABERTA = "EXISTS (SELECT 1 FROM reports r WHERE r.target_type = 'post_comment' AND r.target_id = c.id AND r.status = 'aberta')";
const FILTRO: Record<AbaComentarios, string> = {
  denunciados: `c.deleted_at IS NULL AND ${ABERTA}`,
  ocultos: "c.deleted_at IS NULL AND c.hidden_at IS NOT NULL",
  recentes: "c.deleted_at IS NULL",
};
const POR_PAGINA = 50;
const like = (s: string) => `%${s.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;

export async function numerosComentarios(agora = new Date()): Promise<NumerosComentarios> {
  const [r] = await query<NumerosComentarios>(
    `SELECT (SELECT COUNT(DISTINCT target_id) FROM reports WHERE target_type = 'post_comment' AND status = 'aberta') AS denunciados,
            (SELECT COUNT(*) FROM post_comments WHERE hidden_at IS NOT NULL AND deleted_at IS NULL) AS ocultos,
            (SELECT COUNT(*) FROM post_comments WHERE origin = 'site' AND created_at >= ?) AS hoje`,
    [sqlDate(new Date(agora.getTime() - 24 * 3_600_000))],
  );
  return { denunciados: Number(r?.denunciados ?? 0), ocultos: Number(r?.ocultos ?? 0), hoje: Number(r?.hoje ?? 0) };
}

type Crua = {
  id: string; author_id: string | null; parent_id: string | null; content: string; created_at: string; hidden_at: string | null; deleted_at: string | null;
  hidden_reason: string | null; hidden_by: string | null; likes_count: number; origin: string; username: string | null; display_name: string | null;
  a_name: string | null; title: string; slug: string; post_type: PostType | null; sponsor_order_id: number | null; blog_autor: string | null; feed_id: string | null;
};

export async function filaComentarios({ aba, busca = "", pagina = 1 }: { aba: AbaComentarios; busca?: string; pagina?: number }): Promise<{ linhas: LinhaModeracao[]; temMais: boolean }> {
  const q = busca.trim().slice(0, 60);
  const params: unknown[] = [];
  let where = FILTRO[aba];
  if (q) {
    where += " AND (c.content LIKE ? OR pf.username LIKE ? OR pf.display_name LIKE ?)";
    params.push(like(q), like(q.replace(/^@/, "")), like(q));
  }
  const rows = await query<Crua>(
    `SELECT c.id, c.author_id, c.parent_id, c.content, c.created_at, c.hidden_at, c.deleted_at, c.hidden_reason, c.hidden_by, c.likes_count, c.origin,
            pf.username, pf.display_name, a.name AS a_name, COALESCE(p.title, b.title, CONCAT('Feed: ', LEFT(f.content, 60))) AS title, COALESCE(p.slug, b.slug) AS slug, p.post_type, p.sponsor_order_id, ba.slug AS blog_autor, f.id AS feed_id
       FROM post_comments c
       LEFT JOIN posts p ON p.id = c.post_id
       LEFT JOIN blog_posts b ON b.id = c.post_id
       LEFT JOIN feed_posts f ON f.id = c.post_id
       LEFT JOIN post_authors ba ON ba.id = b.author_id
       LEFT JOIN profiles pf ON pf.id = c.author_id
       LEFT JOIN post_authors a ON a.id = c.author_id
      WHERE ${where} AND (p.id IS NOT NULL OR b.id IS NOT NULL OR f.id IS NOT NULL)
      ORDER BY c.created_at DESC LIMIT ? OFFSET ?`,
    [...params, POR_PAGINA + 1, (Math.max(1, pagina) - 1) * POR_PAGINA],
  );
  const pagina50 = rows.slice(0, POR_PAGINA);
  const ids = pagina50.map((r) => r.id);
  const den = ids.length
    ? await query<{ target_id: string; reason: string; note: string | null; created_at: string }>(
        `SELECT target_id, reason, note, created_at FROM reports WHERE target_type = 'post_comment' AND status = 'aberta' AND target_id IN (${ids.map(() => "?").join(",")}) ORDER BY created_at`,
        ids,
      )
    : [];
  return {
    temMais: rows.length > POR_PAGINA,
    linhas: pagina50.map((r) => ({
      id: r.id,
      texto: r.content.length > 300 ? `${r.content.slice(0, 300)}…` : r.content,
      criadoEm: iso(r.created_at)!,
      estado: r.deleted_at ? "apagado" : r.hidden_at ? "oculto" : "ok",
      origem: r.origin === "site" ? "site" : "old",
      curtidas: Number(r.likes_count),
      respostaDe: r.parent_id,
      motivoOculto: r.hidden_reason,
      ocultoPor: r.hidden_by,
      autor: { id: r.author_id, nome: r.display_name ?? r.a_name ?? "Conta sem nome", username: r.username },
      materia: { titulo: r.title, url: `${r.feed_id ? publicacaoUrl(r.feed_id) : r.post_type ? postUrl(r.post_type, r.slug) : blogUrl(r.blog_autor ?? "autor", r.slug)}#c-${r.id}`, paga: Boolean(r.sponsor_order_id) },
      denuncias: den.filter((d) => d.target_id === r.id).map((d) => ({ motivo: d.reason, nota: d.note, quando: iso(d.created_at)! })),
    })),
  };
}

type Resultado = { ok: true } | { ok: false; erro: string };
const ler = async (id: string) => (await query<{ author_id: string | null; post_id: string; hidden_at: string | null; deleted_at: string | null }>("SELECT author_id, post_id, hidden_at, deleted_at FROM post_comments WHERE id = ?", [id]))[0];
const fechar = (id: string, status: "resolvida" | "descartada", por: string, conn?: Parameters<typeof exec>[2]) =>
  exec("UPDATE reports SET status = ?, resolved_by = ?, resolved_at = UTC_TIMESTAMP(3) WHERE target_type = 'post_comment' AND target_id = ? AND status = 'aberta'", [status, por.slice(0, 40), id], conn);

export async function ocultar(id: string, motivo: string, por: string, agora = new Date()): Promise<Resultado> {
  const c = await ler(id);
  if (!c || c.deleted_at) return { ok: false, erro: "Comentário não encontrado." };
  const m = motivo.trim().slice(0, 200);
  if (!m) return { ok: false, erro: "Escreva o motivo." };
  await tx(async (conn) => {
    await exec("UPDATE post_comments SET hidden_at = COALESCE(hidden_at, ?), hidden_reason = ?, hidden_by = ? WHERE id = ?", [sqlDate(agora), m, por.slice(0, 40), id], conn);
    await contarComentarios(c.post_id, conn);
    await fechar(id, "resolvida", por, conn);
  });
  await log(c.author_id, "comentario_ocultar", { id, postId: c.post_id }, m);
  return { ok: true };
}

export async function reexibir(id: string, por: string): Promise<Resultado> {
  const c = await ler(id);
  if (!c || c.deleted_at) return { ok: false, erro: "Comentário não encontrado." };
  await exec("UPDATE post_comments SET hidden_at = NULL, hidden_reason = NULL, hidden_by = NULL WHERE id = ?", [id]);
  await contarComentarios(c.post_id);
  await fechar(id, "descartada", por);
  await log(c.author_id, "comentario_reexibir", { id, postId: c.post_id });
  return { ok: true };
}

/** Apaga de verdade o texto (a linha fica para não quebrar as respostas). Não tem volta. */
export async function apagarModeracao(id: string, motivo: string, por: string, agora = new Date()): Promise<Resultado> {
  const c = await ler(id);
  if (!c) return { ok: false, erro: "Comentário não encontrado." };
  if (c.deleted_at) return { ok: true };
  const m = motivo.trim().slice(0, 200);
  if (!m) return { ok: false, erro: "Escreva o motivo." };
  await tx(async (conn) => {
    await exec("UPDATE post_comments SET deleted_at = ?, content = '', content_hash = NULL, likes_count = 0, hidden_by = ?, hidden_reason = ? WHERE id = ?", [sqlDate(agora), por.slice(0, 40), m, id], conn);
    await exec("DELETE FROM post_comment_likes WHERE comment_id = ?", [id], conn);
    await contarComentarios(c.post_id, conn);
    await fechar(id, "resolvida", por, conn);
  });
  await log(c.author_id, "comentario_apagar", { id, postId: c.post_id }, m);
  return { ok: true };
}

/** A equipe achou que a denúncia não procede: o comentário continua como está (e, se estava oculto por denúncias, volta). */
export async function descartarDenuncias(id: string, por: string): Promise<Resultado> {
  const c = await ler(id);
  if (!c) return { ok: false, erro: "Comentário não encontrado." };
  const r = await fechar(id, "descartada", por);
  if (!r.affected) return { ok: false, erro: "Nenhuma denúncia aberta neste comentário." };
  await exec("UPDATE post_comments SET hidden_at = NULL, hidden_reason = NULL, hidden_by = NULL WHERE id = ? AND hidden_by = 'denuncias'", [id]);
  await contarComentarios(c.post_id);
  await log(c.author_id, "comentario_descartar", { id, postId: c.post_id });
  return { ok: true };
}
