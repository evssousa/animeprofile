// O jogo: capa, uma pergunta por vez e o resultado, tudo no mesmo palco. O navegador nunca tem o gabarito: cada resposta do quiz de
// conhecimento é conferida no servidor (intent "responder") e o resultado também (intent "finalizar").
import { useCallback, useEffect, useRef, useState } from "react";
import { useFetcher, useLocation } from "react-router";
import { ArrowLeft, Check, X } from "lucide-react";
import { medir } from "~/analytics/gtag";
import { BOTAO_BRANCO } from "~/components/home/SeuDia";
import { Leque, Retrato, corDoPalco } from "~/components/quiz/Arte";
import { quantasPessoas } from "~/components/quiz/Cartao";
import { Fim } from "~/components/quiz/Fim";
import { guardarFeito } from "~/components/quiz/feitos";
import { avisarMissao } from "~/lib/missoes/aviso";
import { QUIZ_KIND_INFO, nomeResultado, type PublicQuiz, type QuizCardData, type QuizFinish } from "~/lib/quiz";

type Conferida = { correta?: string; explicacao?: string; erro?: string };
type Final = { finish?: QuizFinish; erro?: string; missao?: { completas: string[] } };
export type Desafio = { score: number; total: number; from: string };
type Passo = "capa" | "fim" | number;

const LETRAS = "ABCDEFGHIJKL";
const LINK_CLARO = "font-bold underline underline-offset-3";

