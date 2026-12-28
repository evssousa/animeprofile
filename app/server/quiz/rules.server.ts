// Regras do quiz, só no servidor: lê o JSON sem confiar nele, valida, calcula o resultado e monta a versão pública
// (sem gabarito). Portado de animeprofile-old/src/lib/quiz.ts, sem zod.
import type { PublicQuiz, QuizArte, QuizKind } from "~/lib/quiz";

export { normalizeQuizData, quizOutcome, quizProblems, type QuizData, type QuizOption, type QuizOutcome, type QuizQuestion, type QuizResult } from "~/lib/quiz-regras";
import { normalizeQuizData, type QuizData } from "~/lib/quiz-regras";

/** Partidas a partir das quais a porcentagem diz alguma coisa (com 8 partidas, "13% das pessoas" é uma pessoa). */
export const MIN_PARTIDAS_PCT = 50;

export type AnimeDoQuiz = { cor: string | null; capa: string | null; personagens: unknown };

/** Cor e retratos: resultados (personalidade); pôster e personagens do anime (conhecimento); sem anime, as fotos das perguntas; por último, a capa. */
export function arteDoQuiz(kind: QuizKind, d: QuizData, anime: AnimeDoQuiz | null, coverUrl: string | null): QuizArte {
  let pers = anime?.personagens;
  if (typeof pers === "string") {
    try {
      pers = JSON.parse(pers);
    } catch {
      pers = [];
    }
  }
  const doAnime = [anime?.capa, ...(Array.isArray(pers) ? pers : []).slice(0, 2).map((p: { image?: unknown }) => p?.image)];
  const opcoes = kind === "personalidade" ? [d.results.map((r) => r.image), doAnime] : [doAnime, d.questions.map((q) => q.image)];
  const limpas = opcoes.map((l) => [...new Set(l.filter((x): x is string => typeof x === "string" && x !== ""))]);
  const rostos = limpas.find((l) => l.length >= 3) ?? limpas.find((l) => l.length) ?? (coverUrl ? [coverUrl] : []);
  return { cor: /^#[0-9a-f]{6}$/i.test(anime?.cor ?? "") ? anime!.cor : null, rostos: rostos.slice(0, 8) };
}

/** "23% tiveram esse resultado": null enquanto ninguém jogou. */
export function resultShare(counts: { result_id: string; plays: number }[], resultId: string): number | null {
  const total = counts.reduce((s, c) => s + Number(c.plays), 0);
  if (!total) return null;
  const mine = Number(counts.find((c) => c.result_id === resultId)?.plays ?? 0);
  return Math.round((mine / total) * 100);
}

type PublicSource = { id: string; slug: string; title: string; description: string; cover_url: string | null; kind: QuizKind; data: unknown; plays_old: number; plays_new: number; published_at: string | null; updated_at: string | null; anime?: AnimeDoQuiz | null };

/** A versão que a página recebe: perguntas e opções só com texto e imagem. Sem gabarito; os resultados, só na personalidade e sem o id. */
export function publicQuiz(row: PublicSource, iso: (v: string | null | undefined) => string | undefined): PublicQuiz {
  const d = normalizeQuizData(row.data);
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    coverUrl: row.cover_url,
    kind: row.kind,
    plays: Number(row.plays_old) + Number(row.plays_new),
    publishedAt: iso(row.published_at) ?? null,
    updatedAt: iso(row.updated_at) ?? null,
    arte: arteDoQuiz(row.kind, d, row.anime ?? null, row.cover_url),
    resultados: row.kind === "personalidade" ? d.results.map((r) => ({ title: r.title, ...(r.image ? { image: r.image } : {}) })) : [],
    questions: d.questions.map((q) => ({
      id: q.id,
      text: q.text,
      ...(q.image ? { image: q.image } : {}),
      options: q.options.map((o) => ({ id: o.id, text: o.text, ...(o.image ? { image: o.image } : {}) })),
    })),
  };
}
