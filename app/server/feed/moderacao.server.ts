// Painel do Feed (/admin/feed): publicações denunciadas, ocultas e recentes, e as perguntas do dia. Ocultar tem volta; apagar não.
import { publicacaoUrl } from "~/lib/feed";
import { diaBrasilia, somarDias } from "~/visitas/core/dia";
import { log } from "../admin/log.server";
import { exec, iso, query, sqlDate, tx } from "../db.server";
import { apagarFotos, esvaziar } from "./escrita.server";
import { perguntaDe } from "./pergunta.server";

export type AbaFeed = "denunciadas" | "ocultas" | "recentes" | "perguntas";
export type LinhaFeed = {
  id: string; url: string; texto: string; criadoEm: string; oculta: boolean; motivoOculta: string | null; automatica: boolean; spoiler: boolean; extra: string | null;
  curtidas: number; respostas: number; fotos: string[]; autor: { id: string; nome: string; username: string | null }; denuncias: { motivo: string; nota: string | null; quando: string }[];
};
const ABERTA = "EXISTS (SELECT 1 FROM reports r WHERE r.target_type = 'feed_post' AND r.target_id = f.id AND r.status = 'aberta')";
const FILTRO: Record<Exclude<AbaFeed, "perguntas">, string> = { denunciadas: ABERTA, ocultas: "f.hidden_at IS NOT NULL", recentes: "1 = 1" };
const POR_PAGINA = 40;

export async function numerosFeed(agora = new Date()) {
  const [r] = await query<{ denunciadas: number; ocultas: number; hoje: number }>(
    `SELECT (SELECT COUNT(DISTINCT target_id) FROM reports WHERE target_type = 'feed_post' AND status = 'aberta') AS denunciadas,
            (SELECT COUNT(*) FROM feed_posts WHERE hidden_at IS NOT NULL AND deleted_at IS NULL) AS ocultas,
            (SELECT COUNT(*) FROM feed_posts WHERE deleted_at IS NULL AND created_at >= ?) AS hoje`, [sqlDate(new Date(agora.getTime() - 86_400_000))]);
  return { denunciadas: Number(r.denunciadas), ocultas: Number(r.ocultas), hoje: Number(r.hoje) };
}

export async function filaFeed(aba: Exclude<AbaFeed, "perguntas">, pagina = 1): Promise<{ linhas: LinhaFeed[]; mais: boolean }> {
  const rows = await query<{ id: string; author_id: string; content: string; created_at: string; hidden_at: string | null; hidden_reason: string | null; hidden_by: string | null; spoiler: number; attach_type: string | null; anime: string | null; pergunta: string | null; likes_count: number; comments_count: number; username: string | null; display_name: string | null }>(
    `SELECT f.id, f.author_id, f.content, f.created_at, f.hidden_at, f.hidden_reason, f.hidden_by, f.spoiler, f.attach_type, an.title AS anime, q.question AS pergunta, f.likes_count, f.comments_count, p.username, p.display_name
       FROM feed_posts f LEFT JOIN profiles p ON p.id = f.author_id LEFT JOIN anime_catalog an ON an.anilist_id = f.anime_id
       LEFT JOIN feed_prompt_days d ON d.day = f.prompt_day LEFT JOIN feed_prompts q ON q.id = d.prompt_id
      WHERE f.deleted_at IS NULL AND ${FILTRO[aba]} ORDER BY f.id DESC LIMIT ? OFFSET ?`, [POR_PAGINA + 1, (Math.max(1, pagina) - 1) * POR_PAGINA]);
  const linhas = rows.slice(0, POR_PAGINA), ids = linhas.map((r) => r.id);
  const [den, fotos] = ids.length
    ? await Promise.all([
        query<{ target_id: string; reason: string; note: string | null; created_at: string }>("SELECT target_id, reason, note, created_at FROM reports WHERE target_type = 'feed_post' AND status = 'aberta' AND target_id IN (?) ORDER BY created_at", [ids]),
        query<{ post_id: string; url: string }>("SELECT post_id, url FROM feed_post_images WHERE post_id IN (?) ORDER BY position", [ids]),
      ])
    : [[], []];
  return {
    mais: rows.length > POR_PAGINA,
    linhas: linhas.map((r) => ({
      id: r.id, url: publicacaoUrl(r.id), texto: r.content, criadoEm: iso(r.created_at)!, oculta: Boolean(r.hidden_at), motivoOculta: r.hidden_reason, automatica: r.hidden_by === "denuncias", spoiler: Boolean(Number(r.spoiler)),
      extra: [r.pergunta && `Resposta a “${r.pergunta}”`, r.attach_type === "figurinha" ? "Com figurinha" : r.attach_type === "quarto" ? "Com o quarto" : null, r.anime && `Anime: ${r.anime}`].filter(Boolean).join(", ") || null,
      curtidas: Number(r.likes_count), respostas: Number(r.comments_count), fotos: fotos.filter((x) => x.post_id === r.id).map((x) => x.url),
      autor: { id: r.author_id, nome: r.display_name?.trim() || r.username || "Conta sem nome", username: r.username },
      denuncias: den.filter((d) => d.target_id === r.id).map((d) => ({ motivo: d.reason, nota: d.note, quando: iso(d.created_at)! })),
    })),
  };
}

