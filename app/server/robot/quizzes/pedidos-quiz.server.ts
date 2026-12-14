// Fila de quizzes com IA (ai_requests.kind = 'quiz', a mesma tabela dos artigos): o admin pede na tela Quizzes, a tarefa
// `pedidos-ia` monta o quiz com os dados do AniList e grava como RASCUNHO em `quizzes`. Docs: docs/plano-telas-painel.md, tela 6.
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { TRAVADO_MIN, type StatusPedido } from "~/lib/artigos-ia";
import { slugify } from "~/lib/post-editor";
import { SEASON_PT, currentSeason } from "~/lib/anime";
import { chaveAssunto, montarIdeiasQuiz, type CandidatoIdeia, type FonteIdeia, type IdeiaQuiz } from "~/lib/quiz-ideias";
import { diaBrasilia } from "~/visitas/core/dia";
import type { QuizKind } from "~/lib/quiz";
import type { QuizData } from "~/lib/quiz-regras";
import { gql } from "../../anime/anilist.server";
import { trackRun } from "../../cron/runner.server";
import { exec, hasDatabase, iso, query, tx } from "../../db.server";
import { getConfig, modelCallsLast24h, recordUsage } from "../config.server";
import { parseGeminiJson } from "../contract";
import { generateWithGemini } from "../gemini.server";
import { localizeImages } from "../media.server";
import { ModelChain, newsModelChain } from "../model-chain";
import { QUIZ_JSON_SCHEMA, QUIZ_MEDIA_QUERY, QUIZ_SYSTEM, buildQuizUserPrompt, montarContextoQuiz, toQuizData, type AniMediaQuiz, type QuizBruto } from "./quiz-ia";

const MAX_TENTATIVAS = 3;
const RESERVA_NOTICIAS = 10;

export type PedidoQuiz = {
  id: number;
  tipo: QuizKind;
  assunto: string;
  animeTitulo: string | null;
  status: StatusPedido;
  travado: boolean;
  tentativas: number;
  erro: string | null;
  quizId: string | null;
  quizTitulo: string | null;
  criadoEm: string;
};

/** Pedidos em andamento, falhos e os prontos cujo quiz ainda é rascunho (os publicados saem daqui). */
export async function listarPedidosQuiz(): Promise<PedidoQuiz[]> {
  const rows = await query<{
    id: number; subkind: QuizKind; topic: string; anime: string | null; status: StatusPedido; attempts: number; error: string | null; quiz_id: string | null; quiz_title: string | null; created_at: string; travado: number;
  }>(
    `SELECT r.id, r.subkind, r.topic, a.title AS anime, r.status, r.attempts, r.error, r.quiz_id, q.title AS quiz_title, r.created_at,
            (r.status = 'generating' AND r.started_at < UTC_TIMESTAMP(3) - INTERVAL ${TRAVADO_MIN} MINUTE) AS travado
       FROM ai_requests r LEFT JOIN anime_catalog a ON a.anilist_id = r.anilist_id LEFT JOIN quizzes q ON q.id = r.quiz_id
      WHERE r.kind = 'quiz' AND (r.status <> 'done' OR q.status = 'draft') AND (r.status <> 'canceled' OR r.updated_at > UTC_TIMESTAMP(3) - INTERVAL 7 DAY)
      ORDER BY FIELD(r.status, 'generating', 'pending', 'done', 'failed', 'canceled'), r.created_at DESC LIMIT 30`,
  );
  return rows.map((r) => ({
    id: Number(r.id),
    tipo: r.subkind,
    assunto: r.topic,
    animeTitulo: r.anime,
    status: r.status,
    travado: !!Number(r.travado),
    tentativas: Number(r.attempts),
    erro: r.error,
    quizId: r.quiz_id,
    quizTitulo: r.quiz_title,
    criadoEm: iso(r.created_at)!,
  }));
}