export function QuizPlayer({ quiz, challenge, next, titulo = "h1", guardar = true }: { quiz: PublicQuiz; challenge: Desafio | null; next: QuizCardData | null; titulo?: "h1" | "h2"; guardar?: boolean }) {
  const check = useFetcher<Conferida>();
  const done = useFetcher<Final>();
  const { state } = useLocation();
  const [passo, setPasso] = useState<Passo>("capa");
  const [respostas, setRespostas] = useState<string[]>([]);
  const [acertos, setAcertos] = useState<boolean[]>([]);
  const [marcada, setMarcada] = useState<string | null>(null);
  const [retorno, setRetorno] = useState<{ correta: string; explicacao?: string } | null>(null);
  const [falhou, setFalhou] = useState(false);
  const palco = useRef<HTMLDivElement>(null);
  const foco = useRef<HTMLHeadingElement>(null);
  const total = quiz.questions.length;
  const saber = quiz.kind === "conhecimento";
  const finish = passo === "fim" ? (done.data?.finish ?? null) : null;
  const medido = useRef<QuizFinish | null>(null);

  // A primeira pergunta pode ter sido respondida na lista (/quiz): começa na segunda.
  useEffect(() => {
    const o = (state as { primeira?: unknown } | null)?.primeira;
    if (saber || typeof o !== "string" || !quiz.questions[0]?.options.some((x) => x.id === o)) return;
    setRespostas([o]);
    setPasso(1);
    history.replaceState({ ...history.state, usr: null }, "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!finish || medido.current === finish) return;
    medido.current = finish;
    avisarMissao(done.data?.missao?.completas);
    if (guardar) guardarFeito(quiz.slug, finish.score != null ? { r: finish.result.title, n: finish.score, t: finish.total } : { r: nomeResultado(finish.result.title) });
    medir("quiz_complete", { quiz_slug: quiz.slug, quiz_tipo: quiz.kind, ...(finish.score != null ? { acertos: finish.score, total: finish.total } : {}) });
  }, [finish, quiz.slug, quiz.kind, done.data, guardar]);

  // A cada passo: o topo do palco volta à tela e o leitor de tela vai para a pergunta (ou para o resultado).
  const mudou = useRef(false);
  useEffect(() => {
    if (!mudou.current) return void (mudou.current = true);
    const y = palco.current?.getBoundingClientRect().top ?? 0;
    if (y < 0 || y > innerHeight * 0.5) palco.current?.scrollIntoView({ block: "start" });
    foco.current?.focus({ preventScroll: true });
  }, [passo, finish]);

  const avancar = useCallback(
    (resposta: string, ate: string[]) => {
      const todas = [...ate, resposta];
      setRespostas(todas);
      setMarcada(null);
      setRetorno(null);
      setFalhou(false);
      if (todas.length < total) return setPasso(todas.length);
      setPasso("fim");
      done.submit({ intent: "finalizar", answers: JSON.stringify(todas) }, { method: "post" });
    },
    [done, total],
  );

  // A resposta do servidor ao "responder" chega aqui.
  useEffect(() => {
    if (marcada == null || retorno || check.state !== "idle" || !check.data) return;
    if (!check.data.correta) return setFalhou(true);
    setFalhou(false);
    setRetorno({ correta: check.data.correta, explicacao: check.data.explicacao });
    setAcertos((a) => [...a, check.data!.correta === marcada]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [check.data, check.state]);

  // No celular a explicação e o botão nascem abaixo da dobra: a página desce só o necessário.
  const caixa = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (retorno) caixa.current?.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [retorno]);

  const conferir = (o: string) => check.submit({ intent: "responder", q: String(passo), o }, { method: "post" });
  const escolher = (o: string) => {
    if (marcada) return;
    setMarcada(o);
    if (saber) conferir(o);
    else setTimeout(() => avancar(o, respostas), 320);
  };
  const voltar = () => {
    if (typeof passo !== "number" || marcada) return;
    setRespostas((r) => r.slice(0, -1));
    setPasso(passo === 0 ? "capa" : passo - 1);
  };
  const refazer = () => {
    setPasso(0);
    setRespostas([]);
    setAcertos([]);
    setMarcada(null);
    setRetorno(null);
    setFalhou(false);
  };

  // No teclado: A a D (ou 1 a 4) responde.
  useEffect(() => {
    if (typeof passo !== "number") return;
    const tecla = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest?.("input,textarea,select")) return;
      const i = /^[1-9]$/.test(e.key) ? Number(e.key) - 1 : e.key.length === 1 ? LETRAS.indexOf(e.key.toUpperCase()) : -1;
      const o = quiz.questions[passo].options[i];
      if (o) escolher(o.id);
    };
    addEventListener("keydown", tecla);
    return () => removeEventListener("keydown", tecla);
  });

  const Titulo = titulo;
  const pergunta = typeof passo === "number" ? quiz.questions[passo] : null;
  const comFotos = pergunta?.options.some((o) => o.image);

  return (
    <div ref={palco} style={corDoPalco(quiz.arte)} className="quiz-palco scroll-mt-20 overflow-hidden rounded-3xl text-white">
      {passo === "capa" && (
        <div className="group grid grid-cols-1 items-center gap-6 px-5 pt-8 pb-7 sm:px-10 sm:py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-8 lg:px-14 lg:py-16">
          <div className="order-2 lg:order-none">
            <p className="text-sm font-bold text-white/85">{QUIZ_KIND_INFO[quiz.kind].label}</p>
            <Titulo className="mt-2 font-display text-[1.9rem] leading-[1.1] font-bold text-balance sm:text-4xl lg:text-5xl">{quiz.title}</Titulo>
            <p className="mt-4 max-w-[54ch] text-base leading-relaxed text-pretty text-white/85 sm:text-lg">{quiz.description || QUIZ_KIND_INFO[quiz.kind].hint}</p>
            {challenge && (
              <p className="mt-5 rounded-2xl bg-white/14 px-4 py-3 font-semibold">
                {challenge.from} acertou {challenge.score} de {challenge.total}. Consegue passar?
              </p>
            )}
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
              <button type="button" onClick={() => setPasso(0)} className={`${BOTAO_BRANCO} w-full sm:w-auto sm:px-8`}>
                Começar
              </button>
              <p className="text-sm text-white/85">
                {total} perguntas{quiz.plays > 0 && `, ${quantasPessoas(quiz.plays)}`}
              </p>
            </div>
          </div>
          <div className="grid place-items-center py-2">
            <Leque rostos={quiz.arte.rostos} largura={640} prioridade className="h-52 sm:h-72 lg:h-64 min-[90rem]:h-84" />
          </div>
        </div>
      )}

      {pergunta && typeof passo === "number" && (
        <div className="mx-auto max-w-4xl px-5 pt-5 pb-7 sm:px-10 sm:pt-8 sm:pb-12">
          <div className="flex items-center gap-3">
            {!saber && (
              <button type="button" onClick={voltar} disabled={Boolean(marcada)} className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-sm font-semibold hover:bg-white/12">
                <ArrowLeft className="size-4" aria-hidden /> Voltar
              </button>
            )}
            <div className="flex flex-1 gap-1" role="progressbar" aria-label="Perguntas" aria-valuemin={1} aria-valuemax={total} aria-valuenow={passo + 1}>
              {quiz.questions.map((q, i) => (
                <span key={q.id} className={`h-1.5 flex-1 rounded-full transition-colors ${saber && i < acertos.length ? (acertos[i] ? "bg-[#5fcf8e]" : "bg-[#ff8a75]") : i <= passo ? "bg-white" : "bg-white/25"}`} />
              ))}
            </div>
            <span className="min-h-11 content-center text-sm font-semibold tabular-nums">
              {passo + 1} de {total}
            </span>
          </div>

          <div key={pergunta.id} className={`quiz-entra mt-5 sm:mt-8 ${pergunta.image && !comFotos ? "grid grid-cols-1 items-start gap-6 sm:grid-cols-[200px_minmax(0,1fr)] sm:gap-9" : ""}`}>
            {pergunta.image && <Retrato src={pergunta.image} largura={640} prioridade className={`mx-auto rounded-2xl ring-2 ring-white/85 ${comFotos ? "mb-6 aspect-video w-full max-w-lg" : "aspect-[2/3] w-28 sm:w-full"}`} />}
            <div>
              <h2 ref={foco} tabIndex={-1} className="font-display text-[1.4rem] leading-snug font-bold text-balance outline-none sm:text-3xl">
                {pergunta.text}
              </h2>
              <ul className={`mt-5 grid gap-3 sm:mt-7 ${comFotos ? "grid-cols-2 sm:grid-cols-4" : pergunta.image ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2"}`}>
                {pergunta.options.map((o, i) => {
                  const estado = retorno ? (o.id === retorno.correta ? "certa" : o.id === marcada ? "errada" : "fora") : o.id === marcada ? "marcada" : "livre";
                  return (
                    <li key={o.id}>
                      <button
                        type="button"
                        aria-disabled={Boolean(marcada) || undefined}
                        aria-pressed={o.id === marcada}
                        onClick={() => escolher(o.id)}
                        className={`flex h-full min-h-14 w-full items-center gap-3 rounded-2xl p-3 text-left text-base leading-snug font-semibold transition-colors sm:p-3.5 ${o.image ? "flex-col text-center" : ""} ${
                          { certa: "bg-[#1f7a47]", errada: "bg-[#a32a22]", fora: "bg-white/8 text-white/75", marcada: "bg-white text-[#2a0d14]", livre: "cursor-pointer bg-white/14 hover:bg-white/24" }[estado]
                        }`}
                      >
                        {o.image && <Retrato src={o.image} nome={o.text} className="aspect-square w-full rounded-xl" />}
                        <span aria-hidden className={`grid size-8 shrink-0 place-items-center rounded-lg font-display text-sm font-bold ${estado === "marcada" ? "bg-[#2a0d14]/12" : "bg-white/16"}`}>
                          {estado === "certa" ? <Check className="size-5" /> : estado === "errada" ? <X className="size-5" /> : LETRAS[i]}
                        </span>
                        <span className="min-w-0 flex-1">
                          {o.text}
                          {estado === "certa" && <span className="sr-only"> (resposta certa)</span>}
                          {estado === "errada" && <span className="sr-only"> (sua resposta, errada)</span>}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              {falhou && marcada && (
                <p role="alert" className="mt-5 rounded-2xl bg-white/14 px-4 py-3">
                  Não deu para conferir agora.{" "}
                  <button type="button" className={LINK_CLARO} onClick={() => conferir(marcada)}>
                    Tentar de novo
                  </button>
                </p>
              )}
              {retorno && marcada && (
                <div ref={caixa} aria-live="polite" className="quiz-entra mt-5 scroll-mb-28 flex flex-col gap-4 rounded-2xl bg-black/30 p-4 sm:flex-row sm:items-center sm:p-5">
                  <div className="flex-1">
                    <p className="font-display text-lg font-bold">{retorno.correta === marcada ? "Certa resposta" : "Não foi dessa vez"}</p>
                    {retorno.explicacao && <p className="mt-0.5 text-[15px] leading-relaxed text-white/90">{retorno.explicacao}</p>}
                  </div>
                  <button type="button" onClick={() => avancar(marcada, respostas)} className={BOTAO_BRANCO}>
                    {passo + 1 < total ? "Próxima" : "Ver resultado"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {passo === "fim" &&
        (finish ? (
          <Fim quiz={quiz} finish={finish} challenge={challenge} next={next} refazer={refazer} foco={foco} />
        ) : (
          <div className="grid min-h-72 place-items-center px-5 py-12 text-center">
            {done.state === "idle" ? (
              <p role="alert" className="max-w-md">
                Não deu para calcular agora. Suas respostas estão guardadas.{" "}
                <button type="button" className={LINK_CLARO} onClick={() => done.submit({ intent: "finalizar", answers: JSON.stringify(respostas) }, { method: "post" })}>
                  Tentar de novo
                </button>
              </p>
            ) : (
              <p role="status" className="font-display text-2xl font-bold">
                {saber ? "Somando seus acertos" : "Juntando suas respostas"}
              </p>
            )}
          </div>
        ))}
    </div>
  );
}