type Resultado = { ok: true } | { ok: false; erro: string };
const FALTOU: Resultado = { ok: false, erro: "Publicação não encontrada." };
const ler = async (id: string) => (await query<{ author_id: string }>("SELECT author_id FROM feed_posts WHERE id = ? AND deleted_at IS NULL", [id]))[0];
const fechar = (id: string, status: "resolvida" | "descartada", por: string) =>
  exec("UPDATE reports SET status = ?, resolved_by = ?, resolved_at = UTC_TIMESTAMP(3) WHERE target_type = 'feed_post' AND target_id = ? AND status = 'aberta'", [status, por.slice(0, 40), id]);

export async function ocultarPublicacao(id: string, motivo: string, por: string): Promise<Resultado> {
  const p = await ler(id), m = motivo.trim().slice(0, 200);
  if (!p) return FALTOU;
  if (!m) return { ok: false, erro: "Escreva o motivo." };
  await exec("UPDATE feed_posts SET hidden_at = COALESCE(hidden_at, UTC_TIMESTAMP(3)), hidden_reason = ?, hidden_by = ? WHERE id = ?", [m, por.slice(0, 40), id]);
  await fechar(id, "resolvida", por);
  await log(p.author_id, "feed_ocultar", { id }, m);
  return { ok: true };
}

/** Devolve ao Feed (ou só descarta as denúncias, se ela nem estava oculta). */
export async function reexibirPublicacao(id: string, por: string): Promise<Resultado> {
  const p = await ler(id);
  if (!p) return FALTOU;
  await exec("UPDATE feed_posts SET hidden_at = NULL, hidden_reason = NULL, hidden_by = NULL WHERE id = ?", [id]);
  await fechar(id, "descartada", por);
  await log(p.author_id, "feed_reexibir", { id });
  return { ok: true };
}

export async function apagarPelaEquipe(id: string, motivo: string): Promise<Resultado> {
  const p = await ler(id), m = motivo.trim().slice(0, 200);
  if (!p) return FALTOU;
  if (!m) return { ok: false, erro: "Escreva o motivo." };
  await apagarFotos(await tx((conn) => esvaziar(conn, id, new Date())));
  await log(p.author_id, "feed_apagar", { id }, m);
  return { ok: true };
}

export type LinhaPergunta = { id: number; texto: string; ativa: boolean; ultimo: string | null; respostas: number };
export async function perguntas(): Promise<{ hoje: string | null; amanha: string | null; lista: LinhaPergunta[] }> {
  const hoje = diaBrasilia();
  const textoHoje = await perguntaDe(hoje);
  const [[am], lista] = await Promise.all([
    query<{ question: string }>("SELECT p.question FROM feed_prompt_days d JOIN feed_prompts p ON p.id = d.prompt_id WHERE d.day = ?", [somarDias(hoje, 1)]),
    query<{ id: number; question: string; active: number; ultimo: string | null; respostas: number }>(
      `SELECT p.id, p.question, p.active, (SELECT MAX(day) FROM feed_prompt_days d WHERE d.prompt_id = p.id) AS ultimo,
              (SELECT COUNT(*) FROM feed_posts f JOIN feed_prompt_days d ON d.day = f.prompt_day WHERE d.prompt_id = p.id AND f.deleted_at IS NULL) AS respostas
         FROM feed_prompts p ORDER BY p.active DESC, ultimo IS NOT NULL, ultimo, p.id`),
  ]);
  return { hoje: textoHoje, amanha: am?.question ?? null, lista: lista.map((l) => ({ id: Number(l.id), texto: l.question, ativa: Boolean(Number(l.active)), ultimo: l.ultimo ? String(l.ultimo).slice(0, 10) : null, respostas: Number(l.respostas) })) };
}

export async function criarPergunta(texto: string): Promise<Resultado> {
  const t = texto.replace(/\s+/g, " ").trim();
  if (t.length < 10 || t.length > 160) return { ok: false, erro: "A pergunta precisa ter de 10 a 160 letras." };
  const r = await exec("INSERT IGNORE INTO feed_prompts (question) VALUES (?)", [t]);
  if (!r.affected) return { ok: false, erro: "Essa pergunta já existe." };
  await log(null, "feed_pergunta_criar", { texto: t });
  return { ok: true };
}

export async function ativarPergunta(id: number, ativa: boolean): Promise<Resultado> {
  await exec("UPDATE feed_prompts SET active = ? WHERE id = ?", [ativa ? 1 : 0, id]);
  await log(null, "feed_pergunta_ativar", { id, ativa });
  return { ok: true };
}

/** Escolhe a pergunta de amanhã. A de hoje não muda: já pode ter resposta. */
export async function usarAmanha(id: number): Promise<Resultado> {
  const [p] = await query("SELECT 1 AS x FROM feed_prompts WHERE id = ? AND active = 1", [id]);
  if (!p) return { ok: false, erro: "Ligue a pergunta antes." };
  await exec("INSERT INTO feed_prompt_days (day, prompt_id) VALUES (?, ?) ON DUPLICATE KEY UPDATE prompt_id = VALUES(prompt_id)", [somarDias(diaBrasilia(), 1), id]);
  await log(null, "feed_pergunta_amanha", { id });
  return { ok: true };
}
