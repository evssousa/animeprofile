// Etapa Social e atividade (docs/plano-contas-fase2.md, "Etapa 5" e 6.2): curtidas e salvos das matérias, tags
// seguidas, reações, salvos e seguidores do blog, animes (favoritos, seguindo, votos, resenhas, status), chat
// (grupos, participantes, mensagens, enquetes, fixados) e notificações não lidas.
// Mensagens de quem não foi importado ficam (sem FK no remetente) e contam como "remetente ausente". Também conta,
// sem apagar nada, os autores de comentários e posts do blog (já importados antes) que não estão nas contas.
import { query } from "~/server/db.server";
import type { Ctx } from "../contexto";
import { copiarTabela, idsUsuarios } from "../copiar.server";
import { linhas } from "../pacote.server";

const ESPELHOS: [string, string, string[]][] = [
  ["public.post_comment_likes", "post_comment_likes", ["user_id"]],
  ["public.post_bookmarks", "post_bookmarks", ["user_id"]],
  ["public.tag_follows", "tag_follows", ["user_id"]],
  ["public.blog_post_reactions", "blog_post_reactions", ["user_id"]],
  ["public.blog_post_bookmarks", "blog_post_bookmarks", ["user_id"]],
  ["public.blog_author_followers", "blog_author_followers", ["reader_id", "author_id"]],
  ["public.anime_favorites", "anime_favorites", ["user_id"]],
  ["public.anime_follows", "anime_follows", ["user_id"]],
  ["public.anime_votes", "anime_votes", ["user_id"]],
  ["public.anime_reviews", "anime_reviews", ["user_id"]],
  ["public.anime_user_status", "anime_user_status", ["user_id"]],
  ["public.chat_threads", "chat_threads", []],
  ["public.chat_participants", "chat_participants", ["user_id"]],
  ["public.chat_messages", "chat_messages", []],
  ["public.chat_polls", "chat_polls", []],
  ["public.chat_poll_votes", "chat_poll_votes", ["user_id"]],
  ["public.chat_pins", "chat_pins", []],
  ["public.notifications", "notifications", ["user_id"]],
];

export async function etapaSocial(ctx: Ctx) {
  const ids = await idsUsuarios(ctx.conn);
  let i = 0;
  for (const [origem, destino, dono] of ESPELHOS) {
    await ctx.progresso(++i, ESPELHOS.length + 1, `Gravando ${destino}`);
    await copiarTabela(ctx, { origem, destino, dono });
  }

  // Conferências informativas (nada é apagado)
  await ctx.progresso(ESPELHOS.length + 1, ESPELHOS.length + 1, "Conferindo autores");
  let remetenteAusente = 0;
  for await (const m of linhas("public.chat_messages")) if (!ids.has(String(m.sender_id))) remetenteAusente++;
  const semConta = async (sql: string) => Number((await query<{ n: number }>(sql, [], ctx.conn))[0].n);
  const extras = {
    mensagens_remetente_ausente: remetenteAusente,
    comentarios_autor_ausente: await semConta("SELECT COUNT(*) n FROM post_comments c WHERE NOT EXISTS (SELECT 1 FROM users u WHERE u.id = c.author_id)"),
    posts_blog_autor_ausente: await semConta("SELECT COUNT(*) n FROM blog_posts b WHERE NOT EXISTS (SELECT 1 FROM users u WHERE u.id = b.author_id)"),
    comentarios_blog_autor_ausente: await semConta("SELECT COUNT(*) n FROM blog_post_comments c WHERE NOT EXISTS (SELECT 1 FROM users u WHERE u.id = c.author_id)"),
  };
  Object.assign(ctx.extras, extras);
  if (remetenteAusente) await ctx.log("aviso", `chat_messages: ${remetenteAusente} mensagem(ns) de quem não está nas contas (ficam no grupo)`);
  await ctx.progresso(1, 1, "Social pronto");
}
