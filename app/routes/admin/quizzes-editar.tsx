// Editor de quiz (/admin/quizzes/novo e /admin/quizzes/:id): dados, resultados, perguntas e opções, com "Para publicar" ao vivo
// (as mesmas regras do servidor, app/lib/quiz-regras.ts). Ids estáveis: r1, q1, q1o1… nunca reaproveitados (as contagens de
// partidas são por id de resultado). Docs: docs/plano-telas-painel.md, tela 6.
import { useEffect, useMemo, useState } from "react";
import { data as resposta, Link, useFetcher, useNavigate } from "react-router";
import { AlertTriangle, ArrowDown, ArrowLeft, ArrowUp, Brain, Check, ExternalLink, Images, Loader2, Lock, Play, Plus, Save, Send, Sparkles, Trash2, Undo2, Upload, X } from "lucide-react";
import type { Route } from "./+types/quizzes-editar";
import { BibliotecaMidias } from "~/components/admin/BibliotecaMidias";
import { BuscaAnime } from "~/components/admin/BuscaAnime";
import { Aviso, Botao, Cartao, Selo } from "~/components/admin/ui";
import { adminMeta } from "~/lib/admin-meta";
import { slugify } from "~/lib/post-editor";
import { QUIZ_KIND_INFO, quizPath, type QuizKind } from "~/lib/quiz";
import { faltaParaPublicar, type QuizData, type QuizOption, type QuizQuestion, type QuizResult } from "~/lib/quiz-regras";
import { carregarQuiz, salvarQuiz, type AcaoQuiz, type ResultadoSalvarQuiz } from "~/server/admin/quizzes.server";
import { requireAdmin } from "~/server/auth/viewer.server";

export const meta = ({ params }: Route.MetaArgs) => adminMeta(params.id ? "Editar quiz" : "Novo quiz");

export async function loader({ request, params }: Route.LoaderArgs) {
  await requireAdmin(request);
  if (!params.id) return { quiz: null };
  const quiz = await carregarQuiz(params.id);
  if (!quiz) throw resposta(null, { status: 404 });
  return { quiz };
}

export async function action({ request }: Route.ActionArgs): Promise<ResultadoSalvarQuiz> {
  await requireAdmin(request);
  const f = await request.formData();
  const acao = String(f.get("acao") ?? "") as AcaoQuiz;
  if (!["draft", "publish", "keep", "unpublish"].includes(acao)) return { ok: false, erro: "Ação desconhecida." };
  let bruto: unknown;
  try {
    bruto = JSON.parse(String(f.get("quiz") ?? ""));
  } catch {
    return { ok: false, erro: "Dados inválidos. Recarregue a página." };
  }
  try {
    return await salvarQuiz(bruto, acao);
  } catch (e) {
    console.error(`[quizzes] salvar falhou: ${String((e as Error)?.message ?? e).slice(0, 120)}`);
    return { ok: false, erro: "Não deu para salvar agora. Tente de novo." };
  }
}

// ───────────── estado ─────────────

type Form = { titulo: string; slug: string; descricao: string; capa: string; tipo: QuizKind; animeId: number | null; animeTitulo: string | null; data: QuizData };

const proximo = (ids: string[], prefixo: string) => {
  const n = ids.map((i) => Number(i.replace(prefixo, ""))).filter((x) => Number.isInteger(x));
  return `${prefixo}${(n.length ? Math.max(...n) : 0) + 1}`;
};
const novaOpcao = (q: QuizQuestion): QuizOption => ({ id: proximo(q.options.map((o) => o.id.replace(`${q.id}o`, "o")), "o").replace("o", `${q.id}o`), text: "" });
const mover = <T,>(l: T[], i: number, d: -1 | 1) => {
  const j = i + d;
  if (j < 0 || j >= l.length) return l;
  const c = [...l];
  [c[i], c[j]] = [c[j], c[i]];
  return c;
};

const campo = "mt-1 w-full rounded-[10px] border border-line bg-surface px-3 text-[0.9rem] focus:outline-none";
const rot = "block text-[0.8rem] font-semibold";
const iconeBtn = "grid size-11 place-items-center rounded-full text-ink-soft hover:bg-sunken hover:text-ink disabled:opacity-30 sm:size-9";

