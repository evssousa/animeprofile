// Lista de quizzes (/quiz): um já em jogo no alto e os dois tipos em seções. ?tipo= mostra um tipo só; o canonical é sempre /quiz.
import { AdSlot } from "~/components/ads/AdSlot";
import { Link } from "react-router";
import type { Route } from "./+types/quiz-list";
import { Abas } from "~/components/base";
import { FaixaFim } from "~/components/news/FaixaFim";
import { PageHeader } from "~/components/PageHeader";
import { Leque, corDoPalco } from "~/components/quiz/Arte";
import { QuizCard } from "~/components/quiz/Cartao";
import { textoDoFeito, useFeitos } from "~/components/quiz/feitos";
import { QUIZ_KIND_INFO, quizPath, type PublicQuiz, type QuizCardData, type QuizKind } from "~/lib/quiz";
import { seo } from "~/lib/seo";
import { absoluteUrl } from "~/lib/site";
import { getPublicQuiz, listQuizzes } from "~/server/quiz/quiz.server";
import { portaoSistema } from "~/server/sistemas/sistemas.server";
import { PAGINA_SEM_TOPO } from "~/lib/layout";

export async function loader({ request }: Route.LoaderArgs) {
  await portaoSistema(request, "quiz");
  const url = new URL(request.url);
  const t = url.searchParams.get("tipo");
  const kind: QuizKind | undefined = t === "personalidade" || t === "conhecimento" ? t : undefined;
  const quizzes = await listQuizzes({ order: "jogados" });
  // O quiz do alto troca todo dia, entre os de personalidade (neles a primeira resposta não precisa ser conferida).
  const deHoje = quizzes.filter((q) => q.kind === "personalidade");
  const escolhido = kind === "conhecimento" || !deHoje.length ? null : deHoje[Math.floor((Date.now() - 3 * 3600e3) / 86400e3) % deHoje.length];
  const destaque = escolhido ? await getPublicQuiz(escolhido.slug) : null;
  return { quizzes, kind: kind ?? null, destaque };
}

export function meta({ loaderData: d }: Route.MetaArgs) {
  return seo({
    title: "Quiz de anime: descubra qual personagem você seria",
    description: "Quizzes de anime: descubra qual personagem você seria e teste o seu conhecimento. Compartilhe o resultado com os amigos.",
    path: "/quiz",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: "Quiz de anime",
      url: absoluteUrl("/quiz"),
      mainEntity: {
        "@type": "ItemList",
        itemListElement: (d?.quizzes ?? []).slice(0, 30).map((q, i) => ({ "@type": "ListItem", position: i + 1, url: absoluteUrl(quizPath(q.slug)), name: q.title })),
      },
    },
  });
}

const SECOES: { kind: QuizKind; texto: string }[] = [
  { kind: "personalidade", texto: "Não tem resposta certa: cada escolha aproxima você de um personagem." },
  { kind: "conhecimento", texto: "Uma resposta certa por pergunta, com a explicação logo depois." },
];

const ABAS = [
  { to: "/quiz", rotulo: "Todos" },
  { to: "/quiz?tipo=personalidade", rotulo: QUIZ_KIND_INFO.personalidade.label },
  { to: "/quiz?tipo=conhecimento", rotulo: QUIZ_KIND_INFO.conhecimento.label },
];

