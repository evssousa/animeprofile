// Escrever nos comentários das matérias e dos posts do Blog e das publicações do Feed: comentar, editar, apagar e curtir (e reportar). O usuário vem SEMPRE da sessão,
// nunca do formulário. Texto simples; limites por conta e por IP (hash16, nunca o IP). docs/plano-comentarios-materias.md.
import { createHash } from "node:crypto";
import { exec, query, sqlDate, tx, uuidv7, iso } from "../db.server";
import { VISIBLE, postUrl, type PostType } from "../content/posts.server";
import { alvoDoBlog } from "../blog/comentarios.server";
import { alvoDoFeed, contarComentarios } from "../feed/alvo.server";
import { notificar } from "../notificacoes/notificacoes.server";
import { comentarioPorId, type ComentarioItem } from "./leitura.server";
import { chaveTexto, conferirTexto, MOTIVOS_COMENTARIO, podeEditar, REGRAS_COMENTARIO } from "~/lib/comentarios-regras";
import { log } from "../admin/log.server";
import type { Recurso } from "~/lib/loja/recursos";
import { registrarEvento } from "../missoes/progresso.server";

export type MotivoNegado = "sem_arroba" | "termos" | "email" | "exclusao" | "suspenso";
export type PodeComentar = { ok: true } | { ok: false; motivo: MotivoNegado };
/** `codigo`: 400 = texto ou pedido inválido, 403 = conta, 404 = não existe, 429 = limite. */
export type Falha = { ok: false; erro: string; codigo: 400 | 403 | 404 | 429; motivo?: MotivoNegado };

const hashDe = (t: string) => createHash("sha256").update(chaveTexto(t)).digest("hex").slice(0, 16);
const LIMITE = "Você atingiu o limite de comentários por agora.";

type Conta = { status: string; suspended_until: string | null; deletion_requested_at: string | null; terms_version: string | null; email_confirmed_at: string | null; created_at: string; username: string | null };

async function lerConta(userId: string): Promise<Conta | undefined> {
  const [c] = await query<Conta>(
    `SELECT u.status, u.suspended_until, u.deletion_requested_at, u.terms_version, u.email_confirmed_at, u.created_at, p.username
       FROM users u LEFT JOIN profiles p ON p.id = u.id WHERE u.id = ?`,
    [userId],
  );
  return c;
}

/** Quem pode comentar: conta ativa (suspensão vencida conta como ativa), sem exclusão pedida, com @, termos aceitos e e-mail confirmado. */
export async function podeComentar(userId: string, agora = new Date()): Promise<PodeComentar> {
  const c = await lerConta(userId);
  if (!c) return { ok: false, motivo: "suspenso" };
  if (c.deletion_requested_at || c.status === "excluido") return { ok: false, motivo: "exclusao" };
  const ate = c.suspended_until ? Date.parse(String(iso(c.suspended_until))) : NaN;
  if (c.status !== "ativo" && !(c.status === "suspenso" && !Number.isNaN(ate) && ate < agora.getTime())) return { ok: false, motivo: "suspenso" };
  if (!c.username) return { ok: false, motivo: "sem_arroba" };
  if (!c.terms_version) return { ok: false, motivo: "termos" };
  if (!c.email_confirmed_at) return { ok: false, motivo: "email" };
  return { ok: true };
}

const negado = (motivo: MotivoNegado): Falha => ({ ok: false, erro: "Sua conta não pode comentar agora.", codigo: 403, motivo });

