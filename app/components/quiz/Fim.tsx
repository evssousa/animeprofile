// O resultado: o personagem revelado (com quem mais dava para tirar) ou os acertos, com o que faltou e a revisão das respostas.
import { useEffect, useState, type RefObject } from "react";
import { Link } from "react-router";
import { Check, ChevronDown, Link2, RotateCcw, Share2, X } from "lucide-react";
import { BOTAO_BRANCO } from "~/components/home/SeuDia";
import { Retrato } from "~/components/quiz/Arte";
import type { Desafio } from "~/components/quiz/Jogo";
import { nomeResultado, quizPath, quizShareText, type PublicQuiz, type QuizCardData, type QuizFinish } from "~/lib/quiz";
import { SITE, absoluteUrl } from "~/lib/site";

const BOTAO_VIDRO = "inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-white/14 px-5 text-[15px] font-semibold transition-colors hover:bg-white/24";

export function Fim({ quiz, finish, challenge, next, refazer, foco }: { quiz: PublicQuiz; finish: QuizFinish; challenge: Desafio | null; next: QuizCardData | null; refazer: () => void; foco: RefObject<HTMLHeadingElement | null> }) {
  const { result, score, total } = finish;
  const saber = quiz.kind === "conhecimento" && score != null;
  const outros = (finish.todos ?? []).filter((r) => r.id !== result.id);
  return (
    <div className="px-5 py-8 sm:px-10 sm:py-12 lg:px-14">
      <div className="grid grid-cols-1 items-center gap-7 md:grid-cols-[auto_minmax(0,1fr)] md:gap-12">
        {saber ? (
          <Placar score={score} total={total} />
        ) : (
          <Retrato src={result.image ?? quiz.arte.rostos[0]} nome={nomeResultado(result.title)} largura={640} prioridade className="quiz-revela mx-auto aspect-[2/3] w-44 rounded-2xl shadow-[0_24px_50px_rgb(0_0_0/.5)] ring-3 ring-white sm:w-56 lg:w-64" />
        )}
        <div className="quiz-entra">
          <h2 ref={foco} tabIndex={-1} className="font-display text-[2rem] leading-[1.08] font-bold text-balance outline-none sm:text-5xl">
            {result.title}
          </h2>
          {finish.sharePct != null && <p className="mt-2 font-semibold text-white/85">{finish.sharePct}% das pessoas tiveram esse resultado.</p>}
          {result.description && <p className="mt-4 max-w-[60ch] text-base leading-relaxed text-pretty text-white/90 sm:text-lg">{result.description}</p>}
          {finish.proxima && (
            <p className="mt-3 font-semibold">
              {finish.proxima.faltam === 1 ? "Faltou 1 acerto" : `Faltaram ${finish.proxima.faltam} acertos`} para “{finish.proxima.title.replace(/[!.]+$/, "")}”.
            </p>
          )}
          {challenge && saber && (
            <p className="mt-4 rounded-2xl bg-white/14 px-4 py-3 font-semibold">
              {score > challenge.score ? `Você passou ${challenge.from}: ${score} contra ${challenge.score}.` : score === challenge.score ? `Empate com ${challenge.from}: ${score} acertos.` : `${challenge.from} fez ${challenge.score}, você fez ${score}.`}
            </p>
          )}
          <Compartilhar quiz={quiz} finish={finish} />
          <div className="mt-3 flex flex-wrap gap-3">
            <button type="button" onClick={refazer} className={BOTAO_VIDRO}>
              <RotateCcw className="size-4" aria-hidden /> Refazer
            </button>
            {next && (
              <Link to={quizPath(next.slug)} className={BOTAO_VIDRO}>
                Próximo quiz
              </Link>
            )}
          </div>
        </div>
      </div>

      {outros.length > 0 && (
        <section aria-labelledby="outros" className="mt-10">
          <h3 id="outros" className="font-display text-xl font-bold">
            Você também podia tirar
          </h3>
          <ul className="mt-4 grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 lg:grid-cols-7">
            {outros.map((r) => (
              <li key={r.id}>
                <Retrato src={r.image} nome={nomeResultado(r.title)} className="aspect-[4/5] w-full rounded-xl" />
                <p className="mt-2 text-sm leading-snug font-semibold">{nomeResultado(r.title)}</p>
                {r.pct != null && <p className="text-sm text-white/80">{r.pct}% das pessoas</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {saber && finish.review && <Revisao quiz={quiz} review={finish.review} />}
    </div>
  );
}

/** Acertos em número grande, com um risco por pergunta em volta. */
function Placar({ score, total }: { score: number; total: number }) {
  const R = 88;
  const volta = 2 * Math.PI * R;
  const fatia = volta / total;
  return (
    <div className="quiz-revela relative mx-auto size-52 sm:size-60" role="img" aria-label={`Você acertou ${score} de ${total}`}>
      <svg viewBox="0 0 200 200" className="size-full -rotate-90" aria-hidden>
        {Array.from({ length: total }, (_, i) => (
          <circle key={i} cx="100" cy="100" r={R} fill="none" strokeWidth="13" stroke={i < score ? "#5fcf8e" : "rgb(255 255 255 / 0.22)"} strokeDasharray={`${fatia - 6} ${volta - fatia + 6}`} strokeDashoffset={-i * fatia} />
        ))}
      </svg>
      <div aria-hidden className="absolute inset-0 grid place-content-center text-center">
        <p className="font-display text-7xl leading-none font-bold tabular-nums">{score}</p>
        <p className="mt-1 text-base font-semibold text-white/85">de {total}</p>
      </div>
    </div>
  );
}

function Compartilhar({ quiz, finish }: { quiz: PublicQuiz; finish: QuizFinish }) {
  const [copiado, setCopiado] = useState(false);
  const [nativo, setNativo] = useState(false);
  useEffect(() => setNativo("share" in navigator), []);
  const saber = quiz.kind === "conhecimento" && finish.score != null;
  const base = absoluteUrl(quizPath(quiz.slug));
  const url = saber ? `${base}?desafio=${finish.score}-${finish.total}` : `${base}?r=${encodeURIComponent(finish.result.id)}`;
  const texto = quizShareText(quiz, finish.result, finish.score, finish.total);
  const copiar = () =>
    navigator.clipboard?.writeText(url).then(() => {
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    });
  return (
    <div className="mt-6 flex flex-wrap gap-3">
      <a href={`https://wa.me/?text=${encodeURIComponent(`${texto} ${url}`)}`} target="_blank" rel="noreferrer" className={`${BOTAO_BRANCO} w-full sm:w-auto`}>
        {saber ? "Desafiar no WhatsApp" : "Mandar no WhatsApp"}
      </a>
      <button type="button" onClick={copiar} className={BOTAO_VIDRO}>
        {copiado ? <Check className="size-4" aria-hidden /> : <Link2 className="size-4" aria-hidden />} {copiado ? "Copiado" : "Copiar link"}
      </button>
      {nativo && (
        <button type="button" onClick={() => navigator.share({ title: `${quiz.title} | ${SITE.name}`, text: texto, url }).catch(() => {})} className={BOTAO_VIDRO}>
          <Share2 className="size-4" aria-hidden /> Compartilhar
        </button>
      )}
    </div>
  );
}

function Revisao({ quiz, review }: { quiz: PublicQuiz; review: NonNullable<QuizFinish["review"]> }) {
  const erros = review.filter((r) => r.escolhida !== r.correta).length;
  return (
    <details className="group mt-10 rounded-2xl bg-black/25" open={erros > 0 && erros <= 3}>
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 font-display text-lg font-bold sm:px-6 [&::-webkit-details-marker]:hidden">
        {erros === 0 ? "Ver suas respostas" : erros === 1 ? "Ver a que você errou" : `Ver as ${erros} que você errou`}
        <ChevronDown className="size-5 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
      </summary>
      <ol className="grid grid-cols-1 gap-x-10 gap-y-6 px-4 pt-1 pb-6 sm:px-6 md:grid-cols-2">
        {review.map((r, i) => {
          const q = quiz.questions[i];
          const certa = r.escolhida === r.correta;
          if (!q || (certa && erros > 0)) return null;
          const texto = (id: string | null) => q.options.find((o) => o.id === id)?.text ?? "Sem resposta";
          return (
            <li key={r.questionId}>
              <p className="font-bold text-pretty">{q.text}</p>
              {!certa && (
                <p className="mt-1.5 flex items-start gap-1.5 text-[15px] text-[#ffb3a5]">
                  <X className="mt-1 size-4 shrink-0" aria-label="Você marcou" /> {texto(r.escolhida)}
                </p>
              )}
              <p className="mt-1 flex items-start gap-1.5 text-[15px] font-semibold text-[#8fe3b2]">
                <Check className="mt-1 size-4 shrink-0" aria-label="Certa" /> {texto(r.correta)}
              </p>
              {r.explicacao && <p className="mt-1.5 text-[15px] leading-relaxed text-white/85">{r.explicacao}</p>}
            </li>
          );
        })}
      </ol>
    </details>
  );
}