const Novo = z.object({
  tipo: z.enum(["personalidade", "conhecimento"]),
  assunto: z.string().trim().min(2, "Escreva o assunto (2 letras ou mais).").max(200, "O assunto passou de 200 caracteres."),
  animeId: z.number().int().positive().nullable(),
  observacoes: z.string().trim().max(1000, "As observações passaram de 1000 caracteres."),
});

export async function criarPedidoQuiz(bruto: unknown): Promise<{ ok: true } | { ok: false; erro: string }> {
  const p = Novo.safeParse(bruto);
  if (!p.success) return { ok: false, erro: p.error.issues[0]?.message ?? "Confira os campos." };
  const e = p.data;
  await exec("INSERT INTO ai_requests (kind, subkind, topic, anilist_id, notes) VALUES ('quiz', ?, ?, ?, ?)", [e.tipo, e.assunto, e.animeId, e.observacoes || null]);
  return { ok: true };
}

export const cancelarPedidoQuiz = async (id: number) => (await exec("UPDATE ai_requests SET status = 'canceled' WHERE id = ? AND kind = 'quiz' AND status IN ('pending', 'generating')", [id])).affected > 0;

export const tentarPedidoQuiz = async (id: number) =>
  (
    await exec(
      `UPDATE ai_requests SET status = 'pending', attempts = 0, error = NULL, started_at = NULL
        WHERE id = ? AND kind = 'quiz' AND (status IN ('failed', 'canceled') OR (status = 'generating' AND started_at < UTC_TIMESTAMP(3) - INTERVAL ${TRAVADO_MIN} MINUTE))`,
      [id],
    )
  ).affected > 0;

/** Tira o pedido da lista (o quiz gerado continua em Quizzes, onde se apaga se quiser). */
export const apagarPedidoQuiz = async (id: number) => (await exec("DELETE FROM ai_requests WHERE id = ? AND kind = 'quiz' AND status IN ('done', 'failed', 'canceled')", [id])).affected > 0;

export async function gerarAgoraQuiz(): Promise<{ ok: true } | { ok: false; erro: string }> {
  if (!process.env.GEMINI_API_KEY) return { ok: false, erro: "Falta a chave do Gemini no servidor (GEMINI_API_KEY)." };
  const [r] = await query<{ pend: number; esc: number }>(
    `SELECT SUM(status = 'pending') AS pend, SUM(status = 'generating' AND started_at >= UTC_TIMESTAMP(3) - INTERVAL ${TRAVADO_MIN} MINUTE) AS esc FROM ai_requests WHERE kind = 'quiz'`,
  );
  if (Number(r?.esc ?? 0) > 0) return { ok: false, erro: "Já tem um quiz sendo montado. Espere terminar." };
  if (!Number(r?.pend ?? 0)) return { ok: false, erro: "Não há pedido de quiz na fila." };
  trackRun("pedidos-quiz-painel", () => processarFilaQuiz()).catch((e) => console.error("[quizzes-ia] rodada do painel falhou:", e));
  return { ok: true };
}

// ───────────── Ideias de quizzes para hoje ─────────────

/**
 * Candidatos de cada fonte, só com dado nosso: mais vistos no contador de visitas (páginas de anime e matérias com anime),
 * animes com mais notícias em 7 dias, populares da temporada, "em alta" do AniList e os clássicos do catálogo.
 */
