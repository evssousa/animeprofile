// Regras do quiz, só no servidor: lê o JSON sem confiar nele, valida, calcula o resultado e monta a versão pública
// (sem gabarito). Portado de animeprofile-old/src/lib/quiz.ts, sem zod.
import type { PublicQuiz, QuizKind } from "~/lib/quiz";

export { normalizeQuizData, quizOutcome, quizProblems, type QuizData, type QuizOption, type QuizOutcome, type QuizQuestion, type QuizResult } from "~/lib/quiz-regras";
import { normalizeQuizData } from "~/lib/quiz-regras";

/** "23% tiveram esse resultado": null enquanto ninguém jogou. */
export function resultShare(counts: { result_id: string; plays: number }[], resultId: string): number | null {
  const total = counts.reduce((s, c) => s + Number(c.plays), 0);
  if (!total) return null;
  const mine = Number(counts.find((c) => c.result_id === resultId)?.plays ?? 0);
  return Math.round((mine / total) * 100);
}

type PublicSource = { id: string; slug: string; title: string; description: string; cover_url: string | null; kind: QuizKind; data: unknown; plays_old: number; plays_new: number; published_at: string | null; updated_at: string | null };

/** A versão que a página recebe: perguntas e opções só com texto e imagem. Sem gabarito, sem resultados. */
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
    questions: d.questions.map((q) => ({
      id: q.id,
      text: q.text,
      ...(q.image ? { image: q.image } : {}),
      options: q.options.map((o) => ({ id: o.id, text: o.text, ...(o.image ? { image: o.image } : {}) })),
    })),
  };
}
