// O leitor do blog: curtir, salvar, seguir o autor e denunciar o post. Só em post publicado e visível. Toda ação vem de um usuário logado
// (ainda fechado: pela prévia o admin não age como leitor). Contadores de curtidas e salvos acompanham as linhas. docs/plano-blog-usuarios.md, fatia F.
import type { PoolConnection, RowDataPacket } from "mysql2/promise";
import { MOTIVOS_DENUNCIA, type EstadoLeitor } from "~/lib/blog-regras";
import { exec, query, tx } from "../db.server";
import { registrarEvento } from "../missoes/progresso.server";

const ID = /^[0-9a-f-]{36}$/;
const VISIVEL = "status = 'published' AND hidden_at IS NULL AND published_at IS NOT NULL AND published_at <= UTC_TIMESTAMP(3)";

export type ResultadoLeitor = { ok: true; estado: EstadoLeitor } | { ok: false; erro: string };

async function postVisivel(conn: PoolConnection | undefined, postId: string) {
  if (!ID.test(postId)) return null;
  const [p] = await query<RowDataPacket>(`SELECT id, author_id, likes_count, claps_count, bookmarks_count FROM blog_posts WHERE id = ? AND ${VISIVEL}`, [postId], conn);
  return p ?? null;
}

export async function estadoDoLeitor(userId: string, postId: string, conn?: PoolConnection): Promise<EstadoLeitor | null> {
  const p = await postVisivel(conn, postId);
  if (!p) return null;
  const [r] = await query<RowDataPacket>(
    `SELECT EXISTS(SELECT 1 FROM blog_post_reactions WHERE post_id = ? AND user_id = ? AND kind = 'like') AS curtiu,
            EXISTS(SELECT 1 FROM blog_post_bookmarks WHERE post_id = ? AND user_id = ?) AS salvou,
            EXISTS(SELECT 1 FROM blog_author_followers WHERE reader_id = ? AND author_id = ?) AS segue,
            EXISTS(SELECT 1 FROM reports WHERE target_type = 'blog_post' AND target_id = ? AND reporter_id = ?) AS denunciou,
            (SELECT COUNT(*) FROM blog_author_followers WHERE author_id = ?) AS seguidores`,
    [postId, userId, postId, userId, userId, p.author_id, postId, userId, p.author_id],
    conn,
  );
  return {
    curtiu: Boolean(r.curtiu), salvou: Boolean(r.salvou), segue: Boolean(r.segue), denunciou: Boolean(r.denunciou), ehAutor: p.author_id === userId,
    curtidas: Number(p.likes_count) + Number(p.claps_count), salvos: Number(p.bookmarks_count), seguidores: Number(r.seguidores),
  };
}

type Acao = "curtir" | "salvar" | "seguir";

/** Liga ou desliga (`ligar`) a curtida, o salvo ou o seguir. Repetir o mesmo pedido não muda nada. */
export async function alternar(userId: string, postId: string, acao: Acao, ligar: boolean): Promise<ResultadoLeitor> {
  const r = await alternarNoBanco(userId, postId, acao, ligar);
  if (r.ok && ligar) {
    if (acao === "curtir") await registrarEvento(userId, "curtir_blog", { ref: postId });
    else if (acao === "seguir") await registrarEvento(userId, "seguir_autor", { ref: (await autorDoPost(postId)) ?? postId });
    else await registrarEvento(userId, "salvar_item", { ref: postId });
  }
  return r;
}

async function autorDoPost(postId: string): Promise<string | null> {
  const [p] = await query<RowDataPacket>("SELECT author_id FROM blog_posts WHERE id = ?", [postId]);
  return p ? String(p.author_id) : null;
}

