// Quizzes (/admin/quizzes): lista com abas de status, pedido de quiz à IA (fila ai_requests.kind = 'quiz') e apagar rascunho.
// O editor fica em /admin/quizzes/novo e /admin/quizzes/:id; o teste em /admin/quizzes/:id/testar. Docs: plano-telas-painel.md, tela 6.
import { useEffect, useRef, useState } from "react";
import { Link, useFetcher, useRevalidator } from "react-router";
import { Brain, ExternalLink, Lightbulb, Loader2, Pencil, Play, Plus, Puzzle, RefreshCw, RotateCcw, Sparkles, Star, Trash2, Users, X } from "lucide-react";
import type { Route } from "./+types/quizzes";
import { BuscaAnime } from "~/components/admin/BuscaAnime";
import { Abas, Aviso, Botao, Cabecalho, Cartao, Confirmar, Selo, Vazio } from "~/components/admin/ui";
import { adminMeta } from "~/lib/admin-meta";
import { QUIZ_KIND_INFO, quizPath, type QuizKind } from "~/lib/quiz";
import { FONTES_IDEIA, type IdeiaQuiz } from "~/lib/quiz-ideias";
import { apagarQuiz, listarQuizzes, type FiltroQuiz, type LinhaQuiz } from "~/server/admin/quizzes.server";
import { requireAdmin } from "~/server/auth/viewer.server";
import { apagarPedidoQuiz, cancelarPedidoQuiz, criarPedidoQuiz, gerarAgoraQuiz, ideiasDeQuiz, listarPedidosQuiz, tentarPedidoQuiz, type PedidoQuiz } from "~/server/robot/quizzes/pedidos-quiz.server";

export const meta = () => adminMeta("Quizzes");

const FILTROS: FiltroQuiz[] = ["todos", "published", "draft"];

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  const sp = new URL(request.url).searchParams;
  const pedido = sp.get("status");
  const filtro: FiltroQuiz = FILTROS.includes(pedido as FiltroQuiz) ? (pedido as FiltroQuiz) : "todos";
  const lote = Math.max(0, Math.min(50, Number(sp.get("lote")) || 0));
  try {
    const [lista, pedidos, ideias] = await Promise.all([listarQuizzes(filtro), listarPedidosQuiz(), ideiasDeQuiz(lote).catch(() => [] as IdeiaQuiz[])]);
    return { erro: false as const, filtro, ...lista, pedidos, ideias, lote, chave: Boolean(process.env.GEMINI_API_KEY) };
  } catch (e) {
    console.error(`[quizzes] não consegui listar: ${String((e as Error)?.message ?? e).slice(0, 120)}`);
    return { erro: true as const, filtro, itens: [] as LinhaQuiz[], contagem: { todos: 0, published: 0, draft: 0 }, pedidos: [] as PedidoQuiz[], ideias: [] as IdeiaQuiz[], lote, chave: Boolean(process.env.GEMINI_API_KEY) };
  }
}

type Resp = { ok: boolean; msg: string };

