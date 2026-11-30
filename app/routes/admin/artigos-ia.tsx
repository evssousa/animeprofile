// Artigos com IA (/admin/artigos-ia): o admin pede um artigo evergreen por tipo; a tarefa `pedidos-ia` escreve o rascunho com
// os fatos do AniList e grava em Posts. Aqui ficam o pedido, as ideias de hoje e a fila. Docs: docs/plano-telas-painel.md, tela 5.
import { useEffect, useId, useRef, useState } from "react";
import { Link, useFetcher, useRevalidator } from "react-router";
import { Lightbulb, Loader2, PenLine, Play, Plus, RefreshCw, Repeat, RotateCcw, Search, Sparkles, Star, Trash2, X } from "lucide-react";
import type { Route } from "./+types/artigos-ia";
import { Aviso, Botao, Cabecalho, Cartao, Confirmar, Selo, Vazio } from "~/components/admin/ui";
import { adminMeta } from "~/lib/admin-meta";
import { ARTICLE_KINDS, ARTICLE_KIND_INFO, type ArticleKind } from "~/lib/artigos-ia";
import { requireAdmin } from "~/server/auth/viewer.server";
import { apagarPedido, cancelarPedido, categoriasPorTipo, criarPedido, recriarPedido, gerarAgora, ideiasDeHoje, listarPedidos, tentarDeNovo, type Ideia, type Pedido } from "~/server/robot/artigos/pedidos.server";

export const meta = () => adminMeta("Artigos com IA");

type Categorias = Partial<Record<ArticleKind, string | null>>;

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  const lote = Math.max(0, Math.min(50, Number(new URL(request.url).searchParams.get("lote")) || 0));
  try {
    const [pedidos, ideias, categorias] = await Promise.all([listarPedidos(), ideiasDeHoje(lote).catch(() => [] as Ideia[]), categoriasPorTipo().catch(() => ({}) as Categorias)]);
    return { erro: false as const, pedidos, ideias, categorias, lote, chave: Boolean(process.env.GEMINI_API_KEY) };
  } catch (e) {
    console.error(`[artigos-ia] não consegui ler a fila: ${String((e as Error)?.message ?? e).slice(0, 120)}`);
    return { erro: true as const, pedidos: [] as Pedido[], ideias: [] as Ideia[], categorias: {} as Categorias, lote, chave: Boolean(process.env.GEMINI_API_KEY) };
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
      case "criar": {
        const r = await criarPedido({
          tipo: String(f.get("tipo") ?? ""),
          assunto: String(f.get("assunto") ?? ""),
          animeId: f.get("animeId") ? Number(f.get("animeId")) : null,
          observacoes: String(f.get("observacoes") ?? ""),
          conheco: f.get("conheco") === "1",
        });
        return r.ok ? { ok: true, msg: "Pedido na fila. O robô escreve na próxima rodada (minuto 50 de cada hora), ou use “Gerar agora”." } : { ok: false, msg: r.erro };
      }
      case "gerar": {
        const r = await gerarAgora();
        return r.ok ? { ok: true, msg: `Começou: ${r.n} pedido${r.n === 1 ? "" : "s"}. Cada artigo leva de 1 a 4 minutos.` } : { ok: false, msg: r.erro };
      }
      case "cancelar":
        return (await cancelarPedido(id)) ? { ok: true, msg: "Pedido cancelado." } : { ok: false, msg: "Esse pedido não está mais na fila." };
      case "tentar":
        return (await tentarDeNovo(id)) ? { ok: true, msg: "Voltou para a fila." } : { ok: false, msg: "Esse pedido não pode voltar para a fila agora." };
      case "recriar": {
        const r = await recriarPedido(id, String(f.get("mudar") ?? ""));
        return r.ok ? { ok: true, msg: "Voltou para a fila: o robô escreve de novo na próxima rodada (ou use “Gerar agora”)." } : { ok: false, msg: r.erro };
      }
      case "apagar":
        return (await apagarPedido(id)) ? { ok: true, msg: "Apagado." } : { ok: false, msg: "Não dá para apagar um pedido na fila ou escrevendo (cancele antes)." };
    }
    return { ok: false, msg: "Ação desconhecida." };
  } catch (e) {
    console.error(`[artigos-ia] ação ${intent} falhou: ${String((e as Error)?.message ?? e).slice(0, 120)}`);
    return { ok: false, msg: "Não deu para concluir agora. Tente de novo." };
  }
}