export async function comentar(
  userId: string,
  { postId, texto, paiId }: { postId: string; texto: string; paiId?: string | null },
  ipHash: string,
  agora = new Date(),
  abertos: ReadonlySet<Recurso> = new Set(),
): Promise<{ ok: true; item: ComentarioItem } | Falha> {
  const pode = await podeComentar(userId, agora);
  if (!pode.ok) return negado(pode.motivo);
  const t = conferirTexto(texto);
  if (!t.ok) return { ok: false, erro: t.erro, codigo: 400 };
  // Matéria paga só aceita comentário se o anunciante abriu (e o painel não travou).
  const [materia] = await query<{ id: string; title: string; slug: string; post_type: PostType; sponsor_order_id: number | null }>(
    `SELECT p.id, p.title, p.slug, p.post_type, p.sponsor_order_id FROM posts p WHERE p.id = ? AND ${VISIBLE} AND (p.sponsor_order_id IS NULL
       OR EXISTS (SELECT 1 FROM sponsored_orders o WHERE o.id = p.sponsor_order_id AND o.comments = 'abertos' AND o.comments_locked = 0))`,
    [postId],
  );
  const blog = materia ? null : await alvoDoBlog(postId);
  const feed = materia || blog ? null : await alvoDoFeed(postId, userId);
  if (!materia && !blog && !feed) return { ok: false, erro: "Matéria não encontrada.", codigo: 404 };
  const alvo = blog ?? feed ?? { titulo: materia!.title, url: postUrl(materia!.post_type, materia!.slug), autorId: null };

  // Resposta: o pai tem de ser da mesma matéria e estar visível; resposta a uma resposta fica sob a raiz.
  let raizId: string | null = null;
  let autorDoPai: string | null = null;
  if (paiId) {
    const [pai] = await query<{ id: string; post_id: string; parent_id: string | null; author_id: string | null; deleted_at: string | null; hidden_at: string | null }>(
      "SELECT id, post_id, parent_id, author_id, deleted_at, hidden_at FROM post_comments WHERE id = ?",
      [paiId],
    );
    if (!pai || pai.post_id !== postId || pai.deleted_at || pai.hidden_at) return { ok: false, erro: "Comentário não encontrado.", codigo: 404 };
    raizId = pai.parent_id ?? pai.id;
    autorDoPai = pai.author_id;
  }

  // Limites (comentários escritos aqui, apagados contam).
  const desde = (ms: number) => sqlDate(new Date(agora.getTime() - ms));
  const conta = (await lerConta(userId))!;
  const contaNova = agora.getTime() - Date.parse(String(iso(conta.created_at))) < REGRAS_COMENTARIO.contaNovaHoras * 3_600_000;
  const [lim] = await query<{ ultimo: string | null; dez: number; dia: number }>(
    `SELECT MAX(created_at) AS ultimo, COALESCE(SUM(created_at >= ?), 0) AS dez, COUNT(*) AS dia
       FROM post_comments WHERE author_id = ? AND origin = 'site' AND created_at >= ?`,
    [desde(10 * 60_000), userId, desde(24 * 3_600_000)],
  );
  if (lim?.ultimo && agora.getTime() - Date.parse(String(iso(lim.ultimo))) < REGRAS_COMENTARIO.intervaloSeg * 1000) return { ok: false, erro: "Espere alguns segundos.", codigo: 429 };
  if (Number(lim?.dez) >= REGRAS_COMENTARIO.porDezMin || Number(lim?.dia) >= (contaNova ? REGRAS_COMENTARIO.porDiaContaNova : REGRAS_COMENTARIO.porDia)) return { ok: false, erro: LIMITE, codigo: 429 };
  const [porIp] = await query<{ n: number }>("SELECT COUNT(*) n FROM post_comments WHERE ip_hash = ? AND origin = 'site' AND created_at >= ?", [ipHash, desde(24 * 3_600_000)]);
  if (Number(porIp?.n) >= REGRAS_COMENTARIO.porDiaIp) return { ok: false, erro: LIMITE, codigo: 429 };

  const hash = hashDe(t.texto);
  const [igual] = await query<{ n: number }>("SELECT COUNT(*) n FROM post_comments WHERE author_id = ? AND content_hash = ? AND deleted_at IS NULL AND created_at >= ?", [userId, hash, desde(24 * 3_600_000)]);
  if (Number(igual?.n) > 0) return { ok: false, erro: "Você já publicou esse comentário.", codigo: 400 };

  const id = uuidv7(agora.getTime());
  await tx(async (conn) => {
    await exec(
      "INSERT INTO post_comments (id, post_id, author_id, parent_id, content, origin, created_at, ip_hash, content_hash) VALUES (?, ?, ?, ?, ?, 'site', ?, ?, ?)",
      [id, postId, userId, raizId, t.texto, sqlDate(agora), ipHash, hash],
      conn,
    );
    if (blog || feed) await contarComentarios(postId, conn);
    // Aviso no sino (não para si mesmo, nem para conta excluída ou suspensa). Sem enxurrada: se já há aviso não lido com o mesmo link, não cria outro.
    const avisar = async (para: string, type: string, ancora: string, frase: string) => {
      const [dest] = await query<{ status: string; deletion_requested_at: string | null }>("SELECT status, deletion_requested_at FROM users WHERE id = ?", [para], conn);
      if (!dest || dest.status !== "ativo" || dest.deletion_requested_at) return;
      const link = `${alvo.url}#${ancora}`;
      const [aberto] = await query<{ n: number }>("SELECT COUNT(*) n FROM notifications WHERE user_id = ? AND type = ? AND link = ? AND read_at IS NULL", [para, type, link], conn);
      if (Number(aberto?.n) > 0) return;
      const [eu] = await query<{ display_name: string | null; username: string | null }>("SELECT display_name, username FROM profiles WHERE id = ?", [userId], conn);
      const nome = eu?.display_name || (eu?.username ? `@${eu.username}` : "Alguém");
      const titulo = alvo.titulo.length > 80 ? `${alvo.titulo.slice(0, 79)}…` : alvo.titulo;
      await notificar(conn, para, { type, message: `${nome} ${frase} “${titulo}”`, link, ator: userId, post: postId });
    };
    if (raizId && autorDoPai && autorDoPai !== userId) await avisar(autorDoPai, "comentario_resposta", `c-${raizId}`, "respondeu ao seu comentário em");
    // Quem escreveu o post do Blog fica sabendo do comentário (se já recebeu o aviso de resposta, não recebe os dois).
    if (blog && blog.autorId !== userId && blog.autorId !== autorDoPai) await avisar(blog.autorId, "blog_comment", "comentarios", "comentou no seu post");
    if (feed && feed.autorId !== userId && feed.autorId !== autorDoPai) await avisar(feed.autorId, "feed_comentario", "comentarios", "respondeu à sua publicação");
  });
  const item = await comentarioPorId(id, abertos);
  // Comentário em matéria paga não conta para missões.
  if (item && !materia?.sponsor_order_id) await registrarEvento(userId, "comentar", { ref: id, agora });
  return item ? { ok: true, item } : { ok: false, erro: "Não foi possível publicar agora.", codigo: 400 };
}

