// Quarto de teste (/admin/quarto/teste): monta um quarto e passeia com o boneco, como o usuário vai fazer. Dois modos:
// Decorar (gaveta do catálogo, colocar, arrastar, girar, tirar) e Passear (anda, senta, deita, acena). Desfazer/refazer,
// cores e tamanho do quarto, dia/tarde/noite e salvar com versão (outra aba). docs/plano-quarto-otaku.md, Tela 4.
import { lazy, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { data, Link, useBlocker, useFetcher, useSearchParams } from "react-router";
import { Crosshair, Eye, Footprints, Hand, Moon, Pencil, Redo2, RotateCcw, RotateCw, Save, Search, Sofa, Sun, Sunset, Trash2, Undo2, X, ZoomIn, ZoomOut } from "lucide-react";
import type { Route } from "./+types/quarto-teste";
import { Aviso, Botao, Cabecalho, Confirmar, Selo } from "~/components/admin/ui";
import { BotaoPalco, Palco, Sobreposicao } from "~/components/mundo/Palco";
import type { ControleCena } from "~/components/mundo/3d/Cena";
import type { ItemQuarto } from "~/components/mundo/3d/Pecas";
import type { Mao } from "~/components/mundo/3d/Quarto3D";
import { adminMeta } from "~/lib/admin-meta";
import type { ItemVestivel } from "~/lib/mundo/avatar";
import { CATEGORIAS_MOVEL, PALETA_CHAO, PALETA_PAREDE, rotuloCategoria, type Luz } from "~/lib/mundo/categorias";
import { cabe, type ItemGrade } from "~/lib/mundo/grade";
import { filtrarQueCabem, superficiesDe, TAMANHOS_QUARTO, type Estilo, type PecaLugar } from "~/lib/mundo/lugar";
import { baseEm, lerCelulasTampo, levarOsDeCima, tirarComOsDeCima } from "~/lib/mundo/tampo";
import { requireAdmin } from "~/server/auth/viewer.server";
import { obterBonecoTeste } from "~/server/mundo/avatares.server";
import { itensParaTeste, obterItem, type ItemMundo } from "~/server/mundo/catalogo.server";
import { obterLugarTeste, salvarLugar } from "~/server/mundo/lugares.server";

const Quarto3D = lazy(() => import("~/components/mundo/3d/Quarto3D"));

export const meta = () => adminMeta("Quarto de teste · Quarto otaku");

type Movel = ItemQuarto & { thumbUrl: string | null; collection: string | null };

const paraMovel = (i: ItemMundo): Movel => ({
  id: i.id, name: i.name, w: i.w, d: i.d, h: i.h, placement: i.placement ?? "chao", category: i.category, model: i.model,
  imageUrl: i.imageUrl, freeColors: i.freeColors, thumbUrl: i.thumbUrl, collection: i.collection,
  surfaceH: i.surfaceH, tampo: i.surfaceH !== null ? lerCelulasTampo(i.surfaceCells, i.w, i.d) : null, small: i.small,
});

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  try {
    const [lugar, moveis, vestiveis, boneco] = await Promise.all([obterLugarTeste(), itensParaTeste("movel"), itensParaTeste("vestivel"), obterBonecoTeste()]);
    // itens escondidos que já estão no quarto continuam aparecendo nele (mas não na gaveta)
    const naGaveta = new Set(moveis.map((m) => m.id));
    const faltam = [...new Set(lugar.pecas.map((p) => p.item))].filter((id) => !naGaveta.has(id));
    const extras = (await Promise.all(faltam.map((id) => obterItem(id)))).filter((i): i is ItemMundo => i !== null && i.kind === "movel");
    return {
      erro: false,
      lugar,
      moveis: moveis.map(paraMovel),
      escondidos: extras.map(paraMovel),
      vestiveis: vestiveis.map((v) => ({ id: v.id, slot: v.slot, freeColors: v.freeColors, model: v.model })),
      boneco,
    };
  } catch (e) {
    console.error(`[quarto] quarto de teste não carregou: ${String((e as Error)?.message ?? e).slice(0, 120)}`);
    return { erro: true, lugar: null, moveis: [] as Movel[], escondidos: [] as Movel[], vestiveis: [] as ItemVestivel[], boneco: null };
  }
}