async function candidatosIdeias(): Promise<Partial<Record<FonteIdeia, CandidatoIdeia[]>>> {
  const fmt = new Intl.NumberFormat("pt-BR");
  const { season, year } = currentSeason();
  const [visitas, noticias, temporada, emalta, catalogo] = await Promise.all([
    query<{ id: number; titulo: string; v: number }>(
      `SELECT x.id, c.title AS titulo, SUM(x.v) AS v FROM (
         SELECT CAST(SUBSTRING_INDEX(path, '/', -1) AS UNSIGNED) AS id, SUM(views) AS v FROM visit_pages WHERE kind = 'anime' AND day >= CURDATE() - INTERVAL 7 DAY GROUP BY path
         UNION ALL
         SELECT p.anilist_id AS id, SUM(vp.views) AS v FROM visit_pages vp JOIN posts p ON vp.path IN (CONCAT('/noticias/', p.slug), CONCAT('/artigos/', p.slug))
          WHERE vp.kind = 'materia' AND vp.day >= CURDATE() - INTERVAL 7 DAY AND p.anilist_id IS NOT NULL GROUP BY p.anilist_id
       ) x JOIN anime_catalog c ON c.anilist_id = x.id AND c.is_adult = 0 GROUP BY x.id, c.title ORDER BY v DESC LIMIT 20`,
    ).catch(() => []),
    query<{ id: number; titulo: string; n: number }>(
      `SELECT p.anilist_id AS id, c.title AS titulo, COUNT(*) AS n FROM posts p JOIN anime_catalog c ON c.anilist_id = p.anilist_id AND c.is_adult = 0
        WHERE p.status = 'published' AND p.sponsor_order_id IS NULL AND p.published_at >= UTC_TIMESTAMP(3) - INTERVAL 7 DAY GROUP BY p.anilist_id, c.title ORDER BY n DESC LIMIT 20`,
    ),
    query<{ id: number; titulo: string; pop: number }>("SELECT anilist_id AS id, title AS titulo, popularity AS pop FROM anime_catalog WHERE season = ? AND season_year = ? AND is_adult = 0 ORDER BY popularity DESC LIMIT 20", [season, year]),
    query<{ id: number; titulo: string; r: number }>("SELECT anilist_id AS id, title AS titulo, trending_rank AS r FROM anime_catalog WHERE trending_rank IS NOT NULL AND is_adult = 0 ORDER BY trending_rank LIMIT 20"),
    query<{ id: number; titulo: string; pop: number }>("SELECT anilist_id AS id, title AS titulo, popularity AS pop FROM anime_catalog WHERE is_adult = 0 ORDER BY popularity DESC LIMIT 40"),
  ]);
  return {
    visitas: visitas.map((r) => ({ anilistId: Number(r.id), titulo: r.titulo, sinal: Number(r.v), motivo: `${fmt.format(Number(r.v))} visitas na semana` })),
    noticias: noticias.map((r) => ({ anilistId: Number(r.id), titulo: r.titulo, sinal: Number(r.n), motivo: `${r.n} notícia${Number(r.n) === 1 ? "" : "s"} em 7 dias` })),
    temporada: temporada.map((r, i) => ({ anilistId: Number(r.id), titulo: r.titulo, sinal: Number(r.pop), motivo: `${i + 1}º mais popular de ${SEASON_PT[season]} ${year}` })),
    emalta: emalta.map((r) => ({ anilistId: Number(r.id), titulo: r.titulo, sinal: 30 - Number(r.r), motivo: `${r.r}º em alta no AniList` })),
    catalogo: catalogo.map((r) => ({ anilistId: Number(r.id), titulo: r.titulo, sinal: Number(r.pop), motivo: "um dos mais populares de todos os tempos" })),
  };
}

/** Ideias do dia (mudam a cada dia; `lote` troca o sorteio, como "Outras ideias"). Some o que já foi pedido ou publicado. */
export async function ideiasDeQuiz(lote = 0): Promise<IdeiaQuiz[]> {
  const [fontes, pedidos, quizzes] = await Promise.all([
    candidatosIdeias(),
    query<{ anilist_id: number | null; subkind: string; topic: string; recente: number }>(
      "SELECT anilist_id, subkind, topic, created_at >= UTC_TIMESTAMP(3) - INTERVAL 5 DAY AS recente FROM ai_requests WHERE kind = 'quiz' AND status <> 'canceled'",
    ),
    query<{ anilist_id: number | null; kind: string; title: string }>("SELECT anilist_id, kind, title FROM quizzes"),
  ]);
  const feitos = new Set<string>();
  const assuntosFeitos = new Set<string>();
  const recentes = new Set<number>();
  for (const r of pedidos) {
    assuntosFeitos.add(chaveAssunto(r.topic));
    if (!r.anilist_id) continue;
    feitos.add(`${r.anilist_id}:${r.subkind}`);
    if (Number(r.recente)) recentes.add(Number(r.anilist_id));
  }
  for (const q of quizzes) {
    assuntosFeitos.add(chaveAssunto(q.title));
    if (q.anilist_id) feitos.add(`${q.anilist_id}:${q.kind}`);
  }
  const dia = diaBrasilia();
  return montarIdeiasQuiz({ fontes, feitos, assuntosFeitos, recentes, semente: `${dia}:${lote}`, mes: Number(dia.slice(5, 7)) });
}