// ───────────── utilidades ─────────────

const hora = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });
const diaHora = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });
const campo = "mt-1 w-full rounded-[10px] border border-line bg-surface px-3 text-[0.9rem] focus:outline-none";
const rot = "block text-[0.8rem] font-semibold";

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

type Rascunho = { tipo: ArticleKind; assunto: string; anime: { id: number; titulo: string; info?: string } | null };

// ───────────── página ─────────────

export default function ArtigosIA({ loaderData: d }: Route.ComponentProps) {
  const gerar = useFetcher<Resp>();
  const naFila = d.pedidos.filter((p) => p.status === "pending").length;
  const escrevendo = d.pedidos.some((p) => p.status === "generating" && !p.travado);
  useAtualizarSe(escrevendo || gerar.data?.ok === true);
  const [preenchido, setPreenchido] = useState<Rascunho | null>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const usarIdeia = (i: Ideia) => {
    setPreenchido({ tipo: i.tipo, assunto: i.assunto, anime: { id: i.animeId, titulo: i.animeTitulo } });
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="flex flex-col gap-5">
      <Cabecalho
        titulo="Artigos com IA"
        desc="Peça artigos que valem por anos. O robô escreve um rascunho com os fatos do AniList; você revisa e publica em Posts."
        acoes={
          <gerar.Form method="post" className="w-full sm:w-auto">
            <input type="hidden" name="intent" value="gerar" />
            <Botao type="submit" variante="primario" icone={Play} ocupado={gerar.state !== "idle"} disabled={!naFila || escrevendo} className="w-full sm:w-auto">
              Gerar agora{naFila ? ` (${Math.min(naFila, 2)})` : ""}
            </Botao>
          </gerar.Form>
        }
      />
      {!d.chave && <Aviso>Falta a chave do Gemini no servidor (GEMINI_API_KEY): os pedidos ficam na fila até ela existir.</Aviso>}
      {gerar.data && <Aviso tom={gerar.data.ok ? "ok" : "erro"}>{gerar.data.msg}</Aviso>}
      {d.erro && (
        <Aviso tom="erro">
          Não deu para ler a fila agora. <Link to="/admin/artigos-ia" reloadDocument className="font-bold underline">Tentar de novo</Link>
        </Aviso>
      )}
      <div className="grid gap-5 lg:grid-cols-12">
        <div ref={formRef} className="scroll-mt-20 lg:col-span-7">
          <NovoPedido key={preenchido ? `${preenchido.anime?.id}-${preenchido.tipo}` : "novo"} inicial={preenchido} categorias={d.categorias} />
        </div>
        <div className="lg:col-span-5">
          <Ideias ideias={d.ideias} lote={d.lote} categorias={d.categorias} onUsar={usarIdeia} />
        </div>
      </div>
      <Fila pedidos={d.pedidos} />
    </div>
  );
}

// ───────────── Novo pedido ─────────────