type Dono = { author_id: string; post_id: string; created_at: string; deleted_at: string | null; hidden_at: string | null };
const lerComentario = async (id: string) => (await query<Dono>("SELECT author_id, post_id, created_at, deleted_at, hidden_at FROM post_comments WHERE id = ?", [id]))[0];

/** Só o autor, até 15 minutos depois de publicar, e só se não estiver apagado nem oculto. */
export async function editar(userId: string, id: string, texto: string, agora = new Date(), abertos: ReadonlySet<Recurso> = new Set()): Promise<{ ok: true; item: ComentarioItem } | Falha> {
  const c = await lerComentario(id);
  if (!c || c.deleted_at || c.hidden_at) return { ok: false, erro: "Comentário não encontrado.", codigo: 404 };
  if (c.author_id !== userId) return { ok: false, erro: "Só quem escreveu pode editar.", codigo: 403 };
  if (!podeEditar(String(iso(c.created_at)), agora.getTime())) return { ok: false, erro: `Só dá para editar até ${REGRAS_COMENTARIO.editarMin} minutos depois de publicar.`, codigo: 403 };
  const pode = await podeComentar(userId, agora);
  if (!pode.ok) return negado(pode.motivo);
  const t = conferirTexto(texto);
  if (!t.ok) return { ok: false, erro: t.erro, codigo: 400 };
  await exec("UPDATE post_comments SET content = ?, content_hash = ?, edited_at = ? WHERE id = ?", [t.texto, hashDe(t.texto), sqlDate(agora), id]);
  const item = await comentarioPorId(id, abertos);
  return item ? { ok: true, item } : { ok: false, erro: "Comentário não encontrado.", codigo: 404 };
}