/** O quiz do dia com a primeira pergunta à mostra: responder aqui já leva à segunda. */
function EmJogo({ quiz }: { quiz: PublicQuiz }) {
  const [primeira] = quiz.questions;
  const feito = useFeitos()[quiz.slug];
  return (
    <section aria-labelledby="em-jogo" style={corDoPalco(quiz.arte)} className="quiz-palco group grid grid-cols-1 items-center gap-7 overflow-hidden rounded-3xl px-5 py-7 sm:px-10 sm:py-10 lg:grid-cols-[minmax(0,0.72fr)_minmax(0,1fr)] lg:gap-12 lg:px-14">
      <div className="flex items-center gap-5 sm:gap-10 lg:flex-col lg:gap-8">
        <div className="shrink-0 px-9 py-2 sm:px-16">
          <Leque rostos={quiz.arte.rostos} prioridade className="h-24 sm:h-48 lg:h-44 xl:h-60" />
        </div>
        <h2 id="em-jogo" className="font-display text-lg leading-snug font-bold text-balance sm:text-2xl lg:text-center">
          <Link to={quizPath(quiz.slug)} className="hover:underline">
            {quiz.title}
          </Link>
        </h2>
      </div>
      <div>
        <p className="text-sm font-semibold text-white/85">{feito ? `${textoDoFeito(feito)}. Quer tentar de novo?` : `Pergunta 1 de ${quiz.questions.length}`}</p>
        <p className="mt-1.5 font-display text-[1.4rem] leading-snug font-bold text-balance sm:text-3xl">{primeira.text}</p>
        <ul className="mt-5 grid grid-cols-1 gap-3">
          {primeira.options.map((o, i) => (
            <li key={o.id}>
              <Link to={quizPath(quiz.slug)} state={{ primeira: o.id }} className="flex min-h-14 items-center gap-3 rounded-2xl bg-white/14 p-3 text-base leading-snug font-semibold transition-colors hover:bg-white/24">
                <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-lg bg-white/16 font-display text-sm font-bold">
                  {"ABCDEFGHIJKL"[i]}
                </span>
                <span className="min-w-0 flex-1">{o.text}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Secao({ kind, texto, quizzes, fora }: { kind: QuizKind; texto: string; quizzes: QuizCardData[]; fora?: string }) {
  const feitos = useFeitos();
  if (!quizzes.length) return null;
  const n = quizzes.filter((q) => feitos[q.slug]).length;
  return (
    <section aria-labelledby={kind}>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
        <div>
          <h2 id={kind} className="font-display text-[1.6rem] leading-tight font-bold sm:text-3xl">
            {QUIZ_KIND_INFO[kind].label}
          </h2>
          <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-pretty text-ink-soft sm:text-lg">{texto}</p>
        </div>
        {n > 0 && (
          <p className="font-semibold">
            Você fez {n} de {quizzes.length}
          </p>
        )}
      </div>
      <div className="mt-5 grid grid-cols-1 gap-5 sm:mt-6 sm:grid-cols-2 lg:grid-cols-3">
        {quizzes.filter((q) => q.id !== fora).map((q) => (
          <QuizCard key={q.id} quiz={q} tipo={false} />
        ))}
      </div>
    </section>
  );
}

export default function QuizList({ loaderData }: Route.ComponentProps) {
  const { quizzes, kind, destaque } = loaderData;
  return (
    <>
      <PageHeader label="Quiz" title="Qual personagem" destaque="você seria?" intro="Descubra com quem você se parece ou teste o quanto sabe de anime. São poucas perguntas, sem precisar de conta, e o resultado dá para mandar aos amigos." />
      <div className={`${PAGINA_SEM_TOPO} flex flex-col gap-10 sm:gap-14`}>
        {quizzes.length === 0 ? (
          <p className="rounded-3xl border border-line bg-surface p-8 text-center text-ink-soft">Os primeiros quizzes estão chegando. Volte em breve!</p>
        ) : (
          <>
            {destaque && destaque.questions.length > 0 && <EmJogo quiz={destaque} />}
            <div className="-mb-4 max-w-full self-start sm:-mb-6">
              <Abas rotulo="Tipo de quiz" itens={ABAS} ativo={kind ? `/quiz?tipo=${kind}` : "/quiz"} />
            </div>
            {SECOES.filter((s) => !kind || s.kind === kind).map((s) => (
              <Secao key={s.kind} {...s} quizzes={quizzes.filter((q) => q.kind === s.kind)} fora={destaque?.id} />
            ))}
            <AdSlot slot="list" />
            <FaixaFim />
          </>
        )}
      </div>
    </>
  );
}