function NovoPedido({ inicial, categorias }: { inicial: Rascunho | null; categorias: Categorias }) {
  const f = useFetcher<Resp>();
  const [tipo, setTipo] = useState<ArticleKind>(inicial?.tipo ?? "ordem");
  const [assunto, setAssunto] = useState(inicial?.assunto ?? "");
  const [anime, setAnime] = useState<Rascunho["anime"]>(inicial?.anime ?? null);
  const [conheco, setConheco] = useState(false);
  const info = ARTICLE_KIND_INFO[tipo];
  const pode = assunto.trim().length >= 2 && (!info.needsAnime || !!anime);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (f.state === "idle" && f.data?.ok) {
      setAssunto("");
      setAnime(null);
      setConheco(false);
      formRef.current?.reset();
    }
  }, [f.state, f.data]);

  return (
    <Cartao titulo="Novo pedido" icone={PenLine}>
      <f.Form ref={formRef} method="post" className="flex flex-col gap-4">
        <input type="hidden" name="intent" value="criar" />
        <input type="hidden" name="tipo" value={tipo} />
        <input type="hidden" name="animeId" value={anime?.id ?? ""} />
        <input type="hidden" name="conheco" value={conheco ? "1" : "0"} />
        <fieldset>
          <legend className={rot}>Tipo</legend>
          <div role="radiogroup" aria-label="Tipo de artigo" className="mt-2 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible [&::-webkit-scrollbar]:hidden">
            {ARTICLE_KINDS.map((k) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={k === tipo}
                onClick={() => setTipo(k)}
                className={`inline-flex h-9 shrink-0 items-center rounded-full border px-3 text-[0.82rem] font-semibold whitespace-nowrap ${k === tipo ? "border-brand bg-brand-soft text-brand dark:text-glow" : "border-line hover:bg-sunken"}`}
              >
                {ARTICLE_KIND_INFO[k].label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[0.8rem] text-ink-soft">{info.brief.split(/(?<=\.)\s/)[0]}</p>
          <p className="mt-1 text-[0.8rem]">
            <span className="text-ink-soft">Vai para a categoria:</span> <CategoriaTexto nome={categorias[tipo]} />
          </p>
        </fieldset>
        <label className={rot}>
          Assunto
          <input name="assunto" value={assunto} onChange={(e) => setAssunto(e.target.value)} maxLength={200} placeholder={`Ex.: ${info.example}`} className={`${campo} h-11`} required />
        </label>
        <div>
          <span className={rot}>
            Anime {info.needsAnime ? <span className="font-normal text-ink-soft">(obrigatório neste tipo)</span> : <span className="font-normal text-ink-soft">(opcional)</span>}
          </span>
          {anime ? (
            <div className="mt-1 flex items-center gap-2 rounded-[10px] border border-line bg-sunken px-3 py-2 text-[0.9rem]">
              <span className="min-w-0 flex-1 truncate font-semibold">
                {anime.titulo}
                {anime.info && <span className="font-normal text-ink-soft"> · {anime.info}</span>}
              </span>
              <button type="button" onClick={() => setAnime(null)} className="inline-flex h-8 items-center gap-1 rounded-full px-2 text-[0.8rem] font-semibold text-ink-soft hover:bg-surface hover:text-ink">
                <X className="size-3.5" aria-hidden /> trocar
              </button>
            </div>
          ) : (
            <BuscaAnime
              onEscolher={(a) => {
                setAnime(a);
                if (!assunto.trim()) setAssunto(a.titulo);
              }}
            />
          )}
        </div>
        <label className={rot}>
          Observações <span className="font-normal text-ink-soft">(opcional)</span>
          <textarea name="observacoes" rows={2} maxLength={1000} placeholder="Ex.: focar na ordem para quem só viu o anime" className={`${campo} py-2`} />
        </label>
        <label className="flex items-start gap-3 text-[0.9rem]">
          <input type="checkbox" checked={conheco} onChange={(e) => setConheco(e.target.checked)} className="mt-1 size-4 accent-brand" />
          <span>
            <span className="font-semibold">Conheço esse tema e vou escrever minha opinião</span>
            <span className="block text-[0.8rem] text-ink-soft">
              {conheco
                ? "O rascunho vem com marcações ✍️ para você completar (o site não deixa publicar com elas). Assinado com o seu autor."
                : "Modo comunidade: sem marcações, só fatos verificados e a voz dos fãs. Assinado por um autor de IA."}
            </span>
          </span>
        </label>
        {f.data && <Aviso tom={f.data.ok ? "ok" : "erro"}>{f.data.msg}</Aviso>}
        <div>
          <Botao type="submit" variante="primario" icone={Sparkles} ocupado={f.state !== "idle"} disabled={!pode} className="w-full sm:w-auto">
            Pedir rascunho
          </Botao>
        </div>
      </f.Form>
    </Cartao>
  );
}

type Achado = { id: number; titulo: string; info: string };

/** Busca no catálogo (e no AniList, se achar pouco), com lista navegável pelo teclado. */
function BuscaAnime({ onEscolher }: { onEscolher: (a: Achado) => void }) {
  const [q, setQ] = useState("");
  const [itens, setItens] = useState<Achado[]>([]);
  const [ativo, setAtivo] = useState(0);
  const [carregando, setCarregando] = useState(false);
  const lista = useId();
  useEffect(() => {
    const termo = q.trim();
    if (termo.length < 2) return setItens([]);
    const ctl = new AbortController();
    const t = setTimeout(() => {
      setCarregando(true);
      fetch(`/admin/posts/anime?q=${encodeURIComponent(termo)}`, { signal: ctl.signal, credentials: "same-origin" })
        .then((r) => (r.ok ? r.json() : { itens: [] }))
        .then((b: { itens: Achado[] }) => {
          setItens(b.itens.slice(0, 8));
          setAtivo(0);
        })
        .catch(() => {})
        .finally(() => setCarregando(false));
    }, 300);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [q]);
  const escolher = (a: Achado) => {
    onEscolher(a);
    setQ("");
    setItens([]);
  };
  return (
    <div className="relative">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 mt-0.5 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (!itens.length) return;
            if (e.key === "ArrowDown") (e.preventDefault(), setAtivo((a) => (a + 1) % itens.length));
            else if (e.key === "ArrowUp") (e.preventDefault(), setAtivo((a) => (a - 1 + itens.length) % itens.length));
            else if (e.key === "Enter") (e.preventDefault(), escolher(itens[ativo]));
            else if (e.key === "Escape") setItens([]);
          }}
          role="combobox"
          aria-expanded={itens.length > 0}
          aria-controls={lista}
          aria-activedescendant={itens.length ? `${lista}-${ativo}` : undefined}
          aria-label="Buscar anime no catálogo"
          placeholder="Buscar no catálogo (nome ou id)"
          className={`${campo} h-11 pl-9`}
        />
        {carregando && <Loader2 className="absolute top-1/2 right-3 mt-0.5 size-4 -translate-y-1/2 animate-spin text-ink-soft motion-reduce:animate-none" aria-hidden />}
      </div>
      {itens.length > 0 && (
        <ul id={lista} role="listbox" className="absolute z-10 mt-1 max-h-72 w-full overflow-auto rounded-xl border border-line bg-surface p-1 shadow-lg">
          {itens.map((a, i) => (
            <li
              key={a.id}
              id={`${lista}-${i}`}
              role="option"
              aria-selected={i === ativo}
              onMouseDown={(e) => (e.preventDefault(), escolher(a))}
              onMouseEnter={() => setAtivo(i)}
              className={`cursor-pointer rounded-lg px-3 py-2 text-[0.88rem] ${i === ativo ? "bg-sunken" : ""}`}
            >
              <span className="font-semibold">{a.titulo}</span>
              {a.info && <span className="text-ink-soft"> · {a.info}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ───────────── Ideias de hoje ─────────────

function CategoriaTexto({ nome }: { nome: string | null | undefined }) {
  return nome ? <span className="font-semibold">{nome}</span> : <span className="text-warn">sem categoria (escolha no editor)</span>;
}

/** Tipo e categoria da ideia, em selos. */
function TipoECategoria({ tipo, categorias }: { tipo: ArticleKind; categorias: Categorias }) {
  const cat = categorias[tipo];
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      <Selo tom="info">{ARTICLE_KIND_INFO[tipo].label}</Selo>
      <span className="inline-flex h-6 items-center rounded-full border border-line px-2 text-[0.7rem] font-semibold text-ink-soft" title="Categoria em que o artigo vai entrar">
        {cat ? `Categoria: ${cat}` : "Sem categoria"}
      </span>
    </span>
  );
}

function Ideias({ ideias, lote, categorias, onUsar }: { ideias: Ideia[]; lote: number; categorias: Categorias; onUsar: (i: Ideia) => void }) {
  const [rec, ...resto] = ideias;
  return (
    <Cartao
      titulo="Ideias de hoje"
      icone={Lightbulb}
      dica="Dos animes mais vistos no site nesta semana e dos mais populares da temporada."
      acao={
        ideias.length > 0 ? (
          <Link to={`/admin/artigos-ia?lote=${lote + 1}`} preventScrollReset className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-line px-3 text-[0.8rem] font-semibold hover:bg-sunken">
            <RefreshCw className="size-3.5" aria-hidden /> Outras
          </Link>
        ) : undefined
      }
    >
      {!rec ? (
        <p className="text-[0.9rem] text-ink-soft">Sem ideias novas agora. Volte amanhã.</p>
      ) : (
        <div className="flex flex-col">
          <div className="rounded-xl border border-brand/30 bg-brand-soft/50 p-3">
            <p className="flex items-center gap-1 text-[0.7rem] font-bold tracking-[0.1em] text-brand uppercase dark:text-glow">
              <Star className="size-3.5" aria-hidden /> Recomendada
            </p>
            <p className="mt-1 font-bold">{rec.animeTitulo}</p>
            <div className="mt-1.5">
              <TipoECategoria tipo={rec.tipo} categorias={categorias} />
            </div>
            <p className="mt-1.5 text-[0.8rem] text-ink-soft">Por quê: {rec.porque}</p>
            <Botao icone={Plus} onClick={() => onUsar(rec)} className="mt-2 !h-9">
              Pedir este
            </Botao>
          </div>
          <ul className="mt-2 divide-y divide-line">
            {resto.map((i) => (
              <li key={`${i.animeId}-${i.tipo}`} className="flex items-center gap-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[0.9rem] font-semibold">{i.animeTitulo}</p>
                  <div className="mt-1">
                    <TipoECategoria tipo={i.tipo} categorias={categorias} />
                  </div>
                  <p className="mt-1 truncate text-[0.75rem] text-ink-soft">{i.porque}</p>
                </div>
                <button type="button" onClick={() => onUsar(i)} aria-label={`Pedir ${ARTICLE_KIND_INFO[i.tipo].label} de ${i.animeTitulo}`} className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full border border-line px-3 text-[0.8rem] font-semibold hover:bg-sunken">
                  <Plus className="size-3.5" aria-hidden /> Pedir
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Cartao>
  );
}

// ───────────── Fila ─────────────

function seloDe(p: Pedido) {
  if (p.travado) return <Selo tom="aviso">Travado</Selo>;
  switch (p.status) {
    case "pending":
      return <Selo>Na fila</Selo>;
    case "generating":
      return (
        <Selo tom="info">
          <Loader2 className="size-3 animate-spin motion-reduce:animate-none" aria-hidden /> Escrevendo
        </Selo>
      );
    case "done":
      return <Selo tom="ok">Rascunho pronto</Selo>;
    case "failed":
      return <Selo tom="erro">Falhou</Selo>;
    default:
      return <Selo>Cancelado</Selo>;
  }
}

function Fila({ pedidos }: { pedidos: Pedido[] }) {
  return (
    <Cartao titulo="Pedidos" dica="Os artigos publicados saem desta lista. Rascunhos prontos abrem no editor de Posts.">
      {pedidos.length === 0 ? (
        <Vazio icone={PenLine} titulo="Nenhum pedido em andamento" texto="Os artigos já publicados saem daqui." />
      ) : (
        <ul className="flex flex-col gap-2">
          {pedidos.map((p) => (
            <LinhaPedido key={p.id} p={p} />
          ))}
        </ul>
      )}
    </Cartao>
  );
}

function LinhaPedido({ p }: { p: Pedido }) {
  const f = useFetcher<Resp>();
  const [confirmar, setConfirmar] = useState(false);
  const [recriar, setRecriar] = useState(false);
  const [mudar, setMudar] = useState("");
  const enviar = (intent: string, extra: Record<string, string> = {}) => f.submit({ intent, id: String(p.id), ...extra }, { method: "post" });
  const ocupado = f.state !== "idle";
  const detalhe =
    p.status === "generating" && !p.travado
      ? `começou ${p.comecouEm ? hora.format(new Date(p.comecouEm)) : ""} · tentativa ${p.tentativas} de 3`
      : p.status === "pending"
        ? `pedido em ${diaHora.format(new Date(p.criadoEm))}${p.tentativas ? ` · tentativa ${p.tentativas + 1} de 3` : ""}`
        : diaHora.format(new Date(p.criadoEm));
  return (
    <li className="flex flex-col gap-2 rounded-xl border border-line p-3 sm:flex-row sm:items-center sm:gap-4">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          {seloDe(p)}
          <span className="text-[0.9rem] font-semibold">{ARTICLE_KIND_INFO[p.tipo].label}</span>
          <span className="text-[0.8rem] text-ink-soft">· {p.conheco ? "com opinião" : "modo comunidade"}</span>
        </div>
        <p className="mt-1 truncate text-[0.9rem]">{p.status === "done" && p.postTitulo ? p.postTitulo : p.animeTitulo && p.animeTitulo !== p.assunto ? `${p.assunto} · ${p.animeTitulo}` : p.assunto}</p>
        <p className="text-[0.75rem] text-ink-soft">{detalhe}</p>
        {p.travado && <p className="mt-1 text-[0.75rem] text-warn">Sem notícia do robô há mais de 30 min.</p>}
        {p.erro && (p.status === "failed" || p.status === "pending") && <p className="mt-1 text-[0.75rem] text-brand dark:text-glow">{p.erro}</p>}
        {f.data && <p className={`mt-1 text-[0.75rem] ${f.data.ok ? "text-ok" : "text-brand dark:text-glow"}`}>{f.data.msg}</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        {p.status === "done" && p.postId && (
          <Botao href={`/admin/posts/${p.postId}`} variante="primario" icone={PenLine} className="!h-9">
            Revisar
          </Botao>
        )}
        {p.status === "done" && (
          <Botao icone={Repeat} ocupado={ocupado} onClick={() => setRecriar(true)} className="!h-9">
            Recriar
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
          <button type="button" onClick={() => setConfirmar(true)} disabled={ocupado} aria-label="Apagar pedido" className="grid size-9 place-items-center rounded-full text-ink-soft hover:bg-sunken hover:text-brand">
            <Trash2 className="size-4" aria-hidden />
          </button>
        )}
      </div>
      <Confirmar
        aberto={recriar}
        titulo="Recriar este artigo?"
        tom="primario"
        botao="Recriar"
        texto={
          <>
            <p>O rascunho atual é apagado (com o que você já editou nele) e o robô escreve outro, com o mesmo tipo, assunto e anime.</p>
            <label className="mt-3 block text-[0.8rem] font-semibold text-ink">
              O que mudar desta vez <span className="font-normal text-ink-soft">(opcional)</span>
              <textarea value={mudar} onChange={(e) => setMudar(e.target.value)} rows={3} maxLength={500} placeholder="Ex.: título menos genérico; falar mais dos filmes" className="mt-1 w-full rounded-[10px] border border-line bg-surface px-3 py-2 text-[0.9rem] font-normal focus:outline-none" />
            </label>
          </>
        }
        onConfirmar={() => {
          setRecriar(false);
          enviar("recriar", { mudar });
          setMudar("");
        }}
        onCancelar={() => setRecriar(false)}
      />
      <Confirmar
        aberto={confirmar}
        titulo="Apagar este pedido?"
        texto={p.status === "done" ? "O rascunho em Posts também é apagado (ele ainda não foi publicado)." : "O pedido sai da lista."}
        botao="Apagar"
        onConfirmar={() => (setConfirmar(false), enviar("apagar"))}
        onCancelar={() => setConfirmar(false)}
      />
    </li>
  );
}
