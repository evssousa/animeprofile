// Quartos-modelo (/admin/quarto/modelos): vitrine de quartos de exemplo montados no painel. Lista com foto, nome,
// estado (Pronto/Rascunho), número de peças; criar, a partir do quarto de teste, duplicar, mudar estado, copiar para o
// teste e apagar. docs/plano-quarto-otaku.md, entrega 4 (fatia B), "Tela Quartos-modelo".
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Link, redirect, useFetcher, useSearchParams } from "react-router";
import { ArrowLeft, Camera, CheckCircle2, CircleDashed, Copy, CopyPlus, Home, LayoutGrid, Loader2, MoreVertical, Pencil, Plus, Trash2 } from "lucide-react";
import type { Route } from "./+types/quarto-modelos";
import { Aviso, Botao, Cabecalho, Confirmar, corOpcao, Selo, Vazio } from "~/components/admin/ui";
import { CEU } from "~/components/mundo/Palco";
import { adminMeta } from "~/lib/admin-meta";
import { requireAdmin } from "~/server/auth/viewer.server";
import type { ItemQuarto } from "~/components/mundo/3d/Pecas";
import type { QuartoParaFoto } from "~/components/mundo/3d/FotoQuarto3D";
import { dadosDoEditor } from "~/server/mundo/editor-lugar.server";
import { apagarModelo, copiarLugar, criarModelo, listarModelos, mudarStatusModelo, obterLugarPainel, obterLugarTeste, type ModeloResumo, type StatusModelo } from "~/server/mundo/lugares.server";

export const meta = () => adminMeta("Quartos-modelo · Quarto otaku");

const FotoQuarto3D = lazy(() => import("~/components/mundo/3d/FotoQuarto3D"));

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  try {
    return { erro: false, modelos: await listarModelos() };
  } catch (e) {
    console.error(`[quarto] modelos não carregaram: ${String((e as Error)?.message ?? e).slice(0, 120)}`);
    return { erro: true, modelos: [] as ModeloResumo[] };
  }
}

type ParaFoto = { id: number; quarto: QuartoParaFoto };
type Resp = { ok: boolean; msg: string; fotos?: { quartos: ParaFoto[]; itens: ItemQuarto[] } };

export async function action({ request }: Route.ActionArgs): Promise<Resp | Response> {
  await requireAdmin(request);
  const f = await request.formData();
  const intent = String(f.get("intent") ?? "");
  const id = Number(f.get("id"));
  try {
    switch (intent) {
      case "criar":
        return redirect(`/admin/quarto/modelos/${await criarModelo()}`);
      case "do-teste": {
        const teste = await obterLugarTeste();
        const hoje = new Date().toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "America/Sao_Paulo" });
        const novo = await copiarLugar(teste.id, { kind: "modelo", name: `Modelo de ${hoje}` });
        return novo ? redirect(`/admin/quarto/modelos/${novo}`) : { ok: false, msg: "Não achei o quarto de teste." };
      }
      case "duplicar": {
        const m = await obterLugarPainel(id, "modelo");
        const novo = m && (await copiarLugar(m.id, { kind: "modelo", name: `${m.name} (cópia)`.slice(0, 60) }));
        return novo ? { ok: true, msg: "Cópia criada como rascunho." } : { ok: false, msg: "Quarto-modelo não encontrado." };
      }
      case "status": {
        const s = String(f.get("status")) as StatusModelo;
        return (await mudarStatusModelo(id, s)) ? { ok: true, msg: s === "active" ? "Agora: Pronto." : "Agora: Rascunho." } : { ok: false, msg: "Não deu para mudar o estado." };
      }
      case "para-teste": {
        const m = await obterLugarPainel(id, "modelo");
        if (!m) return { ok: false, msg: "Quarto-modelo não encontrado." };
        await copiarLugar(m.id, (await obterLugarTeste()).id);
        return redirect("/admin/quarto/teste");
      }
      case "dados-fotos": {
        // "Refazer fotos" (visual do QG): o layout de cada modelo e os móveis que eles usam
        const quartos: ParaFoto[] = [];
        const itens = new Map<number, ItemQuarto>();
        for (const r of await listarModelos()) {
          const m = await obterLugarPainel(r.id, "modelo");
          if (!m) continue;
          const dados = await dadosDoEditor(m);
          for (const i of [...dados.moveis, ...dados.escondidos]) if (m.pecas.some((p) => p.item === i.id)) itens.set(i.id, i);
          quartos.push({ id: m.id, quarto: { w: m.w, d: m.d, walls: m.walls, estilo: m.estilo, pecas: m.pecas } });
        }
        return { ok: true, msg: "", fotos: { quartos, itens: [...itens.values()] } };
      }
      case "apagar":
        return (await apagarModelo(id)) ? { ok: true, msg: "Quarto-modelo apagado." } : { ok: false, msg: "Não deu para apagar." };
    }
    return { ok: false, msg: "Ação desconhecida." };
  } catch (e) {
    console.error(`[quarto] modelos ${intent} falhou: ${String((e as Error)?.message ?? e).slice(0, 120)}`);
    return { ok: false, msg: "Não deu para concluir agora. Tente de novo." };
  }
}

