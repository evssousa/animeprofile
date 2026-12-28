// Escrever no Feed: publicar, editar, apagar, curtir e denunciar. O usuário vem SEMPRE da sessão, e o servidor confere o que ele diz ter
// (figurinha, quarto, anime). Mesmas exigências de conta dos comentários; limites por conta e por IP (hash16, nunca o IP).
import { createHash } from "node:crypto";
import type { PoolConnection } from "mysql2/promise";
import { MOTIVOS_COMENTARIO } from "~/lib/comentarios-regras";
import { chavePublicacao, conferirPublicacao, publicacaoUrl, REGRAS_FEED, tituloDaPublicacao } from "~/lib/feed";
import { diaBrasilia } from "~/visitas/core/dia";
import { log } from "../admin/log.server";
import { apagarComentariosDoPost } from "../blog/comentarios.server";
import { invalidar } from "../cache.server";
import { podeComentar, type MotivoNegado } from "../comentarios/escrita.server";
import { processarImagem } from "../content/imagem-envio.server";
import { apagarMidia } from "../content/media-import.server";
import { exec, iso, query, sqlDate, tx, uuidv7 } from "../db.server";
import { registrarEvento } from "../missoes/progresso.server";
import { notificar } from "../notificacoes/notificacoes.server";
import { haBloqueio } from "../social/bloqueio.server";
import { perguntaDe } from "./pergunta.server";

export type FalhaFeed = { ok: false; erro: string; codigo: 400 | 403 | 404 | 413 | 422 | 429; motivo?: MotivoNegado };
const erro = (e: string, codigo: FalhaFeed["codigo"] = 400): FalhaFeed => ({ ok: false, erro: e, codigo });
const negado = (motivo: MotivoNegado): FalhaFeed => ({ ok: false, erro: "Sua conta não pode publicar agora.", codigo: 403, motivo });
const NAO_ACHEI = "Publicação não encontrada.";
const hashDe = (t: string) => createHash("sha256").update(chavePublicacao(t)).digest("hex").slice(0, 16);

export type NovaPublicacao = { texto: string; spoiler?: boolean; animeId?: number | null; figurinha?: string | null; quarto?: boolean; pergunta?: boolean; fotos?: FormDataEntryValue[] };