export async function action({ request }: Route.ActionArgs): Promise<Resp> {
  await requireAdmin(request);
  const f = await request.formData();
  const intent = String(f.get("intent") ?? "");
  const id = Number(f.get("id"));
  try {
    switch (intent) {
      case "pedir": {
        const r = await criarPedidoQuiz({ tipo: String(f.get("tipo")), assunto: String(f.get("assunto") ?? ""), animeId: f.get("animeId") ? Number(f.get("animeId")) : null, observacoes: String(f.get("observacoes") ?? "") });
        return r.ok ? { ok: true, msg: "Pedido na fila. O robô monta na próxima rodada (minuto 50 de cada hora), ou use “Gerar agora”." } : { ok: false, msg: r.erro };
      }
      case "pedir-ideia": {
        const r = await criarPedidoQuiz({ tipo: String(f.get("tipo")), assunto: String(f.get("assunto") ?? ""), animeId: f.get("animeId") ? Number(f.get("animeId")) : null, observacoes: "" });
        return r.ok ? { ok: true, msg: "Pedido na fila. Sai na próxima rodada do robô (ou use “Gerar agora” em Pedir quiz à IA)." } : { ok: false, msg: r.erro };
      }
      case "gerar": {
        const r = await gerarAgoraQuiz();
        return r.ok ? { ok: true, msg: "Começou. O quiz leva de 1 a 3 minutos e aparece como rascunho na lista." } : { ok: false, msg: r.erro };
      }
      case "cancelar":
        return (await cancelarPedidoQuiz(id)) ? { ok: true, msg: "Pedido cancelado." } : { ok: false, msg: "Esse pedido não está mais na fila." };
      case "tentar":
        return (await tentarPedidoQuiz(id)) ? { ok: true, msg: "Voltou para a fila." } : { ok: false, msg: "Esse pedido não pode voltar para a fila agora." };
      case "apagar-pedido":
        return (await apagarPedidoQuiz(id)) ? { ok: true, msg: "Pedido tirado da lista." } : { ok: false, msg: "Cancele o pedido antes de tirá-lo da lista." };
      case "apagar-quiz":
        return (await apagarQuiz(String(f.get("quiz") ?? ""))) ? { ok: true, msg: "Rascunho apagado." } : { ok: false, msg: "Só rascunhos podem ser apagados. Despublique o quiz antes." };
    }
    return { ok: false, msg: "Ação desconhecida." };
  } catch (e) {
    console.error(`[quizzes] ação ${intent} falhou: ${String((e as Error)?.message ?? e).slice(0, 120)}`);
    return { ok: false, msg: "Não deu para concluir agora. Tente de novo." };
  }
}

const fmt = new Intl.NumberFormat("pt-BR");
const ICONE: Record<QuizKind, typeof Brain> = { personalidade: Sparkles, conhecimento: Brain };
const ROTULO_TIPO: Record<QuizKind, string> = { personalidade: "Personalidade", conhecimento: "Conhecimento" };

function useAtualizarSe(ativo: boolean) {
  const rev = useRevalidator();
  useEffect(() => {
    if (!ativo) return;
    const inicio = Date.now();
    const t = setInterval(() => {
      if (Date.now() - inicio > 10 * 60_000) return clearInterval(t);
      if (document.visibilityState === "visible") rev.revalidate();
    }, 15_000);
    return () => clearInterval(t);
  }, [ativo]); // eslint-disable-line react-hooks/exhaustive-deps
}

export default function Quizzes({ loaderData: d }: Route.ComponentProps) {
  const escrevendo = d.pedidos.some((p) => p.status === "generating" && !p.travado);
  useAtualizarSe(escrevendo);
  return (
    <div className="flex flex-col gap-5">
      <Cabecalho
        titulo="Quizzes"
        desc="Quiz de personalidade e de conhecimento, cada um com página própria em /quiz."
        acoes={
          <Botao href="/admin/quizzes/novo" variante="primario" icone={Plus}>
            Novo quiz
          </Botao>
        }
      />
      {d.erro && <Aviso tom="erro">Não deu para ler os quizzes agora. Recarregue a página.</Aviso>}
      <IdeiasQuiz ideias={d.ideias} lote={d.lote} />
      <PedirIA pedidos={d.pedidos} aberto={d.contagem.todos === 0 || d.pedidos.length > 0} chave={d.chave} />
      <Abas
        ativo={d.filtro}
        itens={[
          { id: "todos", rotulo: "Todos", href: "/admin/quizzes", n: d.contagem.todos },
          { id: "published", rotulo: "Publicados", href: "/admin/quizzes?status=published", n: d.contagem.published },
          { id: "draft", rotulo: "Rascunhos", href: "/admin/quizzes?status=draft", n: d.contagem.draft },
        ]}
      />
      <Cartao className="!p-0">
        {d.itens.length === 0 ? (
          <div className="p-5">
            <Vazio icone={Puzzle} titulo="Nenhum quiz ainda" texto="Crie um do zero ou peça à IA." acao={<Botao href="/admin/quizzes/novo" icone={Plus}>Novo quiz</Botao>} />
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {d.itens.map((q) => (
              <LinhaQuizItem key={q.id} q={q} />
            ))}
          </ul>
        )}
      </Cartao>
    </div>
  );
}