async function enviarArquivo(arquivo: File): Promise<{ url?: string; erro?: string }> {
  const fd = new FormData();
  fd.set("arquivo", arquivo);
  try {
    const r = await fetch("/admin/posts/imagem", { method: "POST", body: fd, credentials: "same-origin" });
    const j = (await r.json()) as { url?: string; erro?: string };
    return r.ok && j.url ? { url: j.url } : { erro: j.erro ?? "Não deu para enviar a imagem." };
  } catch {
    return { erro: "Sem conexão. Tente de novo." };
  }
}

/** Imagem opcional (resultado, pergunta, opção): miniatura + Enviar + Biblioteca + Tirar. */
function CampoImagem({ valor, onMudar, rotulo, grande = false }: { valor?: string; onMudar: (url: string | undefined) => void; rotulo: string; grande?: boolean }) {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [biblioteca, setBiblioteca] = useState(false);
  return (
    <div className={grande ? "" : "flex items-center gap-2"}>
      {valor ? (
        <img src={valor} alt="" className={grande ? "aspect-video w-full rounded-lg object-cover" : "size-16 shrink-0 rounded-lg object-cover"} />
      ) : (
        <span className={`grid place-items-center rounded-lg border-2 border-dashed border-line text-[0.7rem] text-ink-soft ${grande ? "aspect-video w-full" : "size-16 shrink-0"}`}>{grande ? "Sem capa" : "sem img"}</span>
      )}
      <div className={`flex flex-wrap gap-1 ${grande ? "mt-2" : ""}`}>
        <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-line px-3 text-[0.8rem] font-semibold hover:bg-sunken" title={`Enviar ${rotulo}`}>
          {enviando ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : <Upload className="size-3.5" aria-hidden />} {grande ? (valor ? "Enviar outra" : "Enviar imagem") : "Enviar"}
          <input
            type="file"
            accept="image/*"
            hidden
            aria-label={`Enviar ${rotulo}`}
            onChange={async (e) => {
              const a = e.target.files?.[0];
              e.target.value = "";
              if (!a) return;
              setEnviando(true);
              setErro(null);
              const r = await enviarArquivo(a);
              setEnviando(false);
              if (r.url) onMudar(r.url);
              else setErro(r.erro ?? "Falhou.");
            }}
          />
        </label>
        <button type="button" onClick={() => setBiblioteca(true)} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line px-3 text-[0.8rem] font-semibold hover:bg-sunken" aria-label={`${rotulo}: escolher da biblioteca`}>
          <Images className="size-3.5" aria-hidden /> {grande ? "Da biblioteca" : "Biblioteca"}
        </button>
        {valor && (
          <button type="button" onClick={() => onMudar(undefined)} className="inline-flex h-9 items-center rounded-full px-2 text-[0.8rem] font-semibold text-ink-soft hover:bg-sunken" aria-label={`Tirar ${rotulo}`}>
            Tirar
          </button>
        )}
      </div>
      {erro && <p className="mt-1 text-[0.75rem] text-brand dark:text-glow">{erro}</p>}
      <BibliotecaMidias
        aberto={biblioteca}
        titulo={`Escolher ${rotulo} na biblioteca`}
        onFechar={() => setBiblioteca(false)}
        onEscolher={(m) => {
          onMudar(m.url);
          setBiblioteca(false);
        }}
      />
    </div>
  );
}

// ───────────── página ─────────────

