// Testar um quiz (/admin/quizzes/:id/testar): o mesmo jogador da página pública, com a versão salva (publicada ou não).
// A pontuação roda aqui, sem gravar partida nem mexer nas contagens. Docs: docs/plano-telas-painel.md, tela 6.
import { data as resposta, Link } from "react-router";
import { ArrowLeft, FlaskConical } from "lucide-react";
import type { Route } from "./+types/quizzes-testar";
import { QuizPlayer } from "~/components/quiz/Jogo";
import { adminMeta } from "~/lib/admin-meta";
import { finalizarTeste, quizParaTestar, responderTeste } from "~/server/admin/quizzes.server";
import { requireAdmin } from "~/server/auth/viewer.server";

export const meta = () => adminMeta("Testar quiz");

export async function loader({ request, params }: Route.LoaderArgs) {
  await requireAdmin(request);
  const quiz = await quizParaTestar(params.id);
  if (!quiz) throw resposta(null, { status: 404 });
  return { quiz };
}

export async function action({ request, params }: Route.ActionArgs) {
  await requireAdmin(request);
  const f = await request.formData();
  const intent = String(f.get("intent") ?? "");
  if (intent === "responder") {
    const r = await responderTeste(params.id, Number(f.get("q")), String(f.get("o") ?? ""));
    return r ?? resposta({ erro: "Pergunta ou opção inválida." }, { status: 400 });
  }
  if (intent === "finalizar") {
    let respostas: unknown;
    try {
      respostas = JSON.parse(String(f.get("answers") ?? ""));
    } catch {
      return resposta({ erro: "Respostas inválidas." }, { status: 400 });
    }
    const finish = await finalizarTeste(params.id, respostas);
    return finish ? { finish } : resposta({ erro: "Este quiz ainda não tem resultados ou respostas válidas." }, { status: 400 });
  }
  return resposta({ erro: "Ação desconhecida." }, { status: 400 });
}

export default function TestarQuiz({ loaderData: { quiz } }: Route.ComponentProps) {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <Link to={`/admin/quizzes/${quiz.id}`} className="inline-flex min-h-8 items-center gap-1 text-[0.85rem] font-semibold text-ink-soft hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden /> Voltar ao editor
      </Link>
      <p role="status" className="flex items-center gap-2 rounded-xl border border-warn/40 bg-warn-soft px-4 py-3 text-[0.9rem] font-semibold text-warn">
        <FlaskConical className="size-4 shrink-0" aria-hidden /> Teste: as partidas não contam. Esta é a versão salva do quiz.
      </p>
      <h1 className="text-[1.9rem] leading-tight font-display font-bold tracking-[-0.03em]">{quiz.title}</h1>
      {quiz.questions.length === 0 ? <p className="text-ink-soft">Este quiz ainda não tem perguntas.</p> : <QuizPlayer key={quiz.id} quiz={quiz} challenge={null} next={null} titulo="h2" guardar={false} />}
    </div>
  );
}
