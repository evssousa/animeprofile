// Quizzes do painel (/admin/quizzes): lista, editor, publicar/despublicar, apagar rascunho e "Testar" (sem contar partida).
// Grava em `quizzes` (migration 009). As regras são as de app/lib/quiz-regras.ts, conferidas de novo aqui antes de publicar.
import { randomUUID } from "node:crypto";
import type { RowDataPacket } from "mysql2/promise";
import { z } from "zod";
import { slugify } from "~/lib/post-editor";
import type { PublicQuiz, QuizFinish, QuizKind } from "~/lib/quiz";
import { faltaParaPublicar, normalizeQuizData, quizOutcome, quizProblems, type QuizData } from "~/lib/quiz-regras";
import { arteDoQuiz } from "~/server/quiz/rules.server";
import { clearCache } from "../cache.server";
import { hasDatabase, iso, query, tx } from "../db.server";

export type FiltroQuiz = "todos" | "published" | "draft";

export type LinhaQuiz = {
  id: string;
  slug: string;
  titulo: string;
  capa: string | null;
  tipo: QuizKind;
  status: "draft" | "published";
  perguntas: number;
  resultados: number;
  partidas: number;
  faltam: number;
  atualizadoEm: string | null;
};

type Row = {
  id: string; slug: string; title: string; description: string; cover_url: string | null; kind: QuizKind; data: unknown; status: "draft" | "published";
  questions_count: number; anilist_id: number | null; plays_old: number; plays_new: number; published_at: string | null; created_at: string; updated_at: string;
};

export async function listarQuizzes(filtro: FiltroQuiz): Promise<{ itens: LinhaQuiz[]; contagem: Record<FiltroQuiz, number> }> {
  if (!hasDatabase()) return { itens: [], contagem: { todos: 0, published: 0, draft: 0 } };
  const rows = await query<Row>("SELECT * FROM quizzes ORDER BY (status = 'draft') DESC, COALESCE(published_at, updated_at) DESC LIMIT 500");
  const itens = rows.map((r): LinhaQuiz => {
    const data = normalizeQuizData(r.data);
    return {
      id: r.id,
      slug: r.slug,
      titulo: r.title,
      capa: r.cover_url,
      tipo: r.kind,
      status: r.status,
      perguntas: data.questions.length,
      resultados: data.results.length,
      partidas: Number(r.plays_old) + Number(r.plays_new),
      faltam: quizProblems({ title: r.title, slug: r.slug, kind: r.kind, data }).length + (r.cover_url ? 0 : 1),
      atualizadoEm: iso(r.updated_at) ?? null,
    };
  });
  const contagem = { todos: itens.length, published: itens.filter((i) => i.status === "published").length, draft: itens.filter((i) => i.status === "draft").length };
  return { itens: filtro === "todos" ? itens : itens.filter((i) => i.status === filtro), contagem };
}

export type QuizEditavel = {
  id: string;
  slug: string;
  titulo: string;
  descricao: string;
  capa: string;
  tipo: QuizKind;
  status: "draft" | "published";
  animeId: number | null;
  animeTitulo: string | null;
  data: QuizData;
  partidas: number;
  /** Partidas por resultado: resultado com partidas não pode ser apagado (as contagens são por id). */
  partidasPorResultado: Record<string, number>;
  publicadoEm: string | null;
  atualizadoEm: string;
};

export async function carregarQuiz(id: string): Promise<QuizEditavel | null> {
  const [r] = await query<Row & { anime: string | null }>("SELECT q.*, a.title AS anime FROM quizzes q LEFT JOIN anime_catalog a ON a.anilist_id = q.anilist_id WHERE q.id = ?", [id]);
  if (!r) return null;
  const contagens = await query<{ result_id: string; n: number }>("SELECT result_id, plays_old + plays_new AS n FROM quiz_result_counts WHERE quiz_id = ?", [id]);
  return {
    id: r.id,
    slug: r.slug,
    titulo: r.title,
    descricao: r.description,
    capa: r.cover_url ?? "",
    tipo: r.kind,
    status: r.status,
    animeId: r.anilist_id ? Number(r.anilist_id) : null,
    animeTitulo: r.anime,
    data: normalizeQuizData(r.data),
    partidas: Number(r.plays_old) + Number(r.plays_new),
    partidasPorResultado: Object.fromEntries(contagens.filter((c) => Number(c.n) > 0).map((c) => [c.result_id, Number(c.n)])),
    publicadoEm: iso(r.published_at) ?? null,
    atualizadoEm: iso(r.updated_at)!,
  };
}

