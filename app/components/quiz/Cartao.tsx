// Cartão de um quiz, usado na lista, no fim de cada quiz e na home.
import { Link } from "react-router";
import { CircleCheck } from "lucide-react";
import { ArteDoCartao, corDoPalco } from "~/components/quiz/Arte";
import { textoDoFeito, useFeitos } from "~/components/quiz/feitos";
import { QUIZ_KIND_INFO, quizPath, type QuizCardData } from "~/lib/quiz";

export const quantasPessoas = (n: number) => (n === 1 ? "1 pessoa fez" : `${n.toLocaleString("pt-BR")} pessoas fizeram`);

export function QuizCard({ quiz, tipo = true }: { quiz: QuizCardData; tipo?: boolean }) {
  const feito = useFeitos()[quiz.slug];
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-surface shadow-card transition-colors hover:border-brand/40">
      <div style={corDoPalco(quiz.arte)} className="quiz-palco aspect-[16/11] w-full overflow-hidden">
        <ArteDoCartao kind={quiz.kind} arte={quiz.arte} />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4 sm:p-5">
        {tipo && <p className="text-xs font-bold text-brand dark:text-glow">{QUIZ_KIND_INFO[quiz.kind].label}</p>}
        <h3 className="font-display text-lg leading-snug font-bold text-pretty">
          <Link to={quizPath(quiz.slug)} className="after:absolute after:inset-0 hover:underline">
            {quiz.title}
          </Link>
        </h3>
        <p className="mt-auto pt-1 text-sm text-ink-soft">
          {quiz.questions} perguntas{quiz.plays > 0 && `, ${quantasPessoas(quiz.plays)}`}
        </p>
        {feito && (
          <p className="flex items-start gap-1.5 text-sm font-semibold">
            <CircleCheck className="mt-0.5 size-4 shrink-0 text-[#1f7a47] dark:text-[#5fcf8e]" aria-hidden /> {textoDoFeito(feito)}
          </p>
        )}
      </div>
    </article>
  );
}