/** Só o autor. Apagado de verdade no texto (some do banco), a linha fica para não quebrar as respostas. Idempotente. */
export async function apagar(userId: string, id: string, agora = new Date()): Promise<{ ok: true } | Falha> {
  const c = await lerComentario(id);
  if (!c) return { ok: false, erro: "Comentário não encontrado.", codigo: 404 };
  if (c.author_id !== userId) return { ok: false, erro: "Só quem escreveu pode apagar.", codigo: 403 };
  if (c.deleted_at) return { ok: true };
  await tx(async (conn) => {
    await exec("UPDATE post_comments SET deleted_at = ?, content = '', content_hash = NULL, likes_count = 0 WHERE id = ?", [sqlDate(agora), id], conn);
    await exec("DELETE FROM post_comment_likes WHERE comment_id = ?", [id], conn);
    await contarComentarios(c.post_id, conn);
  });
  return { ok: true };
}

/** Curtir ou tirar a curtida (idempotente). Não curte o próprio comentário nem um apagado ou oculto. */
export async function curtir(userId: string, id: string, ligar: boolean): Promise<{ ok: true; curtiu: boolean; curtidas: number } | Falha> {
  const c = await lerComentario(id);
  if (!c || c.deleted_at || c.hidden_at) return { ok: false, erro: "Comentário não encontrado.", codigo: 404 };
  if (c.author_id === userId) return { ok: false, erro: "Você não pode curtir o seu próprio comentário.", codigo: 400 };
  const pode = await podeComentar(userId);
  if (!pode.ok) return negado(pode.motivo);
  const resp = await tx(async (conn) => {
    if (ligar) {
      const r = await exec("INSERT IGNORE INTO post_comment_likes (comment_id, user_id) VALUES (?, ?)", [id, userId], conn);
      if (r.affected) await exec("UPDATE post_comments SET likes_count = likes_count + 1 WHERE id = ?", [id], conn);
    } else {
      const r = await exec("DELETE FROM post_comment_likes WHERE comment_id = ? AND user_id = ?", [id, userId], conn);
      if (r.affected) await exec("UPDATE post_comments SET likes_count = GREATEST(likes_count, 1) - 1 WHERE id = ?", [id], conn);
    }
    const [n] = await query<{ likes_count: number }>("SELECT likes_count FROM post_comments WHERE id = ?", [id], conn);
    return { ok: true as const, curtiu: ligar, curtidas: Number(n?.likes_count ?? 0) };
  });
  if (ligar) {
    const [paga] = await query<{ n: number }>("SELECT COUNT(*) n FROM posts WHERE id = ? AND sponsor_order_id IS NOT NULL", [c.post_id]);
    if (!Number(paga?.n)) await registrarEvento(userId, "curtir_comentario", { ref: id });
  }
  return resp;
}

/**
 * Denunciar o comentário de outra pessoa. Uma vez por conta (repetir é aceito sem efeito), até 20 por dia. Quando contas diferentes somam
 * REGRAS_COMENTARIO.ocultarCom denúncias abertas, o comentário é ocultado sozinho até a equipe revisar (reversível em /admin/comentarios).
 */