// ───────────── Salvar ─────────────

const Entrada = z.object({
  id: z.string().regex(/^[a-zA-Z0-9-]{8,36}$/).nullable(),
  titulo: z.string().trim().min(1, "Adicione um título.").max(140, "O título passou de 140 caracteres."),
  slug: z.string().trim().max(90),
  descricao: z.string().trim().max(600, "A descrição passou de 600 caracteres."),
  capa: z.string().trim().max(600),
  tipo: z.enum(["personalidade", "conhecimento"]),
  animeId: z.number().int().positive().nullable(),
  data: z.unknown(),
  atualizadoEm: z.string().nullable(),
});

export type AcaoQuiz = "draft" | "publish" | "keep" | "unpublish";
export type ResultadoSalvarQuiz = { ok: true; id: string; slug: string; status: "draft" | "published"; atualizadoEm: string } | { ok: false; erro: string; faltando?: string[]; conflito?: boolean };


export async function salvarQuiz(bruto: unknown, acao: AcaoQuiz): Promise<ResultadoSalvarQuiz> {
  const p = Entrada.safeParse(bruto);
  if (!p.success) return { ok: false, erro: p.error.issues[0]?.message ?? "Confira os campos." };
  const e = p.data;
  const data = normalizeQuizData(e.data);
  if (e.capa && !/^(https:\/\/|\/media\/)[^\s"<>]+$/.test(e.capa)) return { ok: false, erro: "A capa precisa ser uma imagem enviada ou um endereço https." };

  return tx<ResultadoSalvarQuiz>(async (conn) => {
    let atual: (RowDataPacket & Row) | undefined;
    if (e.id) {
      const [rows] = await conn.query<(RowDataPacket & Row)[]>("SELECT * FROM quizzes WHERE id = ? FOR UPDATE", [e.id]);
      atual = rows[0];
      if (!atual) return { ok: false, erro: "Este quiz não existe mais." };
      if (e.atualizadoEm && iso(atual.updated_at) !== e.atualizadoEm) return { ok: false, conflito: true, erro: "Este quiz foi alterado em outra aba (ou pelo robô). Copie o que mudou e recarregue." };
    }
    // Endereço e tipo travam depois da primeira publicação (o endereço é público; o tipo muda o sentido das partidas).
    const jaPublicado = !!atual?.published_at;
    const slug = jaPublicado ? atual!.slug : slugify(e.slug || e.titulo).slice(0, 90);
    const tipo = jaPublicado ? atual!.kind : e.tipo;
    if (!slug) return { ok: false, erro: "O endereço ficou vazio." };
    const [choque] = await conn.query<RowDataPacket[]>("SELECT 1 FROM quizzes WHERE slug = ? AND id <> ? LIMIT 1", [slug, e.id ?? "-"]);
    if (choque.length) return { ok: false, erro: "Já existe um quiz com esse endereço. Mude o endereço." };

    // Resultado com partidas não pode sumir (as contagens "23% tiveram este resultado" são por id).
    if (atual) {
      const [cont] = await conn.query<(RowDataPacket & { result_id: string; n: number })[]>("SELECT result_id, plays_old + plays_new AS n FROM quiz_result_counts WHERE quiz_id = ?", [atual.id]);
      const ids = new Set(data.results.map((r) => r.id));
      const perdido = cont.find((c) => Number(c.n) > 0 && !ids.has(c.result_id));
      if (perdido) return { ok: false, erro: `Um resultado com ${perdido.n} partidas foi apagado. Recarregue: resultado com partidas não pode sair.` };
    }

    const statusAtual = atual?.status ?? "draft";
    // Rascunho: "Salvar rascunho" (draft) e "Publicar" (publish). Publicado: "Salvar" (keep) e "Despublicar" (unpublish).
    const status = acao === "publish" ? "published" : acao === "keep" ? statusAtual : "draft";
    if (status === "published") {
      const falta = faltaParaPublicar({ titulo: e.titulo, slug, tipo, capa: e.capa, data });
      if (falta.length) return { ok: false, erro: `Falta para publicar: ${falta.length} ${falta.length === 1 ? "item" : "itens"}.`, faltando: falta };
    }
    const id = e.id ?? randomUUID();
    const valores = [slug, e.titulo, e.descricao, e.capa || null, tipo, JSON.stringify(data), data.questions.length, status, e.animeId];
    if (atual) {
      await conn.query(
        `UPDATE quizzes SET slug = ?, title = ?, description = ?, cover_url = ?, kind = ?, data = ?, questions_count = ?, status = ?, anilist_id = ?,
           published_at = IF(? = 'published' AND published_at IS NULL, UTC_TIMESTAMP(3), published_at), updated_at = UTC_TIMESTAMP(3) WHERE id = ?`,
        [...valores, status, id],
      );
    } else {
      await conn.query(
        `INSERT INTO quizzes (slug, title, description, cover_url, kind, data, questions_count, status, anilist_id, id, published_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, IF(? = 'published', UTC_TIMESTAMP(3), NULL), UTC_TIMESTAMP(3), UTC_TIMESTAMP(3))`,
        [...valores, id, status],
      );
    }
    const [[novo]] = await conn.query<(RowDataPacket & { updated_at: string })[]>("SELECT updated_at FROM quizzes WHERE id = ?", [id]);
    return { ok: true, id, slug, status, atualizadoEm: iso(novo.updated_at)! };
  }).then((r) => {
    if (r.ok) clearCache();
    return r;
  });
}

/** Apaga só rascunho (quiz publicado se despublica antes). */
export async function apagarQuiz(id: string): Promise<boolean> {
  const ok = await tx(async (conn) => {
    const [[r]] = await conn.query<(RowDataPacket & { status: string })[]>("SELECT status FROM quizzes WHERE id = ? FOR UPDATE", [id]);
    if (!r || r.status !== "draft") return false;
    await conn.query("DELETE FROM quiz_result_counts WHERE quiz_id = ?", [id]);
    await conn.query("DELETE FROM quiz_plays WHERE quiz_id = ?", [id]);
    await conn.query("DELETE FROM quizzes WHERE id = ?", [id]);
    await conn.query("UPDATE ai_requests SET quiz_id = NULL WHERE quiz_id = ?", [id]);
    return true;
  });
  if (ok) clearCache();
  return ok;
}

// ───────────── Testar (sem gravar partida) ─────────────

async function lerParaTestar(id: string) {
  const [r] = await query<Row>("SELECT * FROM quizzes WHERE id = ?", [id]);
  return r ? { row: r, data: normalizeQuizData(r.data) } : null;
}

/** A versão que o jogador recebe (sem gabarito), do jeito que está salvo agora, publicado ou não. */
export async function quizParaTestar(id: string): Promise<PublicQuiz | null> {
  const q = await lerParaTestar(id);
  if (!q) return null;
  return {
    id: q.row.id,
    slug: q.row.slug,
    title: q.row.title,
    description: q.row.description,
    coverUrl: q.row.cover_url,
    kind: q.row.kind,
    plays: 0,
    publishedAt: null,
    updatedAt: null,
    arte: arteDoQuiz(q.row.kind, q.data, null, q.row.cover_url),
    resultados: [],
    questions: q.data.questions.map((x) => ({ id: x.id, text: x.text, ...(x.image ? { image: x.image } : {}), options: x.options.map((o) => ({ id: o.id, text: o.text, ...(o.image ? { image: o.image } : {}) })) })),
  };
}

export async function responderTeste(id: string, pergunta: number, opcao: string) {
  const q = await lerParaTestar(id);
  const p = q?.data.questions[pergunta];
  if (!q || q.row.kind !== "conhecimento" || !p || !p.options.some((o) => o.id === opcao)) return null;
  return { correta: p.options.find((o) => o.correct)?.id ?? "", explicacao: p.explain };
}

export async function finalizarTeste(id: string, respostas: unknown): Promise<QuizFinish | null> {
  const q = await lerParaTestar(id);
  if (!q || !Array.isArray(respostas) || respostas.length !== q.data.questions.length || respostas.some((a) => typeof a !== "string" || a.length > 40)) return null;
  const o = quizOutcome(q.row.kind, q.data, respostas as string[]);
  if (!o) return null;
  return {
    result: { id: o.result.id, title: o.result.title, description: o.result.description, ...(o.result.image ? { image: o.result.image } : {}) },
    score: o.score,
    total: o.total,
    sharePct: null,
    ...(q.row.kind === "personalidade" ? { todos: q.data.results.map((r) => ({ id: r.id, title: r.title, ...(r.image ? { image: r.image } : {}), pct: null })) } : {}),
    ...(q.row.kind === "conhecimento"
      ? {
          review: q.data.questions.map((x, i) => ({
            questionId: x.id,
            escolhida: x.options.find((op) => op.id === respostas[i])?.id ?? null,
            correta: x.options.find((op) => op.correct)?.id ?? "",
            ...(x.explain ? { explicacao: x.explain } : {}),
          })),
        }
      : {}),
  };
}