// ───────────── Rodada ─────────────

type Linha = { id: number; subkind: QuizKind; topic: string; anilist_id: number | null; notes: string | null; attempts: number };

async function pegarProximo(): Promise<Linha | null> {
  for (let i = 0; i < 3; i++) {
    const [r] = await query<Linha>("SELECT id, subkind, topic, anilist_id, notes, attempts FROM ai_requests WHERE kind = 'quiz' AND status = 'pending' ORDER BY created_at LIMIT 1");
    if (!r) return null;
    if ((await exec("UPDATE ai_requests SET status = 'generating', attempts = attempts + 1, started_at = UTC_TIMESTAMP(3), error = NULL WHERE id = ? AND status = 'pending'", [r.id])).affected) return r;
  }
  return null;
}

/** Troca as imagens do AniList pelas nossas (/media/robo); a que falhar fica a original (https). */
async function localizarImagens(data: QuizData, log: (m: string) => void): Promise<QuizData> {
  const urls = [...data.results.map((r) => r.image), ...data.questions.map((q) => q.image)].filter((u): u is string => !!u && /^https:/.test(u));
  if (!urls.length) return data;
  const mapa = await localizeImages(urls, log);
  const troca = (u?: string) => (u ? (mapa.get(u)?.url ?? u) : u);
  return { results: data.results.map((r) => ({ ...r, image: troca(r.image) })), questions: data.questions.map((q) => ({ ...q, image: troca(q.image) })) };
}

async function montar(req: Linha, chain: ModelChain, log: (m: string) => void): Promise<string | null> {
  const anime = req.anilist_id ? ((await gql<{ Media: AniMediaQuiz | null }>(QUIZ_MEDIA_QUERY, { id: req.anilist_id }).catch(() => null))?.Media ?? null) : null;
  if (req.anilist_id && !anime) throw new Error("Não consegui ler o anime no AniList. Tente de novo mais tarde.");
  const ctx = montarContextoQuiz(anime);
  const recentes = (await query<{ title: string }>("SELECT title FROM quizzes ORDER BY created_at DESC LIMIT 15")).map((r) => r.title);
  const base = buildQuizUserPrompt({ kind: req.subkind, topic: req.topic, notes: req.notes, recentTitles: recentes }, ctx);
  let user = base;
  let saida: { raw: QuizBruto; data: QuizData; problems: string[] } | null = null;
  for (let v = 0; v < 2; v++) {
    const res = await chain.generate({ system: QUIZ_SYSTEM, user });
    const raw = parseGeminiJson(res.text) as QuizBruto;
    saida = { raw, ...toQuizData(raw, req.subkind, ctx) };
    if (!saida.problems.length) break;
    log(`Quiz "${req.topic}", versão ${v + 1}: ${saida.problems.slice(0, 3).join(" ")}`);
    user = `${base}\n\nA VERSÃO ANTERIOR TINHA ESTES PROBLEMAS (corrija):\n${saida.problems.map((p) => `- ${p}`).join("\n")}`;
  }
  if (!saida || saida.problems.length) throw new Error(`Quiz fora das regras: ${saida?.problems.slice(0, 3).join(" ") ?? "sem resposta"}`);

  const [st] = await query<{ status: string }>("SELECT status FROM ai_requests WHERE id = ?", [req.id]);
  if (st?.status !== "generating") {
    log("Pedido cancelado enquanto montava: quiz descartado.");
    return null;
  }
  const data = await localizarImagens(saida.data, log);
  const capa = ctx.capa ? ((await localizeImages([ctx.capa], log)).get(ctx.capa)?.url ?? ctx.capa) : null;
  const titulo = String(saida.raw.title ?? "").trim().slice(0, 140) || req.topic.slice(0, 140);
  const base0 = slugify(titulo).slice(0, 80) || `quiz-${Date.now().toString(36)}`;
  let slug = base0;
  for (let i = 0; i < 5 && (await query("SELECT 1 FROM quizzes WHERE slug = ? LIMIT 1", [slug])).length; i++) slug = `${base0}-${Date.now().toString(36).slice(-4)}${i}`;
  const id = randomUUID();
  await tx(async (conn) => {
    await conn.query(
      "INSERT INTO quizzes (id, slug, title, description, cover_url, kind, data, questions_count, status, anilist_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, UTC_TIMESTAMP(3), UTC_TIMESTAMP(3))",
      [id, slug, titulo, String(saida!.raw.description ?? "").trim().slice(0, 600), capa, req.subkind, JSON.stringify(data), data.questions.length, req.anilist_id],
    );
    await conn.query("UPDATE ai_requests SET status = 'done', quiz_id = ?, error = NULL WHERE id = ? AND status = 'generating'", [id, req.id]);
  });
  log(`Quiz pronto para revisar: "${titulo}" (rascunho).`);
  return id;
}