export default function EditarQuiz({ loaderData: d }: Route.ComponentProps) {
  const q = d.quiz;
  const navigate = useNavigate();
  const salvar = useFetcher<ResultadoSalvarQuiz>();
  const inicial: Form = useMemo(
    () => ({
      titulo: q?.titulo ?? "",
      slug: q?.slug ?? "",
      descricao: q?.descricao ?? "",
      capa: q?.capa ?? "",
      tipo: q?.tipo ?? "personalidade",
      animeId: q?.animeId ?? null,
      animeTitulo: q?.animeTitulo ?? null,
      data: q?.data ?? { results: [], questions: [] },
    }),
    [q],
  );
  const [f, setF] = useState<Form>(inicial);
  const [base, setBase] = useState(JSON.stringify(inicial));
  const [atualizadoEm, setAtualizadoEm] = useState(q?.atualizadoEm ?? null);
  const [status, setStatus] = useState<"draft" | "published">(q?.status ?? "draft");
  const jaPublicado = !!q?.publicadoEm;
  const sujo = JSON.stringify(f) !== base;
  const slugEfetivo = jaPublicado ? (q?.slug ?? "") : slugify(f.slug || f.titulo).slice(0, 90);
  const falta = faltaParaPublicar({ titulo: f.titulo, slug: slugEfetivo, tipo: f.tipo, capa: f.capa, data: f.data });
  const r = salvar.data;

  // Depois de salvar: novo quiz vai para o endereço dele; o estado salvo vira a base.
  useEffect(() => {
    if (salvar.state !== "idle" || !r?.ok) return;
    setBase(JSON.stringify(f));
    setAtualizadoEm(r.atualizadoEm);
    setStatus(r.status);
    if (!q) navigate(`/admin/quizzes/${r.id}`, { replace: true });
  }, [salvar.state, r]); // eslint-disable-line react-hooks/exhaustive-deps

  // Aviso ao sair com mudanças não salvas.
  useEffect(() => {
    if (!sujo) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [sujo]);

  const enviar = (acao: AcaoQuiz) =>
    salvar.submit(
      { acao, quiz: JSON.stringify({ id: q?.id ?? null, titulo: f.titulo, slug: f.slug, descricao: f.descricao, capa: f.capa, tipo: f.tipo, animeId: f.animeId, data: f.data, atualizadoEm }) },
      { method: "post" },
    );

  const setData = (fn: (d: QuizData) => QuizData) => setF((x) => ({ ...x, data: fn(x.data) }));
  const setResultado = (i: number, patch: Partial<QuizResult>) => setData((d) => ({ ...d, results: d.results.map((r, k) => (k === i ? { ...r, ...patch } : r)) }));
  const setPergunta = (i: number, patch: Partial<QuizQuestion>) => setData((d) => ({ ...d, questions: d.questions.map((p, k) => (k === i ? { ...p, ...patch } : p)) }));
  const setOpcao = (qi: number, oi: number, patch: Partial<QuizOption>) =>
    setData((d) => ({ ...d, questions: d.questions.map((p, k) => (k === qi ? { ...p, options: p.options.map((o, j) => (j === oi ? { ...o, ...patch } : o)) } : p)) }));
  const conhecimento = f.tipo === "conhecimento";
  const ocupado = salvar.state !== "idle";

  return (
    <div className="flex flex-col gap-5 pb-24">
      <div className="flex flex-wrap items-center gap-3">
        <Link to="/admin/quizzes" className="inline-flex items-center gap-1 text-[0.85rem] font-semibold text-ink-soft hover:text-ink">
          <ArrowLeft className="size-4" aria-hidden /> Quizzes
        </Link>
        <h1 className="text-[1.5rem] font-extrabold">{q ? "Editar quiz" : "Novo quiz"}</h1>
        <Selo tom={status === "published" ? "ok" : "neutro"}>{status === "published" ? "Publicado" : "Rascunho"}</Selo>
        {sujo && <span className="text-[0.8rem] font-semibold text-warn">Alterações não salvas</span>}
        {status === "published" && q && (
          <a href={quizPath(q.slug)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[0.85rem] font-semibold text-link hover:underline">
            Ver no site <ExternalLink className="size-3.5" aria-hidden />
          </a>
        )}
      </div>

      {r && !r.ok && (
        <Aviso tom="erro">
          {r.erro}
          {r.faltando && (
            <ul className="mt-1 list-disc pl-5">
              {r.faltando.slice(0, 8).map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          )}
        </Aviso>
      )}
      {r?.ok && salvar.state === "idle" && !sujo && <Aviso tom="ok">{r.status === "published" ? "Salvo e no ar." : "Rascunho salvo."}</Aviso>}

      {/* No celular, "Para publicar" vira uma faixa recolhível logo abaixo do título. */}
      {falta.length > 0 && (
        <details className="rounded-xl border border-warn/40 bg-warn-soft p-3 text-[0.85rem] lg:hidden">
          <summary className="cursor-pointer font-semibold text-warn">
            {falta.length} {falta.length === 1 ? "coisa faltando" : "coisas faltando"} para publicar
          </summary>
          <ul className="mt-2 list-disc pl-5">
            {falta.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </details>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-5">
          {/* ───────── Dados ───────── */}
          <Cartao titulo="Dados">
            <div className="flex flex-col gap-4">
              <label className={rot}>
                Título
                <input value={f.titulo} onChange={(e) => setF((x) => ({ ...x, titulo: e.target.value }))} maxLength={140} placeholder="Ex.: Qual personagem de Frieren você seria?" className={`${campo} h-11 text-[1rem] font-semibold`} />
                <span className="text-[0.75rem] font-normal text-ink-soft tabular-nums">{f.titulo.length}/140</span>
              </label>
              <label className={rot}>
                Endereço {jaPublicado && <Lock className="inline size-3.5 text-ink-soft" aria-label="travado depois de publicado" />}
                <span className="mt-1 flex items-center rounded-[10px] border border-line bg-sunken/50 text-[0.9rem]">
                  <span className="pl-3 text-ink-soft">/quiz/</span>
                  <input value={jaPublicado ? (q?.slug ?? "") : f.slug} disabled={jaPublicado} onChange={(e) => setF((x) => ({ ...x, slug: e.target.value }))} placeholder={slugify(f.titulo) || "endereco-do-quiz"} maxLength={90} className="h-10 min-w-0 flex-1 bg-transparent px-1 focus:outline-none disabled:opacity-70" />
                </span>
                {jaPublicado && <span className="text-[0.75rem] font-normal text-ink-soft">Travado depois de publicado (o endereço já é conhecido).</span>}
              </label>
              <label className={rot}>
                Descrição
                <textarea value={f.descricao} onChange={(e) => setF((x) => ({ ...x, descricao: e.target.value }))} rows={2} maxLength={600} className={`${campo} py-2`} />
              </label>
              <fieldset>
                <legend className={rot}>Tipo {jaPublicado && <span className="font-normal text-ink-soft">(travado depois de publicado)</span>}</legend>
                <div className="mt-1 flex flex-wrap gap-2">
                  {(["personalidade", "conhecimento"] as const).map((k) => (
                    <button key={k} type="button" disabled={jaPublicado} aria-pressed={f.tipo === k} onClick={() => setF((x) => ({ ...x, tipo: k }))} className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-[0.85rem] font-semibold disabled:opacity-60 ${f.tipo === k ? "border-brand bg-brand-soft text-brand dark:text-glow" : "border-line hover:bg-sunken"}`}>
                      {k === "personalidade" ? <Sparkles className="size-3.5" aria-hidden /> : <Brain className="size-3.5" aria-hidden />} {k === "personalidade" ? "Personalidade" : "Conhecimento"}
                    </button>
                  ))}
                </div>
                <p className="mt-1 text-[0.78rem] text-ink-soft">{QUIZ_KIND_INFO[f.tipo].hint}</p>
              </fieldset>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <span className={rot}>Capa</span>
                  <div className="mt-1">
                    <CampoImagem grande valor={f.capa || undefined} rotulo="a capa" onMudar={(u) => setF((x) => ({ ...x, capa: u ?? "" }))} />
                  </div>
                </div>
                <div>
                  <span className={rot}>Anime <span className="font-normal text-ink-soft">(opcional)</span></span>
                  {f.animeId ? (
                    <div className="mt-1 flex items-center gap-2 rounded-[10px] border border-line bg-sunken px-3 py-2 text-[0.9rem]">
                      <span className="min-w-0 flex-1 truncate font-semibold">{f.animeTitulo ?? `Anime ${f.animeId}`}</span>
                      <button type="button" onClick={() => setF((x) => ({ ...x, animeId: null, animeTitulo: null }))} aria-label="Tirar anime" className="grid size-8 place-items-center rounded-full text-ink-soft hover:bg-surface">
                        <X className="size-4" aria-hidden />
                      </button>
                    </div>
                  ) : (
                    <BuscaAnime onEscolher={(a) => setF((x) => ({ ...x, animeId: a.id, animeTitulo: a.titulo }))} />
                  )}
                </div>
              </div>
            </div>
          </Cartao>

          {/* ───────── Resultados ───────── */}
          <Cartao
            titulo={`Resultados (${f.data.results.length})`}
            dica={conhecimento ? "Faixas de acertos: cada resultado vale a partir de N acertos. Um precisa começar em 0." : "Cada opção das perguntas soma ponto para um resultado; ganha o que somar mais."}
            acao={
              <Botao icone={Plus} className="!h-9" onClick={() => setData((d) => ({ ...d, results: [...d.results, { id: proximo(d.results.map((r) => r.id), "r"), title: "", description: "", ...(conhecimento ? { minScore: 0 } : {}) }] }))}>
                Resultado
              </Botao>
            }
          >
            {f.data.results.length === 0 ? (
              <p className="text-[0.88rem] text-ink-soft">Nenhum resultado ainda. Comece por eles: as opções das perguntas apontam para os resultados.</p>
            ) : (
              <ol className="flex flex-col gap-3">
                {f.data.results.map((res, i) => {
                  const partidas = q?.partidasPorResultado[res.id] ?? 0;
                  return (
                    <li key={res.id} className="rounded-xl border border-line p-3">
                      <div className="flex flex-col gap-3 sm:flex-row">
                        <span className="text-[0.85rem] font-bold text-ink-soft tabular-nums">{i + 1}</span>
                        <div className="flex min-w-0 flex-1 flex-col gap-2">
                          <div className="flex flex-col gap-2 sm:flex-row">
                            <label className={`${rot} flex-1`}>
                              Título
                              <input value={res.title} onChange={(e) => setResultado(i, { title: e.target.value })} maxLength={120} placeholder={conhecimento ? "Ex.: Fã de carteirinha" : "Ex.: Você é a Frieren!"} className={`${campo} h-10`} />
                            </label>
                            {conhecimento && (
                              <label className={`${rot} sm:w-40`}>
                                A partir de (acertos)
                                <input type="number" min={0} max={f.data.questions.length || 100} value={res.minScore ?? 0} onChange={(e) => setResultado(i, { minScore: Math.max(0, Number(e.target.value) || 0) })} className={`${campo} h-10`} />
                              </label>
                            )}
                          </div>
                          <label className={rot}>
                            Descrição
                            <textarea value={res.description} onChange={(e) => setResultado(i, { description: e.target.value })} rows={3} maxLength={1200} className={`${campo} py-2`} />
                          </label>
                          <CampoImagem valor={res.image} rotulo={`a imagem do resultado ${i + 1}`} onMudar={(u) => setResultado(i, { image: u })} />
                        </div>
                      </div>
                      <div className="mt-2 flex justify-end gap-1 border-t border-line pt-2">
                        <button type="button" className={iconeBtn} disabled={i === 0} onClick={() => setData((d) => ({ ...d, results: mover(d.results, i, -1) }))} aria-label={`Subir resultado ${i + 1}`}><ArrowUp className="size-4" aria-hidden /></button>
                        <button type="button" className={iconeBtn} disabled={i === f.data.results.length - 1} onClick={() => setData((d) => ({ ...d, results: mover(d.results, i, 1) }))} aria-label={`Descer resultado ${i + 1}`}><ArrowDown className="size-4" aria-hidden /></button>
                        <button
                          type="button"
                          className={`${iconeBtn} hover:text-brand`}
                          disabled={partidas > 0}
                          title={partidas > 0 ? `Já tem ${partidas} partidas com este resultado` : "Apagar resultado"}
                          aria-label={`Apagar resultado ${i + 1}`}
                          onClick={() => setData((d) => ({ results: d.results.filter((x) => x.id !== res.id), questions: d.questions.map((p) => ({ ...p, options: p.options.map((o) => (o.result === res.id ? { ...o, result: undefined } : o)) })) }))}
                        >
                          <Trash2 className="size-4" aria-hidden />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </Cartao>

          {/* ───────── Perguntas ───────── */}
          <Cartao
            titulo={`Perguntas (${f.data.questions.length})`}
            dica={conhecimento ? "Marque a opção certa de cada pergunta (o círculo). A explicação aparece depois de responder." : "Escolha para qual resultado cada opção soma ponto."}
            acao={
              <Botao
                icone={Plus}
                className="!h-9"
                onClick={() =>
                  setData((d) => {
                    const id = proximo(d.questions.map((p) => p.id), "q");
                    return { ...d, questions: [...d.questions, { id, text: "", options: [{ id: `${id}o1`, text: "" }, { id: `${id}o2`, text: "" }] }] };
                  })
                }
              >
                Pergunta
              </Botao>
            }
          >
            {f.data.questions.length === 0 ? (
              <p className="text-[0.88rem] text-ink-soft">Nenhuma pergunta ainda. São pelo menos 3.</p>
            ) : (
              <ol className="flex flex-col gap-3">
                {f.data.questions.map((p, qi) => (
                  <li key={p.id} className="rounded-xl border border-line p-3">
                    <div className="flex gap-3">
                      <span className="pt-6 text-[0.85rem] font-bold text-ink-soft tabular-nums">{qi + 1}</span>
                      <div className="flex min-w-0 flex-1 flex-col gap-3">
                        <label className={rot}>
                          Pergunta
                          <input value={p.text} onChange={(e) => setPergunta(qi, { text: e.target.value })} maxLength={300} className={`${campo} h-10`} />
                        </label>
                        <CampoImagem valor={p.image} rotulo={`a imagem da pergunta ${qi + 1}`} onMudar={(u) => setPergunta(qi, { image: u })} />
                        <fieldset>
                          <legend className={rot}>Opções ({p.options.length} de 2 a 6)</legend>
                          <ul className="mt-1 flex flex-col gap-2">
                            {p.options.map((o, oi) => (
                              <li key={o.id} className="flex flex-col gap-2 rounded-lg bg-sunken/50 p-2 sm:flex-row sm:items-center">
                                <div className="flex min-w-0 flex-1 items-center gap-2">
                                  {conhecimento && (
                                    <input
                                      type="radio"
                                      name={`certa-${p.id}`}
                                      checked={!!o.correct}
                                      onChange={() => setPergunta(qi, { options: p.options.map((x) => ({ ...x, correct: x.id === o.id ? true : undefined })) })}
                                      aria-label={`Opção ${oi + 1} é a certa`}
                                      title="Resposta certa"
                                      className="size-5 shrink-0 accent-[var(--ok)]"
                                    />
                                  )}
                                  <input value={o.text} onChange={(e) => setOpcao(qi, oi, { text: e.target.value })} maxLength={160} placeholder={`Opção ${oi + 1}`} aria-label={`Texto da opção ${oi + 1} da pergunta ${qi + 1}`} className="h-10 min-w-0 flex-1 rounded-[10px] border border-line bg-surface px-3 text-[0.9rem] focus:outline-none" />
                                </div>
                                {!conhecimento && (
                                  <select value={o.result ?? ""} onChange={(e) => setOpcao(qi, oi, { result: e.target.value || undefined })} aria-label={`Resultado da opção ${oi + 1} da pergunta ${qi + 1}`} className="h-10 rounded-[10px] border border-line bg-surface px-2 text-[0.85rem] sm:w-48">
                                    <option value="">→ resultado…</option>
                                    {f.data.results.map((res, ri) => (
                                      <option key={res.id} value={res.id}>
                                        → {res.title || `Resultado ${ri + 1}`}
                                      </option>
                                    ))}
                                  </select>
                                )}
                                <CampoImagem valor={o.image} rotulo={`a imagem da opção ${oi + 1}`} onMudar={(u) => setOpcao(qi, oi, { image: u })} />
                                <button type="button" className={`${iconeBtn} hover:text-brand`} disabled={p.options.length <= 2} onClick={() => setPergunta(qi, { options: p.options.filter((x) => x.id !== o.id) })} aria-label={`Apagar opção ${oi + 1}`} title="Apagar opção">
                                  <Trash2 className="size-4" aria-hidden />
                                </button>
                              </li>
                            ))}
                          </ul>
                          {p.options.length < 6 && (
                            <button type="button" onClick={() => setPergunta(qi, { options: [...p.options, novaOpcao(p)] })} className="mt-2 inline-flex h-9 items-center gap-1 rounded-full border border-line px-3 text-[0.8rem] font-semibold hover:bg-sunken">
                              <Plus className="size-3.5" aria-hidden /> Opção
                            </button>
                          )}
                        </fieldset>
                        {conhecimento && (
                          <label className={rot}>
                            Explicação <span className="font-normal text-ink-soft">(opcional; aparece depois de responder)</span>
                            <input value={p.explain ?? ""} onChange={(e) => setPergunta(qi, { explain: e.target.value || undefined })} maxLength={400} className={`${campo} h-10`} />
                          </label>
                        )}
                      </div>
                    </div>
                    <div className="mt-2 flex justify-end gap-1 border-t border-line pt-2">
                      <button type="button" className={iconeBtn} disabled={qi === 0} onClick={() => setData((d) => ({ ...d, questions: mover(d.questions, qi, -1) }))} aria-label={`Subir pergunta ${qi + 1}`}><ArrowUp className="size-4" aria-hidden /></button>
                      <button type="button" className={iconeBtn} disabled={qi === f.data.questions.length - 1} onClick={() => setData((d) => ({ ...d, questions: mover(d.questions, qi, 1) }))} aria-label={`Descer pergunta ${qi + 1}`}><ArrowDown className="size-4" aria-hidden /></button>
                      <button type="button" className={`${iconeBtn} hover:text-brand`} onClick={() => setData((d) => ({ ...d, questions: d.questions.filter((x) => x.id !== p.id) }))} aria-label={`Apagar pergunta ${qi + 1}`} title="Apagar pergunta">
                        <Trash2 className="size-4" aria-hidden />
                      </button>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Cartao>
        </div>

        {/* ───────── lateral ───────── */}
        <aside aria-label="Situação do quiz" className="order-first flex flex-col gap-4 lg:sticky lg:top-20 lg:order-none lg:max-h-[calc(100dvh-10.5rem)] lg:self-start lg:overflow-y-auto lg:overscroll-contain">
          <div id="quiz-para-publicar" className="scroll-mt-20">
          <Cartao titulo="Para publicar">
            {falta.length === 0 ? (
              <p className="flex items-center gap-2 text-[0.88rem] text-ok">
                <Check className="size-4" aria-hidden /> Tudo certo para publicar.
              </p>
            ) : (
              <ul className="flex flex-col gap-1.5 text-[0.85rem]">
                {falta.map((x) => (
                  <li key={x} className="flex items-start gap-2">
                    <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warn" aria-hidden /> {x}
                  </li>
                ))}
              </ul>
            )}
          </Cartao>
          </div>
          <Cartao titulo="Resumo">
            <p className="text-[0.88rem] text-ink-soft">
              {f.data.questions.length} perguntas · {f.data.results.length} resultados
              {q && q.partidas > 0 ? ` · ${new Intl.NumberFormat("pt-BR").format(q.partidas)} partidas` : ""}
            </p>
            {q?.publicadoEm && <p className="mt-1 text-[0.8rem] text-ink-soft">Publicado em {new Date(q.publicadoEm).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}</p>}
          </Cartao>
        </aside>
      </div>

      {/* ───────── barra de ações ───────── */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/95 backdrop-blur lg:left-[72px] xl:left-64 xl:mini:left-[72px]">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-end gap-2 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          {falta.length > 0 && (
            <button type="button" onClick={() => document.getElementById("quiz-para-publicar")?.scrollIntoView({ behavior: "smooth", block: "start" })} className="mr-auto inline-flex min-h-11 items-center text-[0.85rem] font-semibold text-warn underline sm:hidden">
              Falta {falta.length}
            </button>
          )}
          {q ? (
            <Botao href={`/admin/quizzes/${q.id}/testar`} icone={Play} className="!h-10" title={sujo ? "Testa a versão salva: salve antes para testar as mudanças" : "Jogar como o visitante, sem contar partida"}>
              Testar{sujo ? " (versão salva)" : ""}
            </Botao>
          ) : (
            <span className="mr-auto text-[0.8rem] text-ink-soft">Salve para poder testar.</span>
          )}
          {status === "published" ? (
            <>
              <Botao variante="fantasma" icone={Undo2} ocupado={ocupado} onClick={() => enviar("unpublish")}>
                Despublicar
              </Botao>
              <Botao variante="primario" icone={Save} ocupado={ocupado} disabled={!sujo} onClick={() => enviar("keep")}>
                Salvar
              </Botao>
            </>
          ) : (
            <>
              <Botao icone={Save} ocupado={ocupado} onClick={() => enviar("draft")} disabled={!f.titulo.trim()}>
                Salvar rascunho
              </Botao>
              <Botao variante="primario" icone={Send} ocupado={ocupado} onClick={() => enviar("publish")} disabled={falta.length > 0} title={falta.length ? `Falta: ${falta[0]}` : "Publicar em /quiz"}>
                Publicar
              </Botao>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