function LinhaQuizItem({ q }: { q: LinhaQuiz }) {
  const f = useFetcher<Resp>();
  const [confirmar, setConfirmar] = useState(false);
  const Icone = ICONE[q.tipo];
  const publicado = q.status === "published";
  return (
    <li className="flex items-start gap-3 px-3 py-3 hover:bg-sunken/60 sm:items-center">
      {q.capa ? <img src={q.capa} alt="" width={128} height={72} loading="lazy" className="hidden aspect-video w-32 shrink-0 rounded-md object-cover sm:block" /> : <span className="hidden aspect-video w-32 shrink-0 rounded-md bg-sunken sm:block" />}
      <div className="min-w-0 flex-1">
        <Link to={`/admin/quizzes/${q.id}`} className="line-clamp-2 text-[0.95rem] leading-snug font-semibold hover:underline">
          {q.titulo}
        </Link>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.78rem] text-ink-soft">
          <Selo tom={publicado ? "ok" : "neutro"}>{publicado ? "Publicado" : "Rascunho"}</Selo>
          <span className="inline-flex items-center gap-1">
            <Icone className="size-3.5" aria-hidden /> {ROTULO_TIPO[q.tipo]}
          </span>
          <span>· {q.perguntas} perguntas</span>
          <span>· {q.resultados} resultados</span>
          {q.partidas > 0 && (
            <span className="inline-flex items-center gap-1">
              · <Users className="size-3.5" aria-hidden /> {fmt.format(q.partidas)} partidas
            </span>
          )}
          {!publicado && q.faltam > 0 && <span className="font-semibold text-warn">· falta {q.faltam} para publicar</span>}
        </p>
        {f.data && !f.data.ok && <p className="mt-1 text-[0.75rem] text-brand dark:text-glow">{f.data.msg}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {publicado && (
          <a href={quizPath(q.slug)} target="_blank" rel="noreferrer" aria-label={`Ver “${q.titulo}” no site`} title="Ver no site" className="grid size-9 place-items-center rounded-full text-ink-soft hover:bg-sunken hover:text-ink">
            <ExternalLink className="size-4" aria-hidden />
          </a>
        )}
        <Link to={`/admin/quizzes/${q.id}`} aria-label={`Editar “${q.titulo}”`} title="Editar" className="grid size-9 place-items-center rounded-full text-ink-soft hover:bg-sunken hover:text-ink">
          <Pencil className="size-4" aria-hidden />
        </Link>
        {!publicado && (
          <button type="button" onClick={() => setConfirmar(true)} disabled={f.state !== "idle"} aria-label={`Apagar “${q.titulo}”`} title="Apagar rascunho" className="grid size-9 place-items-center rounded-full text-ink-soft hover:bg-sunken hover:text-brand">
            {f.state !== "idle" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Trash2 className="size-4" aria-hidden />}
          </button>
        )}
      </div>
      <Confirmar
        aberto={confirmar}
        titulo="Apagar este rascunho?"
        texto={`“${q.titulo}” sai do site de vez. Não dá para desfazer.`}
        botao="Apagar"
        onConfirmar={() => (setConfirmar(false), f.submit({ intent: "apagar-quiz", quiz: q.id }, { method: "post" }))}
        onCancelar={() => setConfirmar(false)}
      />
    </li>
  );
}

// ───────────── Ideias de quizzes para hoje ─────────────

