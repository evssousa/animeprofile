// Rascunho automático da matéria a cada envio do cliente [SITE]: grava em `posts` do animeprofile (content_html). O dono
// pode editar no painel e ver a prévia; quem publica é o pagamento (publicar.server.ts).
import { randomUUID } from "node:crypto";
import { readingMinutes, sanitizePostHtml } from "~/server/content/sanitize.server";
import { urlAdmin } from "./arquivos.server";
import { blocosParaHtml, type Block } from "./blocos";
import { CATEGORIA_SLUG, EDITORIAS, ORIGEM_POST, SECAO_DESTINO, TIPO_DO_POST } from "./config";
import { exec, query } from "./db";
import { corpoDoPedido, idDaImagem } from "./formato";
import { slugLivre } from "./site.server";
import type { Pedido } from "./tipos";

export const secaoDo = (p: Pedido) => (EDITORIAS.some((e) => e.slug === p.section) ? p.section! : SECAO_DESTINO);

/** Texto do cliente → blocos do corpo (formatação, imagens no lugar marcado, links e aviso de publicidade). */
export function montarCorpo(p: Pedido, src: (file: string) => string): Block[] {
  const imagem = (id: string): Block | null => {
    const x = p.images.find((i) => idDaImagem(i.file) === id);
    return x ? { type: "img", src: src(x.file), alt: p.title ?? "", width: x.w, height: x.h, credit: x.credit || undefined } : null;
  };
  return corpoDoPedido({ texto: p.bodyText ?? "", ids: p.images.map((i) => idDaImagem(i.file)), imagem, links: p.links, videoUrl: p.videoUrl, titulo: p.title, advertiser: p.advertiser });
}

const resumo = (texto: string) => {
  const t = texto
    .split(/\n\s*\n/)
    .map((c) => c.trim())
    .find((c) => c && !/^(#|>|-|\*\s|\[imagem|\[video\])/i.test(c))
    ?.replace(/\[([^\]\n]+)\]\([^)\s]+\)/g, "$1")
    .replace(/\*+/g, "")
    .replace(/\s+/g, " ") ?? "";
  const frase = t.match(/^.{40,}?[.!?](\s|$)/)?.[0]?.trim() ?? t;
  return frase.length > 160 ? `${frase.slice(0, 157).replace(/\s+\S*$/, "")}…` : frase;
};

async function ligarCategoria(postId: string) {
  await exec("INSERT IGNORE INTO post_categories (post_id, category_id) SELECT ?, id FROM categories WHERE slug = ?", [postId, CATEGORIA_SLUG]);
}

/** Cria (1º envio) ou atualiza (ajustes) o rascunho. Só mexe em post que ainda não foi publicado. */
export async function montarRascunho(p: Pedido) {
  if (!p.title || !p.bodyText) return;
  const tipo = TIPO_DO_POST[secaoDo(p)];
  const html = sanitizePostHtml(blocosParaHtml(montarCorpo(p, (f) => urlAdmin(p.id, f))));
  const capa = p.images[0];
  const capaUrl = capa ? urlAdmin(p.id, capa.file) : null;
  const excerpt = resumo(p.bodyText);
  const minutos = readingMinutes(html);
  // Botão de ação dos extras (quando forem ligados) é gravado por extras.server.ts; a ficha da Vitrine não é vendida aqui.
  const meta = p.game ? JSON.stringify({ jogo: p.game }) : null;

  if (p.postId) {
    const [post] = await query<{ published_at: string | null }>("SELECT published_at FROM posts WHERE id = ?", [p.postId]);
    if (post && !post.published_at) {
      const slug = await slugLivre(p.title, p.postId);
      await exec(
        `UPDATE posts SET post_type = ?, slug = ?, title = ?, excerpt = ?, content_html = ?, featured_image = ?, image_width = ?, image_height = ?,
           reading_minutes = ?, sponsor_name = ?, sponsor_meta = ? WHERE id = ? AND published_at IS NULL`,
        [tipo, slug, p.title, excerpt, html, capaUrl, capa?.w ?? null, capa?.h ?? null, minutos, p.advertiser, meta, p.postId],
      );
      await ligarCategoria(p.postId);
      return;
    }
    if (post) return; // já publicado: não mexe
  }

  const id = randomUUID();
  const slug = await slugLivre(p.title);
  await exec(
    `INSERT INTO posts (id, post_type, slug, status, origin, title, excerpt, content_html, featured_image, image_width, image_height,
       author_id, is_ai_generated, reading_minutes, sponsor_order_id, sponsor_name, sponsor_meta)
     VALUES (?, ?, ?, 'draft', ?, ?, ?, ?, ?, ?, ?, NULL, 0, ?, ?, ?, ?)`,
    [id, tipo, slug, ORIGEM_POST, p.title, excerpt, html, capaUrl, capa?.w ?? null, capa?.h ?? null, minutos, p.id, p.advertiser, meta],
  );
  await ligarCategoria(id);
  await exec("UPDATE sponsored_orders SET post_id = ? WHERE id = ?", [id, p.id]);
}

/** Recusa/cancelamento: apaga o rascunho (nunca uma matéria que já foi ao ar). */
export async function apagarRascunho(p: Pedido) {
  if (!p.postId) return;
  const { affected } = await exec("DELETE FROM posts WHERE id = ? AND sponsor_order_id = ? AND published_at IS NULL", [p.postId, p.id]);
  if (affected) await exec("DELETE FROM post_categories WHERE post_id = ?", [p.postId]);
}