type Resp = { ok: boolean; msg: string; version?: number; conflito?: boolean };

export async function action({ request }: Route.ActionArgs): Promise<Resp> {
  await requireAdmin(request);
  const f = await request.formData();
  if (f.get("intent") !== "salvar") throw data("Ação desconhecida", { status: 400 });
  try {
    const r = await salvarLugar(Number(f.get("lugar")), JSON.parse(String(f.get("layout") ?? "")), Number(f.get("version")));
    return r.ok ? { ok: true, msg: "Quarto salvo.", version: r.version } : { ok: false, msg: r.erro, conflito: r.conflito };
  } catch (e) {
    console.error(`[quarto] salvar quarto falhou: ${String((e as Error)?.message ?? e).slice(0, 120)}`);
    return { ok: false, msg: "Não deu para salvar agora. Tente de novo." };
  }
}

type Estado = { w: number; d: number; estilo: Estilo; pecas: PecaLugar[] };

export default function QuartoTeste({ loaderData: d }: Route.ComponentProps) {
  if (d.erro || !d.lugar || !d.boneco) {
    return (
      <div className="flex flex-col gap-4">
        <Cabecalho titulo="Quarto de teste" />
        <Aviso tom="erro">Não consegui abrir o quarto de teste agora. Tente recarregar.</Aviso>
      </div>
    );
  }
  return <Tela d={{ ...d, lugar: d.lugar, boneco: d.boneco }} />;
}

type Dados = Omit<Route.ComponentProps["loaderData"], "lugar" | "boneco"> & {
  lugar: NonNullable<Route.ComponentProps["loaderData"]["lugar"]>;
  boneco: NonNullable<Route.ComponentProps["loaderData"]["boneco"]>;
};