/** Até `max` pedidos de quiz. Mesma cota e mesma reserva das notícias que os artigos. */
export async function processarFilaQuiz(max = 1): Promise<{ montados: number; falhas: number; motivo?: string }> {
  const log = (m: string) => console.log(`[quizzes-ia] ${m.slice(0, 300)}`);
  if (!hasDatabase()) return { montados: 0, falhas: 0, motivo: "sem banco" };
  await exec(
    `UPDATE ai_requests SET status = IF(attempts >= ${MAX_TENTATIVAS}, 'failed', 'pending'), error = 'Ficou travado montando (o servidor reiniciou?).'
      WHERE kind = 'quiz' AND status = 'generating' AND started_at < UTC_TIMESTAMP(3) - INTERVAL ${TRAVADO_MIN} MINUTE`,
  );
  if (!process.env.GEMINI_API_KEY) return { montados: 0, falhas: 0, motivo: "sem GEMINI_API_KEY" };
  const cfg = await getConfig();
  const chain = new ModelChain(newsModelChain(cfg.modelo), {
    canUse: async (m) => (await modelCallsLast24h(m)) < cfg.chamadasDiaPorModelo - RESERVA_NOTICIAS,
    record: (u) => recordUsage({ runId: null, candidateId: null, ...u }),
    generate: (o) => generateWithGemini({ ...o, jsonSchema: QUIZ_JSON_SCHEMA }),
    log,
  });
  let montados = 0;
  let falhas = 0;
  for (let i = 0; i < max; i++) {
    if (chain.exhausted()) return { montados, falhas, motivo: "cota do Gemini" };
    const req = await pegarProximo();
    if (!req) break;
    try {
      if (await montar(req, chain, log)) montados++;
    } catch (e) {
      falhas++;
      const msg = e instanceof Error ? e.message : String(e);
      log(`Pedido ${req.id} falhou: ${msg}`);
      if (/429|cota/i.test(msg)) {
        await exec("UPDATE ai_requests SET status = 'pending', attempts = GREATEST(attempts - 1, 0), error = ? WHERE id = ? AND status = 'generating'", [msg.slice(0, 500), req.id]);
        return { montados, falhas, motivo: "cota do Gemini" };
      }
      await exec("UPDATE ai_requests SET status = ?, error = ? WHERE id = ? AND status = 'generating'", [Number(req.attempts) + 1 >= MAX_TENTATIVAS ? "failed" : "pending", msg.slice(0, 500), req.id]);
    }
  }
  return { montados, falhas };
}