const FILTROS: { id: "todos" | StatusModelo; rotulo: string }[] = [
  { id: "todos", rotulo: "Todos" },
  { id: "active", rotulo: "Prontos" },
  { id: "draft", rotulo: "Rascunhos" },
];

export default function QuartoModelos({ loaderData: d }: Route.ComponentProps) {
  const [sp] = useSearchParams();
  const st = sp.get("status");
  const filtro = st === "active" || st === "draft" ? st : "todos";
  const lista = filtro === "todos" ? d.modelos : d.modelos.filter((m) => m.status === filtro);
  const conta = { todos: d.modelos.length, active: d.modelos.filter((m) => m.status === "active").length, draft: d.modelos.filter((m) => m.status === "draft").length };
  const novo = useFetcher<Resp>();
  const doTeste = useFetcher<Resp>();
  const fotos = useFetcher<Resp>();
  const [feitas, setFeitas] = useState<number | null>(null);
  const [falhas, setFalhas] = useState(0);
  const listaFotos = fotos.data?.fotos;
  const mapaItens = useMemo(() => new Map((listaFotos?.itens ?? []).map((i) => [i.id, i])), [listaFotos]);
  useEffect(() => {
    if (listaFotos) {
      setFeitas(0);
      setFalhas(0);
    }
  }, [listaFotos]);
  const atual = listaFotos && feitas !== null && feitas < listaFotos.quartos.length ? listaFotos.quartos[feitas] : null;
  const terminou = listaFotos && feitas !== null && feitas >= listaFotos.quartos.length;
  const enviarFoto = async (id: number, png: string) => {
    try {
      const blob = await (await fetch(png)).blob();
      const fd = new FormData();
      fd.set("arquivo", blob, `lugar-${id}.png`);
      fd.set("tipo", "lugar");
      fd.set("id", String(id));
      const r = await fetch("/admin/quarto/imagem", { method: "POST", body: fd });
      if (!r.ok) setFalhas((n) => n + 1);
    } catch {
      setFalhas((n) => n + 1);
    }
  };

  const botoesNovo = (
    <>
      <novo.Form method="post">
        <input type="hidden" name="intent" value="criar" />
        <Botao variante="primario" icone={Plus} type="submit" ocupado={novo.state !== "idle"}>
          Novo quarto-modelo
        </Botao>
      </novo.Form>
      <doTeste.Form method="post">
        <input type="hidden" name="intent" value="do-teste" />
        <Botao icone={CopyPlus} type="submit" ocupado={doTeste.state !== "idle"}>
          Do quarto de teste
        </Botao>
      </doTeste.Form>
    </>
  );

  return (
    <div className="flex flex-col gap-5">
      <Link to="/admin/quarto" className="inline-flex min-h-8 items-center gap-1 self-start text-[0.85rem] font-semibold text-ink-soft hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden /> Catálogo
      </Link>
      <Cabecalho
        titulo="Quartos-modelo"
        desc="Quartos de exemplo montados por você: vitrine e inspiração. Um dia, viram quartos prontos para o usuário."
        acoes={
          <>
            {botoesNovo}
            {d.modelos.length > 0 && (
              <Botao icone={Camera} ocupado={fotos.state !== "idle" || Boolean(atual)} onClick={() => fotos.submit({ intent: "dados-fotos" }, { method: "post" })}>
                Refazer fotos
              </Botao>
            )}
            <Botao icone={Home} href="/admin/quarto/teste">
              Quarto de teste
            </Botao>
          </>
        }
      />
      {d.erro && <Aviso tom="erro">Não consegui carregar os quartos-modelo agora. Tente recarregar.</Aviso>}
      {atual && listaFotos && (
        <Aviso tom="info">
          <span className="inline-flex items-center gap-2">
            <Loader2 className="size-4 animate-spin" aria-hidden /> Refazendo as fotos: {(feitas ?? 0) + 1} de {listaFotos.quartos.length}. Não feche a aba.
          </span>
        </Aviso>
      )}
      {terminou && listaFotos && (
        <Aviso tom={falhas ? "aviso" : "ok"}>
          {falhas ? `Fotos refeitas, mas ${falhas} não foram enviadas. Tente de novo.` : `${listaFotos.quartos.length} fotos refeitas no visual novo. Recarregue para ver.`}
        </Aviso>
      )}
      {atual && (
        <Suspense fallback={null}>
          <FotoQuarto3D key={atual.id} quarto={atual.quarto} itens={mapaItens} onFoto={(png) => enviarFoto(atual.id, png)} onFim={() => setFeitas((n) => (n ?? 0) + 1)} />
        </Suspense>
      )}
      {[novo.data, doTeste.data].map((r, i) => r && !r.ok && <Aviso key={i} tom="erro">{r.msg}</Aviso>)}

      {d.modelos.length > 0 && (
        <nav aria-label="Estado" className="inline-flex self-start max-w-full overflow-x-auto rounded-full border border-line bg-surface p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {FILTROS.map((f) => (
            <Link key={f.id} to={f.id === "todos" ? "/admin/quarto/modelos" : `/admin/quarto/modelos?status=${f.id}`} preventScrollReset aria-current={filtro === f.id ? "page" : undefined} className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[0.8rem] font-semibold whitespace-nowrap ${corOpcao(filtro === f.id)}`}>
              {f.rotulo}
              <span className="tabular-nums opacity-70">{conta[f.id]}</span>
            </Link>
          ))}
        </nav>
      )}

      {!d.erro && d.modelos.length === 0 ? (
        <Vazio icone={LayoutGrid} titulo="Nenhum quarto-modelo ainda" texto="Monte quartos de exemplo para mostrar o que dá para fazer. Comece do zero ou a partir do quarto de teste." acao={<div className="flex flex-wrap justify-center gap-2">{botoesNovo}</div>} />
      ) : lista.length === 0 && !d.erro ? (
        <Vazio icone={LayoutGrid} titulo="Nenhum modelo com esse estado." acao={<Botao href="/admin/quarto/modelos">Ver todos</Botao>} />
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {lista.map((m) => (
            <CartaoModelo key={m.id} m={m} />
          ))}
        </ul>
      )}
    </div>
  );
}

const data = (s: string) => {
  const t = new Date(s.includes("T") ? s : s.replace(" ", "T") + "Z");
  return Number.isNaN(t.getTime()) ? "" : t.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "America/Sao_Paulo" });
};

function CartaoModelo({ m }: { m: ModeloResumo }) {
  const f = useFetcher<Resp>();
  const [menu, setMenu] = useState(false);
  const [confirmar, setConfirmar] = useState<"apagar" | "para-teste" | null>(null);
  const caixa = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (!menu) return;
    const fora = (e: MouseEvent) => !caixa.current?.contains(e.target as Node) && setMenu(false);
    document.addEventListener("mousedown", fora);
    return () => document.removeEventListener("mousedown", fora);
  }, [menu]);
  const enviar = (dados: Record<string, string>) => {
    setMenu(false);
    f.submit({ ...dados, id: String(m.id) }, { method: "post" });
  };
  const ocupado = f.state !== "idle";
  const href = `/admin/quarto/modelos/${m.id}`;
  const editado = data(m.updatedAt);
  const item = "flex h-9 w-full items-center gap-2 rounded-lg px-2.5 text-left text-[0.85rem] hover:bg-sunken";
  return (
    <li ref={caixa} className="group relative flex flex-col rounded-2xl border border-line bg-surface shadow-card transition-[border-color,box-shadow] duration-150 hover:border-brand/40">
      <Link to={href} aria-label={`Editar ${m.name}`} className="relative block aspect-[16/10] overflow-hidden rounded-t-2xl focus-visible:ring-2 focus-visible:ring-brand/50 focus-visible:outline-none" style={{ background: CEU }}>
        <div className="size-full transition-transform duration-150 group-hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0">
          {m.thumbUrl ? (
            <img src={m.thumbUrl} alt="" loading="lazy" className="size-full object-contain p-2" />
          ) : (
            <div className="grid size-full place-items-center content-center gap-1 text-center">
              <Home className="mx-auto size-10 text-white/60" aria-hidden />
              <span className="text-[0.75rem] text-white/70">Sem foto ainda</span>
            </div>
          )}
        </div>
        <span className="absolute top-2 left-2">
          <Selo tom={m.status === "active" ? "ok" : "neutro"}>{m.status === "active" ? "Pronto" : "Rascunho"}</Selo>
        </span>
      </Link>
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <Link to={href} className="text-[0.95rem] leading-snug font-bold break-words hover:underline focus-visible:ring-2 focus-visible:ring-brand/50 focus-visible:outline-none">
          {m.name}
        </Link>
        <p className="text-[0.75rem] text-ink-soft tabular-nums">
          {m.w} × {m.d} · {m.pecas} {m.pecas === 1 ? "peça" : "peças"}
          {editado && ` · editado em ${editado}`}
        </p>
        {m.description && <p className="line-clamp-2 text-[0.8rem] text-ink-soft">{m.description}</p>}
        {f.data && !f.data.ok && <p className="text-[0.75rem] text-brand dark:text-glow">{f.data.msg}</p>}
        <div className="mt-auto flex items-center gap-2 pt-1">
          <Botao icone={Pencil} href={href} className="!h-9">
            Editar
          </Botao>
          <button type="button" aria-label={`Mais ações de ${m.name}`} aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((x) => !x)} className="ml-auto grid size-8 place-items-center rounded-full text-ink-soft hover:bg-sunken hover:text-ink">
            {ocupado ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <MoreVertical className="size-4" aria-hidden />}
          </button>
        </div>
      </div>
      {menu && (
        <div role="menu" className="absolute right-2 bottom-12 z-20 w-56 rounded-xl border border-line bg-surface p-1 shadow-lg">
          <button role="menuitem" type="button" onClick={() => enviar({ intent: "duplicar" })} className={item}>
            <Copy className="size-4" aria-hidden /> Duplicar
          </button>
          <button role="menuitem" type="button" onClick={() => (setMenu(false), setConfirmar("para-teste"))} className={item}>
            <Home className="size-4" aria-hidden /> Copiar para o quarto de teste
          </button>
          {m.status === "draft" ? (
            <button role="menuitem" type="button" onClick={() => enviar({ intent: "status", status: "active" })} className={item}>
              <CheckCircle2 className="size-4" aria-hidden /> Marcar como pronto
            </button>
          ) : (
            <button role="menuitem" type="button" onClick={() => enviar({ intent: "status", status: "draft" })} className={item}>
              <CircleDashed className="size-4" aria-hidden /> Voltar para rascunho
            </button>
          )}
          <button role="menuitem" type="button" onClick={() => (setMenu(false), setConfirmar("apagar"))} className={`${item} text-brand dark:text-glow`}>
            <Trash2 className="size-4" aria-hidden /> Apagar
          </button>
        </div>
      )}
      <Confirmar aberto={confirmar === "apagar"} titulo={`Apagar “${m.name}”?`} texto="O quarto e as peças dele saem de vez. Os móveis continuam no catálogo." botao="Apagar" onConfirmar={() => (setConfirmar(null), enviar({ intent: "apagar" }))} onCancelar={() => setConfirmar(null)} />
      <Confirmar
        aberto={confirmar === "para-teste"}
        titulo="Trocar o quarto de teste?"
        texto={`O quarto de teste atual é substituído por “${m.name}”. Se ele tiver algo que você quer guardar, salve-o como modelo antes.`}
        botao="Trocar"
        tom="primario"
        onConfirmar={() => (setConfirmar(null), enviar({ intent: "para-teste" }))}
        onCancelar={() => setConfirmar(null)}
      />
    </li>
  );
}