function Tela({ d }: { d: Dados }) {
  const [sp] = useSearchParams();
  const walls = useMemo(() => superficiesDe(d.lugar.walls), [d.lugar.walls]);
  const itens = useMemo(() => new Map<number, Movel>([...d.moveis, ...d.escondidos].map((m) => [m.id, m])), [d.moveis, d.escondidos]);
  const grade = useMemo(() => new Map<number, ItemGrade>([...itens].map(([id, i]) => [id, i])), [itens]);
  const vestiveis = useMemo(() => new Map<number, ItemVestivel>(d.vestiveis.map((v) => [v.id, v])), [d.vestiveis]);

  const [estado, setEstado] = useState<Estado>({ w: d.lugar.w, d: d.lugar.d, estilo: d.lugar.estilo, pecas: d.lugar.pecas });
  const historia = useRef<{ antes: Estado[]; depois: Estado[] }>({ antes: [], depois: [] });
  const [, setRev] = useState(0);
  const [version, setVersion] = useState(d.lugar.version);
  const [sujo, setSujo] = useState(false);
  const [salvoEm, setSalvoEm] = useState<string | null>(null);
  const [modo, setModo] = useState<"decorar" | "passear">("decorar");
  const [sel, setSel] = useState<number | null>(null);
  const [mao, setMao] = useState<Mao | null>(null);
  const [acenar, setAcenar] = useState(0);
  const [seguir, setSeguir] = useState(false);
  const [gaveta, setGaveta] = useState(true);
  const [aviso, setAviso] = useState<string | null>(null);
  const [esvaziar, setEsvaziar] = useState(false);
  const controle = useRef<ControleCena>(null);
  const salvar = useFetcher<Resp>();

  /** Toda mudança passa por aqui: entra no desfazer (50 passos) e marca "não salvo". */
  const mudar = useCallback((fn: (e: Estado) => Estado) => {
    setEstado((atual) => {
      const novo = fn(atual);
      if (novo === atual) return atual;
      historia.current.antes = [...historia.current.antes, atual].slice(-50);
      historia.current.depois = [];
      return novo;
    });
    setSujo(true);
    setRev((n) => n + 1);
  }, []);
  const desfazer = () => {
    const h = historia.current;
    const ultimo = h.antes.pop();
    if (!ultimo) return;
    h.depois.push(estado);
    setEstado(ultimo);
    setSel(null);
    setSujo(true);
    setRev((n) => n + 1);
  };
  const refazer = () => {
    const h = historia.current;
    const prox = h.depois.pop();
    if (!prox) return;
    h.antes.push(estado);
    setEstado(prox);
    setSel(null);
    setSujo(true);
    setRev((n) => n + 1);
  };

  const lugar = { w: estado.w, d: estado.d, walls };
  /** Move ou gira a peça i (a base leva junto o que está em cima). */
  const tentar = (i: number, nova: PecaLugar) => {
    if (!cabe(lugar, estado.pecas, grade, nova, i)) return false;
    mudar((e) => ({ ...e, pecas: levarOsDeCima(e.pecas, grade, i, nova) }));
    return true;
  };

  const colocar = useCallback((p: PecaLugar) => {
    mudar((e) => ({ ...e, pecas: [...e.pecas, p] }));
    setSel(estado.pecas.length);
    setMao(null);
  }, [mudar, estado.pecas.length]);
  const moverPeca = useCallback((i: number, p: PecaLugar) => mudar((e) => ({ ...e, pecas: levarOsDeCima(e.pecas, grade, i, p) })), [mudar, grade]);
  const tirar = (i: number) => {
    const r = tirarComOsDeCima(estado.pecas, grade, i);
    mudar((e) => ({ ...e, pecas: tirarComOsDeCima(e.pecas, grade, i).pecas }));
    setSel(null);
    if (r.junto) setAviso(`${r.junto === 1 ? "Saiu também 1 item que estava" : `Saíram também ${r.junto} itens que estavam`} em cima (Ctrl+Z desfaz).`);
  };
  const girar = (i: number) => {
    const p = estado.pecas[i];
    const it = itens.get(p.item);
    if (!it || (p.surface !== "chao" && p.surface !== "sobre")) return;
    for (const r of [1, 2, 3]) if (tentar(i, { ...p, rot: (p.rot + r) % 4 })) return;
    setAviso("Não há espaço para girar esta peça aqui.");
  };

  const mudarTamanho = (t: number) => {
    const { ficam, fora } = filtrarQueCabem({ ...lugar, w: t, d: t }, estado.pecas, grade);
    mudar((e) => ({ ...e, w: t, d: t, pecas: ficam }));
    setSel(null);
    setAviso(fora ? `${fora === 1 ? "1 peça saiu" : `${fora} peças saíram`} do quarto por falta de espaço (Ctrl+Z desfaz).` : null);
  };

  // ?item=ID: abre em Decorar com o item na mão
  useEffect(() => {
    const id = Number(sp.get("item"));
    if (itens.has(id)) {
      setModo("decorar");
      setMao({ item: id, variant: 0, rot: 0 });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const r = salvar.data;
    if (salvar.state !== "idle" || !r?.ok || r.version === undefined) return;
    setVersion(r.version);
    setSujo(false);
    setSalvoEm(new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }));
  }, [salvar.state, salvar.data]);

  const enviar = () => {
    if (salvar.state !== "idle") return;
    salvar.submit({ intent: "salvar", lugar: String(d.lugar.id), version: String(version), layout: JSON.stringify(estado) }, { method: "post" });
  };

  // teclado
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement | null;
      if (alvo && (alvo.tagName === "INPUT" || alvo.tagName === "TEXTAREA" || alvo.isContentEditable)) return;
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && k === "s") return e.preventDefault(), enviar();
      if ((e.ctrlKey || e.metaKey) && k === "z") return e.preventDefault(), e.shiftKey ? refazer() : desfazer();
      if ((e.ctrlKey || e.metaKey) && k === "y") return e.preventDefault(), refazer();
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (k === "q") controle.current?.girar(-30);
      else if (k === "e") controle.current?.girar(30);
      else if (k === "+" || k === "=") controle.current?.zoom(1.2);
      else if (k === "-") controle.current?.zoom(1 / 1.2);
      else if (k === "0") controle.current?.centralizar();
      else if (k === "t") controle.current?.deCima();
      else if (k === "f") setSeguir((s) => !s);
      else if (modo === "decorar") {
        if (k === "escape") {
          setMao(null);
          setSel(null);
        } else if (k === "r") {
          if (mao) setMao({ ...mao, rot: (mao.rot + 1) % 4 });
          else if (sel !== null) girar(sel);
        } else if ((k === "delete" || k === "backspace") && sel !== null) tirar(sel);
        else if (sel !== null && k.startsWith("arrow")) {
          e.preventDefault();
          const p = estado.pecas[sel];
          const dx = k === "arrowleft" ? -1 : k === "arrowright" ? 1 : 0;
          const dy = k === "arrowup" ? -1 : k === "arrowdown" ? 1 : 0;
          const parede = p.surface === "parede_fundo" || p.surface === "parede_esq";
          tentar(sel, { ...p, x: p.x + dx, y: p.y + (parede ? -dy : dy) });
        }
      }
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  });

  useEffect(() => {
    if (!sujo) return;
    const av = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", av);
    return () => window.removeEventListener("beforeunload", av);
  }, [sujo]);
  const bloqueio = useBlocker(({ currentLocation, nextLocation }) => sujo && currentLocation.pathname !== nextLocation.pathname);

  const escolhida = sel !== null ? estado.pecas[sel] : null;
  const itemEscolhido = escolhida ? itens.get(escolhida.item) : undefined;
  const luz = estado.estilo.luz;

  return (
    <div className="flex flex-col gap-4">
      <Cabecalho
        titulo="Quarto de teste"
        desc="Monte um quarto e passeie com o boneco, como o usuário vai fazer. Só você vê."
        acoes={
          <>
            <Botao variante="primario" icone={Save} ocupado={salvar.state !== "idle"} onClick={enviar}>
              Salvar
            </Botao>
            <Botao icone={Undo2} onClick={desfazer} disabled={!historia.current.antes.length} aria-label="Desfazer (Ctrl+Z)">
              Desfazer
            </Botao>
            <Botao icone={Redo2} onClick={refazer} disabled={!historia.current.depois.length} aria-label="Refazer (Ctrl+Shift+Z)">
              Refazer
            </Botao>
            <Botao icone={Trash2} onClick={() => setEsvaziar(true)} disabled={!estado.pecas.length}>
              Esvaziar
            </Botao>
          </>
        }
      />
      {salvar.data && !salvar.data.ok && (
        <Aviso tom="erro">
          {salvar.data.msg}{" "}
          {salvar.data.conflito && (
            <button type="button" onClick={() => location.reload()} className="font-semibold underline">
              Recarregar
            </button>
          )}
        </Aviso>
      )}
      {aviso && (
        <Aviso tom="aviso">
          <span className="flex items-center gap-2">
            {aviso}
            <button type="button" aria-label="Fechar aviso" onClick={() => setAviso(null)} className="ml-auto">
              <X className="size-4" />
            </button>
          </span>
        </Aviso>
      )}
      {!d.moveis.length && (
        <Aviso tom="info">
          Ainda não há móveis no catálogo. <Link to="/admin/quarto" className="font-semibold underline">Importe o kit de móveis</Link> para decorar.
        </Aviso>
      )}

      <div className={`grid gap-4 ${modo === "decorar" && gaveta ? "min-[1280px]:grid-cols-[minmax(0,1fr)_300px]" : ""}`}>
        <div className="flex min-w-0 flex-col gap-2">
          <Palco
            className="h-[60dvh] min-h-[360px] lg:h-[calc(100dvh-240px)] lg:min-h-[520px]"
            sobre={
              <>
                <Sobreposicao className="top-3 left-3 !px-3 text-[0.78rem] font-semibold">
                  Quarto de teste · {estado.pecas.length} {estado.pecas.length === 1 ? "peça" : "peças"}
                  {sujo && <span className="ml-1 rounded-full bg-[#ff9a90]/25 px-2 py-0.5 text-[0.7rem] text-[#ffd0cb]">não salvo</span>}
                </Sobreposicao>
                <Sobreposicao className="top-14 left-3 sm:top-3 sm:left-1/2 sm:-translate-x-1/2">
                  {([["decorar", "Decorar", Sofa], ["passear", "Passear", Footprints]] as const).map(([m, rot, Ic]) => (
                    <button key={m} type="button" aria-pressed={modo === m} onClick={() => { setModo(m); setMao(null); setSel(null); }} className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[0.78rem] font-semibold transition-colors ${modo === m ? "bg-white/20 text-white" : "text-white/80 hover:bg-white/10"}`}>
                      <Ic className="size-4" aria-hidden /> {rot}
                    </button>
                  ))}
                </Sobreposicao>
                <Sobreposicao className="top-3 right-3">
                  {([["dia", Sun, "Dia"], ["tarde", Sunset, "Tarde"], ["noite", Moon, "Noite"]] as const).map(([l, Ic, rot]) => (
                    <BotaoPalco key={l} rotulo={rot} ativo={luz === l} onClick={() => mudar((e) => (e.estilo.luz === l ? e : { ...e, estilo: { ...e.estilo, luz: l as Luz } }))}>
                      <Ic className="size-4" />
                    </BotaoPalco>
                  ))}
                </Sobreposicao>
                <Sobreposicao className="bottom-3 left-3">
                  <BotaoPalco rotulo="Girar para a esquerda (Q)" onClick={() => controle.current?.girar(-30)}><RotateCcw className="size-4" /></BotaoPalco>
                  <BotaoPalco rotulo="Girar para a direita (E)" onClick={() => controle.current?.girar(30)}><RotateCw className="size-4" /></BotaoPalco>
                  <BotaoPalco rotulo="Aproximar (+)" onClick={() => controle.current?.zoom(1.2)}><ZoomIn className="size-4" /></BotaoPalco>
                  <BotaoPalco rotulo="Afastar (−)" onClick={() => controle.current?.zoom(1 / 1.2)}><ZoomOut className="size-4" /></BotaoPalco>
                  <BotaoPalco rotulo="Centralizar (0)" onClick={() => controle.current?.centralizar()}><Crosshair className="size-4" /></BotaoPalco>
                  <BotaoPalco rotulo="Visão de cima (T)" onClick={() => controle.current?.deCima()}><Eye className="size-4" /></BotaoPalco>
                  <BotaoPalco rotulo="Seguir o boneco (F)" ativo={seguir} onClick={() => setSeguir((s) => !s)}><Footprints className="size-4" /></BotaoPalco>
                  {modo === "passear" && <BotaoPalco rotulo="Acenar" onClick={() => setAcenar((n) => n + 1)}><Hand className="size-4" /></BotaoPalco>}
                </Sobreposicao>
                {modo === "decorar" && !gaveta && (
                  <Sobreposicao className="right-14 bottom-3">
                    <button type="button" onClick={() => setGaveta(true)} className="h-8 rounded-full px-3 text-[0.78rem] font-semibold text-white/85 hover:bg-white/10">Catálogo</button>
                  </Sobreposicao>
                )}
                {mao && (
                  <div className="absolute inset-x-3 bottom-16 z-10 mx-auto flex max-w-md items-center gap-2 rounded-xl border border-white/15 bg-[#1c1528]/85 px-3 py-2 text-[0.8rem] text-white/90 backdrop-blur">
                    <span className="min-w-0 flex-1 truncate">Colocando <b>{itens.get(mao.item)?.name}</b> · clique no quarto · R gira · Esc solta</span>
                    <button type="button" onClick={() => setMao({ ...mao, rot: (mao.rot + 1) % 4 })} aria-label="Girar" className="grid size-8 place-items-center rounded-full hover:bg-white/10"><RotateCw className="size-4" /></button>
                    <button type="button" onClick={() => setMao(null)} aria-label="Soltar" className="grid size-8 place-items-center rounded-full hover:bg-white/10"><X className="size-4" /></button>
                  </div>
                )}
              </>
            }
          >
            <Quarto3D
              w={estado.w}
              d={estado.d}
              walls={walls}
              estilo={estado.estilo}
              itens={itens}
              pecas={estado.pecas}
              modo={modo}
              sel={sel}
              mao={modo === "decorar" ? mao : null}
              onColocar={colocar}
              onMover={moverPeca}
              onSelecionar={setSel}
              look={d.boneco.look}
              vestiveis={vestiveis}
              acenar={acenar}
              seguir={seguir}
              controle={controle}
            />
          </Palco>

          {escolhida && itemEscolhido && modo === "decorar" && (
            <div className="flex flex-wrap items-center gap-2 rounded-[14px] border border-line bg-surface px-3 py-2">
              <span className="min-w-0 flex-1 truncate text-[0.9rem] font-bold">
                {itemEscolhido.name}
                {escolhida.surface === "sobre" && <EmCimaDe pecas={estado.pecas} grade={grade} itens={itens} x={escolhida.x} y={escolhida.y} />}
              </span>
              {itemEscolhido.model.variantes.length > 1 && (
                <div className="flex gap-1">
                  {itemEscolhido.model.variantes.map((v, i) => (
                    <button key={i} type="button" title={v.nome} aria-label={`Variante ${v.nome}`} aria-pressed={escolhida.variant === i} onClick={() => mudar((e) => ({ ...e, pecas: e.pecas.map((p, k) => (k === sel ? { ...p, variant: i, colors: undefined } : p)) }))} className={`size-7 rounded-full border-2 ${escolhida.variant === i ? "border-ink" : "border-line"}`} style={{ background: v.cor2 ? `linear-gradient(135deg, ${v.cor1} 50%, ${v.cor2} 50%)` : v.cor1 }} />
                  ))}
                </div>
              )}
              {(escolhida.surface === "chao" || escolhida.surface === "sobre") && <Botao icone={RotateCw} className="!h-9" onClick={() => girar(sel!)}>Girar</Botao>}
              <Botao icone={Trash2} className="!h-9" onClick={() => tirar(sel!)}>Tirar do quarto</Botao>
              <Botao icone={Pencil} className="!h-9" href={`/admin/quarto/${itemEscolhido.id}`}>Abrir no montador</Botao>
            </div>
          )}

          <section aria-label="Quarto" className="flex flex-wrap items-start gap-x-8 gap-y-3 rounded-[14px] border border-line bg-surface p-3.5">
            <Grupo titulo="Chão">
              {PALETA_CHAO.map((c) => <Cor key={c} cor={c} ativa={estado.estilo.chao === c} onClick={() => mudar((e) => (e.estilo.chao === c ? e : { ...e, estilo: { ...e.estilo, chao: c } }))} />)}
            </Grupo>
            <Grupo titulo="Paredes">
              {PALETA_PAREDE.map((c) => <Cor key={c} cor={c} ativa={estado.estilo.parede === c} onClick={() => mudar((e) => (e.estilo.parede === c ? e : { ...e, estilo: { ...e.estilo, parede: c } }))} />)}
            </Grupo>
            <Grupo titulo="Tamanho">
              {TAMANHOS_QUARTO.map((t) => (
                <button key={t} type="button" aria-pressed={estado.w === t} onClick={() => estado.w !== t && mudarTamanho(t)} className={`h-8 rounded-full border px-3 text-[0.78rem] font-semibold ${estado.w === t ? "border-brand bg-brand text-brand-ink" : "border-line text-ink-soft hover:text-ink"}`}>
                  {t} × {t}
                </button>
              ))}
            </Grupo>
            <span className="ml-auto self-center text-[0.8rem] text-ink-soft">{sujo ? <Selo tom="aviso">Alterações não salvas</Selo> : salvoEm ? `Salvo às ${salvoEm}` : "Ctrl+S salva"}</span>
          </section>
        </div>

        {modo === "decorar" && gaveta && <Gaveta moveis={d.moveis} mao={mao} onEscolher={(id) => setMao(mao?.item === id ? null : { item: id, variant: 0, rot: 0 })} onFechar={() => setGaveta(false)} />}
      </div>

      <Confirmar aberto={esvaziar} titulo="Esvaziar o quarto?" texto="Todas as peças saem (Ctrl+Z desfaz enquanto não salvar)." botao="Esvaziar" onConfirmar={() => { setEsvaziar(false); mudar((e) => ({ ...e, pecas: [] })); setSel(null); }} onCancelar={() => setEsvaziar(false)} />
      <Confirmar aberto={bloqueio.state === "blocked"} titulo="Sair sem salvar?" texto="As mudanças do quarto se perdem." botao="Sair" onConfirmar={() => bloqueio.proceed?.()} onCancelar={() => bloqueio.reset?.()} />
    </div>
  );
}

function Grupo({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[0.75rem] font-semibold text-ink-soft">{titulo}</span>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

function Cor({ cor, ativa, onClick }: { cor: string; ativa: boolean; onClick: () => void }) {
  return <button type="button" aria-label={`Cor ${cor}`} aria-pressed={ativa} onClick={onClick} className={`size-8 rounded-full border-2 ${ativa ? "border-ink ring-2 ring-brand/50" : "border-line"}`} style={{ background: cor }} />;
}

/** Gaveta do catálogo: busca e categorias; clicar põe o item na mão. Lateral no computador, faixa embaixo no celular. */
function Gaveta({ moveis, mao, onEscolher, onFechar }: { moveis: Movel[]; mao: Mao | null; onEscolher: (id: number) => void; onFechar: () => void }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const usadas = useMemo(() => new Set(moveis.map((m) => m.category)), [moveis]);
  const lista = moveis.filter((m) => (!cat || (cat === "pequenos" ? m.small : m.category === cat)) && (!q.trim() || m.name.toLowerCase().includes(q.trim().toLowerCase())));
  return (
    <section aria-label="Catálogo" className="flex min-w-0 flex-col gap-2.5 rounded-[14px] border border-line bg-surface p-3 min-[1280px]:max-h-[calc(100dvh-240px)] min-[1280px]:min-h-[520px]">
      <header className="flex items-center justify-between">
        <h2 className="text-[0.8rem] font-bold tracking-[0.08em] text-ink-soft uppercase">Catálogo</h2>
        <button type="button" onClick={onFechar} aria-label="Fechar catálogo" className="grid size-8 place-items-center rounded-full text-ink-soft hover:bg-sunken"><X className="size-4" /></button>
      </header>
      <label className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar móvel" aria-label="Buscar móvel" className="h-9 w-full rounded-full border border-line bg-surface pr-3 pl-8 text-[0.85rem] outline-none focus:border-ink-soft" />
      </label>
      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        <Chip ativo={!cat} onClick={() => setCat("")}>Tudo</Chip>
        {moveis.some((m) => m.small) && <Chip ativo={cat === "pequenos"} onClick={() => setCat("pequenos")}>Pequenos</Chip>}
        {CATEGORIAS_MOVEL.filter((c) => usadas.has(c.id)).map((c) => (
          <Chip key={c.id} ativo={cat === c.id} onClick={() => setCat(c.id)}>{c.rotulo}</Chip>
        ))}
      </div>
      <ul className="flex gap-2 overflow-x-auto pb-1 min-[1280px]:grid min-[1280px]:grid-cols-3 min-[1280px]:overflow-x-visible min-[1280px]:overflow-y-auto">
        {lista.map((m) => {
          const ativo = mao?.item === m.id;
          return (
            <li key={m.id} className="shrink-0">
              <button type="button" title={`${m.name} · ${rotuloCategoria(m.category)}`} aria-pressed={ativo} onClick={() => onEscolher(m.id)} className={`relative grid size-20 place-items-center overflow-hidden rounded-xl border-2 bg-sunken min-[1280px]:size-auto min-[1280px]:aspect-square min-[1280px]:w-full ${ativo ? "border-brand" : "border-line hover:border-brand/40"}`} style={{ backgroundImage: "radial-gradient(circle at 50% 60%, #ffffff 0%, transparent 70%)" }}>
                {m.thumbUrl ? <img src={m.thumbUrl} alt={m.name} loading="lazy" className="size-full object-contain p-1" /> : <span className="px-1 text-center text-[0.65rem] font-semibold">{m.name}</span>}
              </button>
            </li>
          );
        })}
        {!lista.length && <li className="text-[0.8rem] text-ink-soft">Nada com esse filtro.</li>}
      </ul>
    </section>
  );
}

function Chip({ ativo, onClick, children }: { ativo: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={ativo} onClick={onClick} className={`h-8 shrink-0 rounded-full border px-2.5 text-[0.75rem] font-semibold ${ativo ? "border-brand bg-brand text-brand-ink" : "border-line text-ink-soft hover:text-ink"}`}>
      {children}
    </button>
  );
}

function EmCimaDe({ pecas, grade, itens, x, y }: { pecas: PecaLugar[]; grade: Map<number, ItemGrade>; itens: Map<number, Movel>; x: number; y: number }) {
  const b = baseEm(pecas, grade, x, y);
  const nome = b !== null ? itens.get(pecas[b].item)?.name : null;
  return nome ? <span className="ml-2 text-[0.8rem] font-normal text-ink-soft">Em cima de: {nome}</span> : null;
}