function IdeiasQuiz({ ideias, lote }: { ideias: IdeiaQuiz[]; lote: number }) {
  const ordenadas = [...ideias].sort((a, b) => Number(!!b.recomendada) - Number(!!a.recomendada));
  return (
    <Cartao
      titulo="Ideias de quizzes para hoje"
      icone={Lightbulb}
      dica="Animes que trazem visitas agora (mais vistos no site, notícias, temporada, em alta) e temas da época, cada um com o tipo de quiz que mais rende. Some o que já foi pedido ou publicado; a lista muda todo dia."
      acao={
        <Link to={`/admin/quizzes?lote=${lote + 1}`} preventScrollReset className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-line px-3 text-[0.8rem] font-semibold hover:bg-sunken">
          <RefreshCw className="size-3.5" aria-hidden /> Outras ideias
        </Link>
      }
    >
      {ordenadas.length === 0 ? (
        <p className="text-[0.9rem] text-ink-soft">Sem ideias novas agora. Tente “Outras ideias” ou volte amanhã.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {ordenadas.map((i) => (
            <CartaoIdeia key={`${i.animeId ?? "tema"}-${i.assunto}`} i={i} />
          ))}
        </ul>
      )}
    </Cartao>
  );
}

function CartaoIdeia({ i }: { i: IdeiaQuiz }) {
  const f = useFetcher<Resp>();
  const Icone = ICONE[i.tipo];
  const pedido = f.data?.ok === true;
  return (
    <li className={`flex flex-col rounded-xl border p-3 ${i.recomendada ? "border-brand/40 bg-brand-soft/40" : "border-line"}`}>
      {i.recomendada && (
        <p className="mb-1.5 flex items-center gap-1 text-[0.7rem] font-bold tracking-[0.1em] text-brand uppercase dark:text-glow">
          <Star className="size-3.5" aria-hidden /> Recomendada
        </p>
      )}
      <span className="flex flex-wrap items-center gap-1.5">
        <Selo tom="info">
          <Icone className="size-3" aria-hidden /> {ROTULO_TIPO[i.tipo]}
        </Selo>
        <span className="inline-flex h-6 items-center rounded-full border border-line px-2 text-[0.7rem] font-semibold text-ink-soft">{i.fonte === "tema" ? "Tema da época e geral" : FONTES_IDEIA[i.fonte].rotulo}</span>
      </span>
      <p className="mt-2 text-[0.95rem] leading-snug font-bold">{i.assunto}</p>
      <p className="mt-1 text-[0.75rem] text-ink-soft">Por quê: {i.porque ?? i.motivo}</p>
      {f.data && !f.data.ok && <p className="mt-1 text-[0.75rem] text-brand dark:text-glow">{f.data.msg}</p>}
      <div className="mt-auto pt-3">
        {pedido ? (
          <p className="text-[0.8rem] font-semibold text-ok">Pedido na fila.</p>
        ) : (
          <f.Form method="post">
            <input type="hidden" name="intent" value="pedir-ideia" />
            <input type="hidden" name="tipo" value={i.tipo} />
            <input type="hidden" name="assunto" value={i.assunto} />
            <input type="hidden" name="animeId" value={i.animeId ?? ""} />
            <Botao type="submit" icone={Plus} variante={i.recomendada ? "primario" : "secundario"} ocupado={f.state !== "idle"} className="!h-9" aria-label={`Pedir o quiz: ${i.assunto}`}>
              Pedir este quiz
            </Botao>
          </f.Form>
        )}
      </div>
    </li>
  );
}

// ───────────── Pedir à IA ─────────────

const campo = "mt-1 w-full rounded-[10px] border border-line bg-surface px-3 text-[0.9rem] focus:outline-none";
const rot = "block text-[0.8rem] font-semibold";

