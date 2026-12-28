// Um quiz (/quiz/:slug). O gabarito nunca vai à página: a action confere cada resposta e calcula o resultado.
import { AdSlot } from "~/components/ads/AdSlot";
import { Link, data } from "react-router";
import { ArrowLeft } from "lucide-react";
import { isbot } from "isbot";
import type { Route } from "./+types/quiz";
import { QuizCard } from "~/components/quiz/Cartao";
import { QuizPlayer } from "~/components/quiz/Jogo";
import { QUIZ_KIND_INFO, nomeResultado, parseChallenge, quizPath } from "~/lib/quiz";
import { seo } from "~/lib/seo";
import { absoluteUrl } from "~/lib/site";
import { clientIp, ipHash, sameOrigin } from "~/server/http.server";
import { QuizError, checkAnswer, finishQuiz, getPublicQuiz, moreQuizzes, sharedResult } from "~/server/quiz/quiz.server";
import { portaoSistema } from "~/server/sistemas/sistemas.server";
import { PAGINA } from "~/lib/layout";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";
import { registrarEvento } from "~/server/missoes/progresso.server";

export async function loader({ params, request }: Route.LoaderArgs) {
  await portaoSistema(request, "quiz");
  const quiz = await getPublicQuiz(params.slug);
  if (!quiz) throw data(null, { status: 404 });
  const url = new URL(request.url);
  const r = url.searchParams.get("r");
  const [more, shared] = await Promise.all([moreQuizzes(quiz, 12), r ? sharedResult(quiz.slug, r) : null]);
  return { quiz, more, shared, challenge: parseChallenge(url.searchParams.get("desafio"), url.searchParams.get("de")) };
}

export async function action({ params, request }: Route.ActionArgs) {
  await portaoSistema(request, "quiz");
  if (!sameOrigin(request)) throw data({ erro: "Pedido não permitido." }, { status: 403 });
  const form = await request.formData();
  const intent = String(form.get("intent") ?? "");
  try {
    if (intent === "responder") {
      const q = Number(form.get("q"));
      if (!Number.isInteger(q) || q < 0) return data({ erro: "Pergunta inválida." }, { status: 400 });
      return await checkAnswer(params.slug, q, String(form.get("o") ?? ""));
    }
    if (intent === "finalizar") {
      let answers: unknown;
      try {
        answers = JSON.parse(String(form.get("answers") ?? ""));
      } catch {
        return data({ erro: "Respostas inválidas." }, { status: 400 });
      }
      const bot = isbot(request.headers.get("user-agent") ?? "");
      const finish = await finishQuiz(params.slug, answers, { ipHash: ipHash(clientIp(request)), bot });
      // Missões: só para quem está logado e não é robô. Nunca lança.
      const usuario = bot ? null : await obterUsuarioLogado(request);
      const missao = usuario ? await registrarEvento(usuario.userId, "fazer_quiz", { ref: params.slug }) : { completas: [] as string[] };
      return { finish, missao };
    }
  } catch (e) {
    if (e instanceof QuizError) return data({ erro: e.message }, { status: 400 });
    throw e;
  }
  return data({ erro: "Ação desconhecida." }, { status: 400 });
}

export function meta({ loaderData: d }: Route.MetaArgs) {
  if (!d) return [{ title: "Quiz não encontrado" }];
  const { quiz, shared } = d;
  const title = shared ? `Meu resultado: ${shared.title} (${quiz.title})` : quiz.title;
  return seo({
    title,
    description: quiz.description || QUIZ_KIND_INFO[quiz.kind].hint,
    path: quizPath(quiz.slug),
    image: shared?.image ?? quiz.coverUrl,
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Quiz",
          name: quiz.title,
          description: quiz.description,
          url: absoluteUrl(quizPath(quiz.slug)),
          ...(quiz.coverUrl ? { image: quiz.coverUrl } : {}),
          ...(quiz.publishedAt ? { datePublished: quiz.publishedAt } : {}),
          inLanguage: "pt-BR",
        },
        {
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Quiz", item: absoluteUrl("/quiz") },
            { "@type": "ListItem", position: 2, name: quiz.title, item: absoluteUrl(quizPath(quiz.slug)) },
          ],
        },
      ],
    },
  });
}

export default function QuizPage({ loaderData }: Route.ComponentProps) {
  const { quiz, more, challenge, shared } = loaderData;
  return (
    <div className={`${PAGINA} flex flex-col gap-10 sm:gap-14`}>
      <div>
        <Link to="/quiz" className="mb-3 inline-flex min-h-11 items-center gap-1.5 font-semibold text-ink-soft hover:text-ink">
          <ArrowLeft className="size-4" aria-hidden /> Todos os quizzes
        </Link>
        {shared && <p className="mb-4 rounded-2xl bg-brand-soft px-4 py-3 font-semibold">Quem mandou este quiz tirou {nomeResultado(shared.title)}. E você?</p>}
        <QuizPlayer key={quiz.id} quiz={quiz} challenge={challenge} next={more[0] ?? null} />
      </div>
      {more.length > 0 && (
        <section aria-labelledby="mais">
          <h2 id="mais" className="font-display text-[1.6rem] leading-tight font-bold sm:text-3xl">
            Continue jogando
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {more.slice(0, 3).map((q) => (
              <QuizCard key={q.id} quiz={q} />
            ))}
          </div>
        </section>
      )}
      <AdSlot slot="list" />
    </div>
  );
}