async function alternarNoBanco(userId: string, postId: string, acao: Acao, ligar: boolean): Promise<ResultadoLeitor> {
  return tx(async (conn) => {
    const p = await postVisivel(conn, postId);
    if (!p) return { ok: false as const, erro: "Post não encontrado." };
    if (acao === "seguir") {
      if (p.author_id === userId) return { ok: false as const, erro: "Você não pode seguir o seu próprio blog." };
      if (ligar) await conn.query("INSERT IGNORE INTO blog_author_followers (reader_id, author_id) VALUES (?, ?)", [userId, p.author_id]);
      else await conn.query("DELETE FROM blog_author_followers WHERE reader_id = ? AND author_id = ?", [userId, p.author_id]);
    } else if (acao === "curtir") {
      if (ligar) {
        const r = await exec("INSERT IGNORE INTO blog_post_reactions (post_id, user_id, kind) VALUES (?, ?, 'like')", [postId, userId], conn);
        if (r.affected) await conn.query("UPDATE blog_posts SET likes_count = likes_count + 1 WHERE id = ?", [postId]);
      } else {
        const r = await exec("DELETE FROM blog_post_reactions WHERE post_id = ? AND user_id = ? AND kind = 'like'", [postId, userId], conn);
        if (r.affected) await conn.query("UPDATE blog_posts SET likes_count = GREATEST(likes_count, 1) - 1 WHERE id = ?", [postId]);
      }
    } else if (ligar) {
      const r = await exec("INSERT IGNORE INTO blog_post_bookmarks (post_id, user_id) VALUES (?, ?)", [postId, userId], conn);
      if (r.affected) await conn.query("UPDATE blog_posts SET bookmarks_count = bookmarks_count + 1 WHERE id = ?", [postId]);
    } else {
      const r = await exec("DELETE FROM blog_post_bookmarks WHERE post_id = ? AND user_id = ?", [postId, userId], conn);
      if (r.affected) await conn.query("UPDATE blog_posts SET bookmarks_count = GREATEST(bookmarks_count, 1) - 1 WHERE id = ?", [postId]);
    }
    const estado = await estadoDoLeitor(userId, postId, conn);
    return estado ? { ok: true as const, estado } : { ok: false as const, erro: "Post não encontrado." };
  });
}

/** Denuncia o post (uma por pessoa; repetir é aceito sem criar outra). O autor não denuncia o próprio post. Nada é escondido sozinho. */
export async function denunciarPost(userId: string, postId: string, motivo: string, nota?: string | null): Promise<{ ok: true } | { ok: false; erro: string }> {
  if (!(MOTIVOS_DENUNCIA as readonly string[]).includes(motivo)) return { ok: false, erro: "Escolha um motivo." };
  const p = await postVisivel(undefined, postId);
  if (!p) return { ok: false, erro: "Post não encontrado." };
  if (p.author_id === userId) return { ok: false, erro: "Você não pode denunciar o seu próprio post." };
  await exec("INSERT IGNORE INTO reports (target_type, target_id, reporter_id, reason, note) VALUES ('blog_post', ?, ?, ?, ?)", [postId, userId, motivo, (nota ?? "").trim().slice(0, 300) || null]);
  return { ok: true };
}

/** Denúncias abertas de posts do blog, por post (para a aba "Denunciados" do painel). */
export async function denunciasAbertasPorPost(): Promise<Map<string, { motivo: string; nota: string | null; quando: string }[]>> {
  const rows = await query<RowDataPacket>("SELECT target_id, reason, note, created_at FROM reports WHERE target_type = 'blog_post' AND status = 'aberta' ORDER BY created_at DESC");
  const m = new Map<string, { motivo: string; nota: string | null; quando: string }[]>();
  for (const r of rows) (m.get(r.target_id) ?? m.set(r.target_id, []).get(r.target_id)!).push({ motivo: r.reason, nota: r.note, quando: new Date(r.created_at).toISOString() });
  return m;
}

export async function resolverDenuncias(postId: string, resolver: "resolvida" | "descartada", por: string): Promise<number> {
  const r = await exec("UPDATE reports SET status = ?, resolved_by = ?, resolved_at = UTC_TIMESTAMP(3) WHERE target_type = 'blog_post' AND target_id = ? AND status = 'aberta'", [resolver, por.slice(0, 40), postId]);
  return r.affected;
}