export async function reportar(userId: string, id: string, motivo: string, nota?: string | null, agora = new Date()): Promise<{ ok: true; ocultado: boolean } | Falha> {
  if (!(MOTIVOS_COMENTARIO as readonly string[]).includes(motivo)) return { ok: false, erro: "Escolha um motivo.", codigo: 400 };
  const c = await lerComentario(id);
  if (!c || c.deleted_at || c.hidden_at) return { ok: false, erro: "Comentário não encontrado.", codigo: 404 };
  if (c.author_id === userId) return { ok: false, erro: "Você não pode denunciar o seu próprio comentário.", codigo: 400 };
  const pode = await podeComentar(userId, agora);
  if (!pode.ok) return negado(pode.motivo);
  const [ja] = await query<{ n: number }>("SELECT COUNT(*) n FROM reports WHERE target_type = 'post_comment' AND target_id = ? AND reporter_id = ?", [id, userId]);
  if (Number(ja?.n) > 0) return { ok: true, ocultado: false };
  const [dia] = await query<{ n: number }>("SELECT COUNT(*) n FROM reports WHERE reporter_id = ? AND created_at >= ?", [userId, sqlDate(new Date(agora.getTime() - 24 * 3_600_000))]);
  if (Number(dia?.n) >= REGRAS_COMENTARIO.denunciasPorDia) return { ok: false, erro: "Você já enviou muitas denúncias hoje. Tente amanhã.", codigo: 429 };
  const ocultado = await tx(async (conn) => {
    await exec("INSERT IGNORE INTO reports (target_type, target_id, reporter_id, reason, note) VALUES ('post_comment', ?, ?, ?, ?)", [id, userId, motivo, (nota ?? "").trim().slice(0, 300) || null], conn);
    const [n] = await query<{ n: number }>("SELECT COUNT(DISTINCT reporter_id) n FROM reports WHERE target_type = 'post_comment' AND target_id = ? AND status = 'aberta'", [id], conn);
    if (Number(n?.n) < REGRAS_COMENTARIO.ocultarCom) return false;
    const r = await exec(
      "UPDATE post_comments SET hidden_at = ?, hidden_by = 'denuncias', hidden_reason = 'Ocultado por denúncias, aguardando revisão' WHERE id = ? AND hidden_at IS NULL AND deleted_at IS NULL",
      [sqlDate(agora), id],
      conn,
    );
    if (r.affected) await contarComentarios(c.post_id, conn);
    return r.affected > 0;
  });
  if (ocultado) await log(c.author_id, "comentario_ocultar_auto", { id, postId: c.post_id }, "Ocultado por denúncias");
  return { ok: true, ocultado };
}

export type EstadoLeitor = { pode: PodeComentar; curtidos: string[]; meus: { id: string; editarAte: string | null }[]; reportados: string[] };

/** O que a tela precisa saber de quem está logado nesta matéria (vem pela API, nunca no HTML público). */
export async function estadoDoLeitor(userId: string, postId: string, agora = new Date()): Promise<EstadoLeitor> {
  const [pode, curtidos, meus, reportados] = await Promise.all([
    podeComentar(userId, agora),
    query<{ comment_id: string }>("SELECT l.comment_id FROM post_comment_likes l JOIN post_comments c ON c.id = l.comment_id WHERE l.user_id = ? AND c.post_id = ?", [userId, postId]),
    query<{ id: string; created_at: string }>("SELECT id, created_at FROM post_comments WHERE author_id = ? AND post_id = ? AND deleted_at IS NULL AND hidden_at IS NULL", [userId, postId]),
    query<{ target_id: string }>("SELECT r.target_id FROM reports r JOIN post_comments c ON c.id = r.target_id WHERE r.reporter_id = ? AND r.target_type = 'post_comment' AND c.post_id = ?", [userId, postId]),
  ]);
  return {
    pode,
    curtidos: curtidos.map((r) => r.comment_id),
    meus: meus.map((m) => {
      const ate = Date.parse(String(iso(m.created_at))) + REGRAS_COMENTARIO.editarMin * 60_000;
      return { id: m.id, editarAte: ate > agora.getTime() ? new Date(ate).toISOString() : null };
    }),
    reportados: reportados.map((r) => r.target_id),
  };
}