export async function publicar(userId: string, n: NovaPublicacao, ipHash: string, agora = new Date()): Promise<{ ok: true; id: string } | FalhaFeed> {
  const pode = await podeComentar(userId, agora);
  if (!pode.ok) return negado(pode.motivo);
  const fotos = n.fotos ?? [];
  if (fotos.length > REGRAS_FEED.fotos) return erro(`Até ${REGRAS_FEED.fotos} fotos por publicação.`);
  if ((n.figurinha ? 1 : 0) + (n.quarto ? 1 : 0) + (fotos.length ? 1 : 0) > 1) return erro("Escolha só um: fotos, figurinha ou quarto.");
  const t = conferirPublicacao(n.texto, !n.pergunta && Boolean(fotos.length || n.figurinha || n.quarto || n.animeId));
  if (!t.ok) return erro(t.erro);

  // Limites (as apagadas contam).
  const ha = (ms: number) => sqlDate(new Date(agora.getTime() - ms));
  const [lim] = await query<{ ultima: string | null; dia: number }>("SELECT MAX(created_at) AS ultima, COUNT(*) AS dia FROM feed_posts WHERE author_id = ? AND created_at >= ?", [userId, ha(86_400_000)]);
  if (lim?.ultima && agora.getTime() - Date.parse(iso(lim.ultima)!) < REGRAS_FEED.intervaloSeg * 1000) return erro("Espere alguns segundos para publicar de novo.", 429);
  if (Number(lim?.dia) >= REGRAS_FEED.porDia) return erro(`Você já fez ${REGRAS_FEED.porDia} publicações nas últimas 24 horas. Volte mais tarde.`, 429);
  const [porIp] = await query<{ n: number }>("SELECT COUNT(*) n FROM feed_posts WHERE ip_hash = ? AND created_at >= ?", [ipHash, ha(86_400_000)]);
  if (Number(porIp?.n) >= REGRAS_FEED.porDiaIp) return erro("Muitas publicações por agora. Volte mais tarde.", 429);
  const hash = t.texto ? hashDe(t.texto) : null;
  if (hash) {
    const [igual] = await query<{ n: number }>("SELECT COUNT(*) n FROM feed_posts WHERE author_id = ? AND content_hash = ? AND deleted_at IS NULL AND created_at >= ?", [userId, hash, ha(86_400_000)]);
    if (Number(igual?.n) > 0) return erro("Você já publicou isso hoje.");
  }

  // O que a pessoa quer mostrar tem de existir e ser dela.
  if (n.animeId) {
    const [a] = await query("SELECT 1 AS x FROM anime_catalog WHERE anilist_id = ? AND is_adult = 0", [n.animeId]);
    if (!a) return erro("Não encontramos esse anime.");
  }
  if (n.figurinha) {
    const [s] = await query("SELECT 1 AS x FROM user_stickers WHERE user_id = ? AND sticker_id = ? AND count > 0", [userId, n.figurinha]);
    if (!s) return erro("Você não tem essa figurinha.");
  }
  if (n.quarto) {
    const [q] = await query("SELECT 1 AS x FROM places WHERE user_id = ? AND kind = 'quarto' AND visibility = 'publico' AND hidden_at IS NULL AND thumb_url IS NOT NULL", [userId]);
    if (!q) return erro("Para mostrar o quarto, ele precisa estar público e ter uma foto.");
  }
  const dia = n.pergunta ? diaBrasilia(agora) : null;
  if (dia) {
    if (!(await perguntaDe(dia))) return erro("Hoje não tem pergunta.");
    const [ja] = await query("SELECT 1 AS x FROM feed_posts WHERE author_id = ? AND prompt_day = ? AND deleted_at IS NULL", [userId, dia]);
    if (ja) return erro("Você já respondeu à pergunta de hoje.");
  }

  const salvas: { url: string; width: number; height: number }[] = [];
  for (const f of fotos) {
    const r = await processarImagem(f, "feed", REGRAS_FEED.fotoBytes);
    if (!r.ok) return erro(r.erro, r.status === 413 ? 413 : r.status === 422 ? 422 : 400);
    salvas.push(r);
  }

  const id = uuidv7(agora.getTime());
  await tx(async (conn) => {
    await exec(
      `INSERT INTO feed_posts (id, author_id, content, spoiler, anime_id, attach_type, attach_id, prompt_day, created_at, ip_hash, content_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, userId, t.texto, n.spoiler ? 1 : 0, n.animeId || null, n.figurinha ? "figurinha" : n.quarto ? "quarto" : null, n.figurinha || null, dia, sqlDate(agora), ipHash, hash],
      conn,
    );
    for (const [i, f] of salvas.entries()) await exec("INSERT INTO feed_post_images (post_id, position, url, width, height) VALUES (?, ?, ?, ?, ?)", [id, i, f.url, f.width, f.height], conn);
  });
  invalidar("feed:animes");
  await registrarEvento(userId, "publicar_feed", { ref: id, agora });
  if (dia) await registrarEvento(userId, "responder_pergunta", { ref: dia, agora });
  return { ok: true, id };
}

type Dona = { author_id: string; created_at: string; deleted_at: string | null; hidden_at: string | null; content: string; spoiler: number; anime_id: number | null; attach_type: string | null; prompt_day: string | null; fotos: number };
const ler = async (id: string) =>
  (await query<Dona>("SELECT author_id, created_at, deleted_at, hidden_at, content, spoiler, anime_id, attach_type, prompt_day, (SELECT COUNT(*) FROM feed_post_images i WHERE i.post_id = feed_posts.id) AS fotos FROM feed_posts WHERE id = ?", [id]))[0];
const visivel = (p?: Dona): p is Dona => Boolean(p && !p.deleted_at && !p.hidden_at);

/** Só quem escreveu, até 15 minutos depois, e só o texto e a marca de spoiler. */
export async function editarPublicacao(userId: string, id: string, texto: string, spoiler: boolean, agora = new Date()): Promise<{ ok: true } | FalhaFeed> {
  const p = await ler(id);
  if (!visivel(p) || p.author_id !== userId) return erro(NAO_ACHEI, 404);
  if (agora.getTime() - Date.parse(iso(p.created_at)!) >= REGRAS_FEED.editarMin * 60_000) return erro(`Só dá para editar até ${REGRAS_FEED.editarMin} minutos depois de publicar.`, 403);
  const pode = await podeComentar(userId, agora);
  if (!pode.ok) return negado(pode.motivo);
  const t = conferirPublicacao(texto, !p.prompt_day && Boolean(p.attach_type || p.anime_id || Number(p.fotos)));
  if (!t.ok) return erro(t.erro);
  await exec("UPDATE feed_posts SET content = ?, content_hash = ?, spoiler = ?, edited_at = ? WHERE id = ?", [t.texto, t.texto ? hashDe(t.texto) : null, spoiler ? 1 : 0, sqlDate(agora), id]);
  return { ok: true };
}

/** Esvazia a publicação dentro da transação: texto, fotos, curtidas, respostas e denúncias. Devolve as fotos para apagar do disco depois. */
export async function esvaziar(conn: PoolConnection, id: string, agora: Date): Promise<string[]> {
  const fotos = await query<{ url: string }>("SELECT url FROM feed_post_images WHERE post_id = ?", [id], conn);
  await exec("DELETE FROM feed_post_images WHERE post_id = ?", [id], conn);
  await exec("DELETE FROM feed_likes WHERE post_id = ?", [id], conn);
  await exec("DELETE FROM reports WHERE target_type = 'feed_post' AND target_id = ?", [id], conn);
  await apagarComentariosDoPost(conn, id);
  await exec("UPDATE feed_posts SET deleted_at = ?, content = '', content_hash = NULL, attach_type = NULL, attach_id = NULL, anime_id = NULL, likes_count = 0, comments_count = 0 WHERE id = ?", [sqlDate(agora), id], conn);
  return fotos.map((f) => f.url);
}

/** Apaga do disco as fotos que nenhuma outra publicação usa (o nome do arquivo sai do conteúdo, então duas podem dividir a mesma). */
export async function apagarFotos(urls: string[]) {
  for (const url of new Set(urls)) {
    const [uso] = await query<{ n: number }>("SELECT COUNT(*) n FROM feed_post_images WHERE url = ?", [url]);
    if (!Number(uso?.n)) await apagarMidia("feed", url);
  }
}

/** Só quem escreveu, a qualquer momento. Não tem volta. */
export async function apagarPublicacao(userId: string, id: string, agora = new Date()): Promise<{ ok: true } | FalhaFeed> {
  const p = await ler(id);
  if (!p || p.author_id !== userId) return erro(NAO_ACHEI, 404);
  if (p.deleted_at) return { ok: true };
  await apagarFotos(await tx((conn) => esvaziar(conn, id, agora)));
  invalidar("feed:animes");
  return { ok: true };
}

/** Curtir ou tirar a curtida (idempotente). O aviso junta as pessoas: enquanto não é lido, só cresce. */
export async function curtirPublicacao(userId: string, id: string, ligar: boolean): Promise<{ ok: true; curtidas: number } | FalhaFeed> {
  const p = await ler(id);
  if (!visivel(p) || (p.author_id !== userId && (await haBloqueio(userId, p.author_id)))) return erro(NAO_ACHEI, 404);
  if (p.author_id === userId) return erro("Você não pode curtir a sua própria publicação.");
  const pode = await podeComentar(userId);
  if (!pode.ok) return negado(pode.motivo);
  return tx(async (conn) => {
    const r = ligar
      ? await exec("INSERT IGNORE INTO feed_likes (post_id, user_id) VALUES (?, ?)", [id, userId], conn)
      : await exec("DELETE FROM feed_likes WHERE post_id = ? AND user_id = ?", [id, userId], conn);
    if (r.affected) await exec("UPDATE feed_posts SET likes_count = (SELECT COUNT(*) FROM feed_likes WHERE post_id = ?) WHERE id = ?", [id, id], conn);
    const [n] = await query<{ n: number }>("SELECT likes_count AS n FROM feed_posts WHERE id = ?", [id], conn);
    if (ligar && r.affected) await avisarCurtida(conn, userId, p, id, Number(n.n));
    return { ok: true as const, curtidas: Number(n.n) };
  });
}

async function avisarCurtida(conn: PoolConnection, de: string, p: Dona, id: string, total: number) {
  const [[dest], [eu]] = await Promise.all([
    query<{ status: string; saindo: string | null }>("SELECT status, deletion_requested_at AS saindo FROM users WHERE id = ?", [p.author_id], conn),
    query<{ nome: string }>("SELECT COALESCE(NULLIF(TRIM(display_name), ''), username) AS nome FROM profiles WHERE id = ?", [de], conn),
  ]);
  if (dest?.status !== "ativo" || dest.saindo) return;
  const link = publicacaoUrl(id);
  const outras = total - 1;
  const quem = outras < 1 ? `${eu.nome} curtiu` : `${eu.nome} e mais ${outras} ${outras === 1 ? "pessoa" : "pessoas"} curtiram`;
  const message = `${quem} sua publicação “${tituloDaPublicacao({ texto: p.content, spoiler: Boolean(Number(p.spoiler)) })}”`;
  const antigos = await query<{ id: string; lido: string | null; actor_id: string | null }>("SELECT id, read_at AS lido, actor_id FROM notifications WHERE user_id = ? AND type = 'feed_curtida' AND link = ? ORDER BY created_at DESC", [p.author_id, link], conn);
  const aberto = antigos.find((a) => !a.lido);
  if (aberto) return void (await exec("UPDATE notifications SET message = ?, actor_id = ? WHERE id = ?", [message, de, aberto.id], conn));
  // Descurtir e curtir de novo não vira aviso novo.
  if (antigos.some((a) => a.actor_id === de)) return;
  await notificar(conn, p.author_id, { type: "feed_curtida", message, link, ator: de });
}

/** Denunciar: uma vez por conta, até 20 por dia. Com 3 contas diferentes, a publicação sai do ar até a equipe olhar em /admin/feed. */
export async function denunciarPublicacao(userId: string, id: string, motivo: string, nota?: string | null, agora = new Date()): Promise<{ ok: true; ocultada: boolean } | FalhaFeed> {
  if (!(MOTIVOS_COMENTARIO as readonly string[]).includes(motivo)) return erro("Escolha um motivo.");
  const p = await ler(id);
  if (!visivel(p)) return erro(NAO_ACHEI, 404);
  if (p.author_id === userId) return erro("Você não pode denunciar a sua própria publicação.");
  const pode = await podeComentar(userId, agora);
  if (!pode.ok) return negado(pode.motivo);
  const [dia] = await query<{ n: number }>("SELECT COUNT(*) n FROM reports WHERE reporter_id = ? AND created_at >= ?", [userId, sqlDate(new Date(agora.getTime() - 86_400_000))]);
  if (Number(dia?.n) >= REGRAS_FEED.denunciasPorDia) return erro("Você já enviou muitas denúncias hoje. Tente amanhã.", 429);
  const ocultada = await tx(async (conn) => {
    const novo = await exec("INSERT IGNORE INTO reports (target_type, target_id, reporter_id, reason, note) VALUES ('feed_post', ?, ?, ?, ?)", [id, userId, motivo, (nota ?? "").trim().slice(0, 300) || null], conn);
    if (!novo.affected) return false;
    const [n] = await query<{ n: number }>("SELECT COUNT(*) n FROM reports WHERE target_type = 'feed_post' AND target_id = ? AND status = 'aberta'", [id], conn);
    if (Number(n?.n) < REGRAS_FEED.ocultarCom) return false;
    const r = await exec("UPDATE feed_posts SET hidden_at = ?, hidden_by = 'denuncias', hidden_reason = 'Ocultada por denúncias, aguardando revisão' WHERE id = ? AND hidden_at IS NULL", [sqlDate(agora), id], conn);
    return r.affected > 0;
  });
  if (ocultada) await log(p.author_id, "feed_ocultar_auto", { id }, "Ocultada por denúncias");
  return { ok: true, ocultada };
}