function PedirIA({ pedidos, aberto, chave }: { pedidos: PedidoQuiz[]; aberto: boolean; chave: boolean }) {
  const f = useFetcher<Resp>();
  const gerar = useFetcher<Resp>();
  const [tipo, setTipo] = useState<QuizKind>("personalidade");
  const [assunto, setAssunto] = useState("");
  const [anime, setAnime] = useState<{ id: number; titulo: string } | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (f.state === "idle" && f.data?.ok) {
      setAssunto("");
      setAnime(null);
      formRef.current?.reset();
    }
  }, [f.state, f.data]);
  const naFila = pedidos.filter((p) => p.status === "pending").length;
  const escrevendo = pedidos.some((p) => p.status === "generating" && !p.travado);
  return (
    <details open={aberto} className="group rounded-[14px] border border-line bg-surface shadow-[0_1px_2px_rgba(28,20,20,.06)] dark:shadow-none">
      <summary className="flex cursor-pointer list-none items-center gap-2 p-4 font-bold sm:p-5 [&::-webkit-details-marker]:hidden">
        <span className="grid size-7 place-items-center rounded-lg bg-brand-soft text-brand dark:text-glow">
          <Sparkles className="size-4" aria-hidden />
        </span>
        Pedir quiz à IA
        {pedidos.length > 0 && <span className="text-[0.8rem] font-normal text-ink-soft">· {pedidos.length} pedido{pedidos.length === 1 ? "" : "s"}</span>}
        <span className="ml-auto text-[0.8rem] font-normal text-ink-soft group-open:hidden">abrir</span>
      </summary>
      <div className="flex flex-col gap-4 border-t border-line p-4 sm:p-5">
        {!chave && <Aviso>Falta a chave do Gemini no servidor (GEMINI_API_KEY): os pedidos ficam na fila até ela existir.</Aviso>}
        <f.Form ref={formRef} method="post" className="grid gap-4 lg:grid-cols-2">
          <input type="hidden" name="intent" value="pedir" />
          <input type="hidden" name="tipo" value={tipo} />
          <input type="hidden" name="animeId" value={anime?.id ?? ""} />
          <fieldset className="lg:col-span-2">
            <legend className={rot}>Tipo</legend>
            <div role="radiogroup" aria-label="Tipo de quiz" className="mt-2 flex flex-wrap gap-2">
              {(["personalidade", "conhecimento"] as const).map((k) => (
                <button key={k} type="button" role="radio" aria-checked={k === tipo} onClick={() => setTipo(k)} className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-[0.85rem] font-semibold ${k === tipo ? "border-brand bg-brand-soft text-brand dark:text-glow" : "border-line hover:bg-sunken"}`}>
                  {k === "personalidade" ? <Sparkles className="size-3.5" aria-hidden /> : <Brain className="size-3.5" aria-hidden />} {ROTULO_TIPO[k]}
                </button>
              ))}
            </div>
            <p className="mt-2 text-[0.8rem] text-ink-soft">{QUIZ_KIND_INFO[tipo].hint}</p>
          </fieldset>
          <label className={rot}>
            Assunto
            <input name="assunto" value={assunto} onChange={(e) => setAssunto(e.target.value)} maxLength={200} placeholder={tipo === "personalidade" ? "Ex.: Qual Hashira você seria?" : "Ex.: Quanto você sabe de Frieren?"} className={`${campo} h-11`} required />
          </label>
          <div>
            <span className={rot}>
              Anime <span className="font-normal text-ink-soft">(recomendado: os fatos e os personagens vêm do AniList)</span>
            </span>
            {anime ? (
              <div className="mt-1 flex items-center gap-2 rounded-[10px] border border-line bg-sunken px-3 py-2 text-[0.9rem]">
                <span className="min-w-0 flex-1 truncate font-semibold">{anime.titulo}</span>
                <button type="button" onClick={() => setAnime(null)} className="inline-flex h-8 items-center gap-1 rounded-full px-2 text-[0.8rem] font-semibold text-ink-soft hover:bg-surface hover:text-ink">
                  <X className="size-3.5" aria-hidden /> trocar
                </button>
              </div>
            ) : (
              <BuscaAnime onEscolher={(a) => (setAnime(a), !assunto.trim() && setAssunto(a.titulo))} />
            )}
          </div>
          <label className={`${rot} lg:col-span-2`}>
            Observações <span className="font-normal text-ink-soft">(opcional; ex.: “12 perguntas”, “só da 1ª temporada”)</span>
            <textarea name="observacoes" rows={2} maxLength={1000} className={`${campo} py-2`} />
          </label>
          <div className="flex flex-wrap items-center gap-3 lg:col-span-2">
            <Botao type="submit" variante="primario" icone={Sparkles} ocupado={f.state !== "idle"} disabled={assunto.trim().length < 2}>
              Pedir quiz
            </Botao>
            {f.data && <span className={`text-[0.85rem] ${f.data.ok ? "text-ok" : "text-brand dark:text-glow"}`}>{f.data.msg}</span>}
          </div>
        </f.Form>
        {pedidos.length > 0 && (
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[0.9rem] font-bold">Pedidos</h3>
              <gerar.Form method="post">
                <input type="hidden" name="intent" value="gerar" />
                <Botao type="submit" variante="primario" icone={Play} ocupado={gerar.state !== "idle"} disabled={!naFila || escrevendo} className="!h-9">
                  Gerar agora
                </Botao>
              </gerar.Form>
            </div>
            {gerar.data && (
              <div className="mb-2">
                <Aviso tom={gerar.data.ok ? "ok" : "erro"}>{gerar.data.msg}</Aviso>
              </div>
            )}
            <ul className="flex flex-col gap-2">
              {pedidos.map((p) => (
                <LinhaPedidoQuiz key={p.id} p={p} />
              ))}
            </ul>
          </div>
        )}
      </div>
    </details>
  );
}

function LinhaPedidoQuiz({ p }: { p: PedidoQuiz }) {
  const f = useFetcher<Resp>();
  const enviar = (intent: string) => f.submit({ intent, id: String(p.id) }, { method: "post" });
  const ocupado = f.state !== "idle";
  const selo = p.travado ? (
    <Selo tom="aviso">Travado</Selo>
  ) : p.status === "pending" ? (
    <Selo>Na fila</Selo>
  ) : p.status === "generating" ? (
    <Selo tom="info">
      <Loader2 className="size-3 animate-spin motion-reduce:animate-none" aria-hidden /> Montando
    </Selo>
  ) : p.status === "done" ? (
    <Selo tom="ok">Rascunho pronto</Selo>
  ) : p.status === "failed" ? (
    <Selo tom="erro">Falhou</Selo>
  ) : (
    <Selo>Cancelado</Selo>
  );
  return (
    <li className="flex flex-col gap-2 rounded-xl border border-line p-3 sm:flex-row sm:items-center sm:gap-4">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          {selo}
          <span className="text-[0.85rem] font-semibold">{ROTULO_TIPO[p.tipo]}</span>
          {p.animeTitulo && <span className="text-[0.8rem] text-ink-soft">· {p.animeTitulo}</span>}
        </div>
        <p className="mt-1 truncate text-[0.9rem]">{p.status === "done" && p.quizTitulo ? p.quizTitulo : p.assunto}</p>
        {p.erro && (p.status === "failed" || p.status === "pending") && <p className="mt-1 text-[0.75rem] text-brand dark:text-glow">{p.erro}</p>}
        {f.data && !f.data.ok && <p className="mt-1 text-[0.75rem] text-brand dark:text-glow">{f.data.msg}</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        {p.status === "done" && p.quizId && (
          <Botao href={`/admin/quizzes/${p.quizId}`} variante="primario" icone={Pencil} className="!h-9">
            Revisar
          </Botao>
        )}
        {(p.status === "failed" || p.status === "canceled" || p.travado) && (
          <Botao icone={RotateCcw} ocupado={ocupado} onClick={() => enviar("tentar")} className="!h-9">
            Tentar de novo
          </Botao>
        )}
        {(p.status === "pending" || p.status === "generating") && (
          <Botao variante="fantasma" icone={X} ocupado={ocupado} onClick={() => enviar("cancelar")} className="!h-9">
            Cancelar
          </Botao>
        )}
        {(p.status === "done" || p.status === "failed" || p.status === "canceled") && (
          <button type="button" onClick={() => enviar("apagar-pedido")} disabled={ocupado} aria-label="Tirar pedido da lista" title="Tirar da lista (o quiz continua em Quizzes)" className="grid size-9 place-items-center rounded-full text-ink-soft hover:bg-sunken hover:text-brand">
            <Trash2 className="size-4" aria-hidden />
          </button>
        )}
      </div>
    </li>
  );
}
