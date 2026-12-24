// Editor de um lugar do painel (quarto de teste e quartos-modelo): palco 3D (por lazy), modos Decorar/Passear, gaveta
// do catálogo, desfazer/refazer, cores e tamanho, dia/tarde/noite, salvar com versão e, no modelo, nome/descrição/status e
// foto do palco. As rotas cuidam do loader e do action ("salvar"). docs/plano-quarto-otaku.md, Tela 4 e entrega 4 (fatia B).
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useBlocker, useFetcher, useSearchParams } from "react-router";
import { ArrowLeft, Check, Coins, ShoppingBag, Loader2, PackageOpen, Crosshair, Eye, Footprints, Hand, Moon, Pencil, Redo2, RotateCcw, RotateCw, Save, Search, Sofa, Sun, Sunset, Trash2, Undo2, X, ZoomIn, ZoomOut } from "lucide-react";
import { Aviso, Botao, Cabecalho, Confirmar, Selo } from "~/components/admin/ui";
import { BotaoPalco, Palco, Sobreposicao } from "~/components/mundo/Palco";
import type { ControleCena } from "~/components/mundo/3d/Cena";
import type { ItemQuarto } from "~/components/mundo/3d/Pecas";
import type { QuartoParaFoto } from "~/components/mundo/3d/FotoQuarto3D";
import type { Mao } from "~/components/mundo/3d/Quarto3D";
import type { ItemVestivel, Look } from "~/lib/mundo/avatar";
import { CATEGORIAS_MOVEL, PALETA_CHAO, PALETA_PAREDE, rotuloCategoria, type Luz } from "~/lib/mundo/categorias";
import { cabe, type ItemGrade } from "~/lib/mundo/grade";
import { filtrarQueCabem, superficiesDe, TAMANHOS_QUARTO, type Estilo, type PecaLugar } from "~/lib/mundo/lugar";
import { baseEm, levarOsDeCima, tirarComOsDeCima } from "~/lib/mundo/tampo";

const Quarto3D = lazy(() => import("~/components/mundo/3d/Quarto3D"));
const FotoQuarto3D = lazy(() => import("~/components/mundo/3d/FotoQuarto3D"));

export type Movel = ItemQuarto & { thumbUrl: string | null; collection: string | null };
/** Móvel à venda na loja do quarto (preço em AP Coins). */
export type MovelDaLoja = Movel & { preco: number; semana?: boolean };
/** Metade do preço (igual ao servidor, loja-quarto.server.ts). */
const valorDeVenda = (preco: number) => (preco > 0 ? Math.max(1, Math.floor(preco / 2)) : 0);
const novoPedido = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID().replace(/-/g, "").slice(0, 24) : `${Date.now()}${Math.random().toString(36).slice(2, 10)}`);

type Resp = { ok: boolean; msg: string; version?: number; conflito?: boolean; loja?: "comprar" | "vender"; item?: number; qtd?: number; saldo?: number };

type Estado = { w: number; d: number; estilo: Estilo; pecas: PecaLugar[]; meta?: MetaEditor };

export type MetaEditor = { name: string; description: string | null; status: "draft" | "active" };

export type DadosEditor = {
  lugar: { id: number; w: number; d: number; walls: string; estilo: Estilo; version: number; pecas: PecaLugar[]; name: string; description: string | null; status: "draft" | "active"; temFoto?: boolean };
  moveis: Movel[];
  escondidos: Movel[];
  vestiveis: ItemVestivel[];
  boneco: { look: Look; version: number };
};

export type PropsEditorLugar = {
  dados: DadosEditor;
  titulo: string;
  desc: string;
  /** Texto da pílula do palco (antes da contagem de peças). */
  pilula: string;
  /** Link de volta acima do título. */
  voltar?: { href: string; rotulo: string };
  /** Botões a mais no cabeçalho (depois de Salvar/Desfazer/Refazer/Esvaziar). */
  acoesExtras?: (estado: { sujo: boolean }) => ReactNode;
  /** Nome, descrição e status (quarto-modelo): editáveis, entram no desfazer e vão junto no salvar. */
  comMeta?: boolean;
  /** Tira a foto do palco depois de salvar (quarto-modelo). */
  fotografar?: boolean;
  /** Modo usuário ("Meu quarto", entrega 5): gaveta só com o que ele tem (`qtd` null = kit inicial, sem limite), pílula de
   * salvar no palco, sem botões de painel, salvar em `acao` (sem id de lugar), abre em Passear. */
  usuario?: { qtd: Record<number, number | null>; acao: string; avisoBoneco?: string | null; fotoAcao?: string; loja?: MovelDaLoja[]; saldo?: number };
};

export function EditorLugar({ dados: d, titulo, desc, pilula, voltar, acoesExtras, comMeta = false, fotografar = false, usuario }: PropsEditorLugar) {
  const [sp] = useSearchParams();
  const walls = useMemo(() => superficiesDe(d.lugar.walls), [d.lugar.walls]);
  const itens = useMemo(() => new Map<number, Movel>([...(usuario?.loja ?? []), ...d.moveis, ...d.escondidos].map((m) => [m.id, m])), [d.moveis, d.escondidos, usuario?.loja]);
  const grade = useMemo(() => new Map<number, ItemGrade>([...itens].map(([id, i]) => [id, i])), [itens]);
  const vestiveis = useMemo(() => new Map<number, ItemVestivel>(d.vestiveis.map((v) => [v.id, v])), [d.vestiveis]);

  const [estado, setEstado] = useState<Estado>({ w: d.lugar.w, d: d.lugar.d, estilo: d.lugar.estilo, pecas: d.lugar.pecas, ...(comMeta ? { meta: { name: d.lugar.name, description: d.lugar.description, status: d.lugar.status } } : {}) });
  const historia = useRef<{ antes: Estado[]; depois: Estado[] }>({ antes: [], depois: [] });
  const [, setRev] = useState(0);
  const [version, setVersion] = useState(d.lugar.version);
  const [sujo, setSujo] = useState(false);
  const [salvoEm, setSalvoEm] = useState<string | null>(null);
  const [modo, setModo] = useState<"decorar" | "passear">(usuario ? "passear" : "decorar");
  const [semAvisoBoneco, setSemAvisoBoneco] = useState(false);
  const [salvouAgora, setSalvouAgora] = useState(false);
  const [sel, setSel] = useState<number | null>(null);
  const [mao, setMao] = useState<Mao | null>(null);
  const [acenar, setAcenar] = useState(0);
  const [seguir, setSeguir] = useState(false);
  const [gaveta, setGaveta] = useState(true);
  const [aviso, setAviso] = useState<string | null>(null);
  const [esvaziar, setEsvaziar] = useState(false);
  const controle = useRef<ControleCena>(null);
  const salvar = useFetcher<Resp>();
  // Foto do quarto do usuário (docs/plano-quarto-otaku.md, passo 99): logo depois de salvar (no máximo uma a cada 12 s; o servidor aceita uma a cada 10 s) fotografa o que foi
  // salvo num palco escondido; ao abrir, se o quarto tem peças e ainda não tem foto, tira uma. Falha vira aviso (2026-12-11: esperar 5 s
  // fazia quem salvava e saía ficar sem foto). Não usa o fluxo `fotografar` dos modelos (ele mexe na câmera e esconde o boneco na tela).
  const enviado = useRef<QuartoParaFoto | null>(null);
  const ultimaFoto = useRef(0);
  const [foto, setFoto] = useState<{ quarto: QuartoParaFoto; n: number } | null>(null);
  const [limpo, setLimpo] = useState(false);
  const [erroFoto, setErroFoto] = useState(false);
  // loja do quarto: cópias e saldo mudam na hora (comprar/vender), sem recarregar a página
  const [qtd, setQtd] = useState<Record<number, number | null>>(usuario?.qtd ?? {});
  const [saldo, setSaldo] = useState(usuario?.saldo ?? 0);
  const lojaF = useFetcher<Resp>();
  const [confirmar, setConfirmar] = useState<{ tipo: "comprar" | "vender"; item: number } | null>(null);

  /** Cópias livres de um item (modo usuário): kit inicial sem limite; o resto, o que tem menos o que já está no quarto. */
  const livres = (id: number): number => {
    if (!usuario) return Infinity;
    const q = qtd[id];
    if (q === null) return Infinity;
    return (q ?? 0) - estado.pecas.filter((p) => p.item === id).length;
  };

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

  /** Meus itens: o kit inicial, o que tenho (inclusive o que acabei de comprar) e o que está no quarto. */
  const meusMoveis = useMemo(() => {
    const noQuarto = new Set(estado.pecas.map((p) => p.item));
    const base = d.moveis.filter((m) => qtd[m.id] === null || (qtd[m.id] ?? 0) > 0 || noQuarto.has(m.id));
    const ids = new Set(base.map((m) => m.id));
    return [...base, ...(usuario?.loja ?? []).filter((l) => !ids.has(l.id) && (qtd[l.id] ?? 0) > 0)];
  }, [d.moveis, usuario?.loja, qtd, estado.pecas]);
  const lugar = { w: estado.w, d: estado.d, walls };
  /** Move ou gira a peça i (a base leva junto o que está em cima). */
  const tentar = (i: number, nova: PecaLugar) => {
    if (!cabe(lugar, estado.pecas, grade, nova, i)) return false;
    mudar((e) => ({ ...e, pecas: levarOsDeCima(e.pecas, grade, i, nova) }));
    return true;
  };

  // sem useCallback: a memória guardava o `livres` de antes da compra e devolvia o móvel recém-comprado
  const colocar = (p: PecaLugar) => {
    if (livres(p.item) <= 0) {
      setMao(null);
      setAviso("Todas as suas cópias desse item já estão no quarto. Guarde uma para pôr de novo.");
      return;
    }
    mudar((e) => ({ ...e, pecas: [...e.pecas, p] }));
    setSel(estado.pecas.length);
    setMao(null);
  };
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

  useEffect(() => {
    const r = lojaF.data;
    if (lojaF.state !== "idle" || !r?.loja) return;
    if (r.ok && r.item !== undefined && r.qtd !== undefined) {
      setQtd((q) => ({ ...q, [r.item!]: r.qtd! }));
      if (r.saldo !== undefined) setSaldo(r.saldo);
    }
    setAviso(r.msg);
  }, [lojaF.state, lojaF.data]);
  const pedirLoja = (tipo: "comprar" | "vender", item: number) => {
    const m = usuario?.loja?.find((l) => l.id === item);
    if (!usuario || !m) return;
    if (tipo === "vender" && mao?.item === item && livres(item) <= 1) setMao(null);
    lojaF.submit({ intent: tipo, item: String(item), pedido: novoPedido(), preco: String(m.preco) }, { method: "post", action: usuario.acao });
  };

  // quarto com peças e sem foto (salvo antes de a foto sair): tira uma ao abrir
  useEffect(() => {
    if (!usuario?.fotoAcao || d.lugar.temFoto !== false || !d.lugar.pecas.length) return;
    ultimaFoto.current = Date.now();
    setFoto({ quarto: { w: d.lugar.w, d: d.lugar.d, walls: d.lugar.walls, estilo: d.lugar.estilo, pecas: d.lugar.pecas }, n: 1 });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ?item=ID: abre em Decorar com o item na mão
  useEffect(() => {
    if (usuario) return;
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
    if (usuario) {
      setSalvouAgora(true);
      const t = setTimeout(() => setSalvouAgora(false), 2000);
      let t2: ReturnType<typeof setTimeout> | undefined;
      if (usuario.fotoAcao && enviado.current) {
        const quarto = enviado.current;
        const espera = Math.max(300, ultimaFoto.current + 12000 - Date.now());
        t2 = setTimeout(() => {
          ultimaFoto.current = Date.now();
          setFoto((f) => ({ quarto, n: (f?.n ?? 0) + 1 }));
        }, espera);
      }
      return () => {
        clearTimeout(t);
        if (t2) clearTimeout(t2); // um novo salvar agenda a sua própria foto
      };
    }
    if (!fotografar) return;
    let vivo = true;
    const tirar = async () => {
      setLimpo(true);
      setSel(null);
      await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
      controle.current?.centralizar();
      await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
      const png = controle.current?.foto();
      if (vivo) setLimpo(false);
      if (!png) return;
      try {
        const blob = await (await fetch(png)).blob();
        const fd = new FormData();
        fd.set("arquivo", blob, `lugar-${d.lugar.id}.png`);
        fd.set("tipo", "lugar");
        fd.set("id", String(d.lugar.id));
        const resp = await fetch("/admin/quarto/imagem", { method: "POST", body: fd });
        if (vivo) setErroFoto(!resp.ok);
      } catch {
        if (vivo) setErroFoto(true);
      }
    };
    void tirar();
    return () => {
      vivo = false;
    };
  }, [salvar.state, salvar.data]); // eslint-disable-line react-hooks/exhaustive-deps

  const enviar = () => {
    if (salvar.state !== "idle") return;
    const { meta, ...layout } = estado;
    if (usuario) {
      enviado.current = { w: layout.w, d: layout.d, walls: d.lugar.walls, estilo: layout.estilo, pecas: layout.pecas };
      salvar.submit({ intent: "salvar", version: String(version), layout: JSON.stringify(layout) }, { method: "post", action: usuario.acao });
      return;
    }
    salvar.submit({ intent: "salvar", lugar: String(d.lugar.id), version: String(version), layout: JSON.stringify(layout), ...(meta ? { meta: JSON.stringify(meta) } : {}) }, { method: "post" });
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

  const avisos = (
    <>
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
      {erroFoto && <Aviso tom="aviso">Salvo, mas a foto do quarto não foi enviada. Salve de novo para tentar outra vez.</Aviso>}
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
    </>
  );

  const escolhida = sel !== null ? estado.pecas[sel] : null;
  const itemEscolhido = escolhida ? itens.get(escolhida.item) : undefined;
  const luz = estado.estilo.luz;

  return (
    <div className="flex flex-col gap-4">
      {!usuario && voltar && (
        <Link to={voltar.href} className="inline-flex items-center gap-1 self-start text-[0.85rem] font-semibold text-ink-soft hover:text-ink">
          <ArrowLeft className="size-4" aria-hidden /> {voltar.rotulo}
        </Link>
      )}
      {!usuario && <Cabecalho
        titulo={titulo}
        desc={desc}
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
            {acoesExtras?.({ sujo })}
          </>
        }
      />}
      {!usuario && (
        <div className="lg:hidden">
          <Aviso tom="info">O montador foi feito para o computador. No celular dá para olhar e salvar, mas posicionar peças é difícil.</Aviso>
        </div>
      )}
      {!usuario && avisos}
      {!usuario && !d.moveis.length && (
        <Aviso tom="info">
          Ainda não há móveis no catálogo. <Link to="/admin/quarto" className="font-semibold underline">Importe o kit de móveis</Link> para decorar.
        </Aviso>
      )}

      <div className={`grid grid-cols-1 gap-4 ${modo === "decorar" && gaveta ? "lg:grid-cols-[minmax(0,1fr)_340px] min-[1440px]:grid-cols-[minmax(0,1fr)_420px]" : ""}`}>
        <div className="flex min-w-0 flex-col gap-2">
          <Palco
            noite={luz === "noite"}
            className={usuario ? "h-[64dvh] min-h-[380px] lg:h-[calc(100dvh-260px)] lg:min-h-[560px]" : "h-[60dvh] min-h-[360px] lg:h-[calc(100dvh-240px)] lg:min-h-[520px]"}
            sobre={
              <>
                <Sobreposicao className="top-3 left-3 max-w-[calc(100%-9.5rem)] overflow-hidden !px-3 text-[0.78rem] font-semibold whitespace-nowrap">
                  {estado.meta?.name ?? pilula} · {estado.pecas.length} {estado.pecas.length === 1 ? "peça" : "peças"}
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
                  {/* no celular o zoom é com dois dedos */}
                  <span className="hidden items-center gap-1 sm:flex">
                  <BotaoPalco rotulo="Aproximar (+)" onClick={() => controle.current?.zoom(1.2)}><ZoomIn className="size-4" /></BotaoPalco>
                  <BotaoPalco rotulo="Afastar (−)" onClick={() => controle.current?.zoom(1 / 1.2)}><ZoomOut className="size-4" /></BotaoPalco>
                  </span>
                  <span className="max-[359px]:hidden"><BotaoPalco rotulo="Centralizar (0)" onClick={() => controle.current?.centralizar()}><Crosshair className="size-4" /></BotaoPalco></span>
                  <BotaoPalco rotulo="Visão de cima (T)" onClick={() => controle.current?.deCima()}><Eye className="size-4" /></BotaoPalco>
                  <BotaoPalco rotulo="Seguir o boneco (F)" ativo={seguir} onClick={() => setSeguir((s) => !s)}><Footprints className="size-4" /></BotaoPalco>
                  {modo === "passear" && <BotaoPalco rotulo="Acenar" onClick={() => setAcenar((n) => n + 1)}><Hand className="size-4" /></BotaoPalco>}
                </Sobreposicao>
                {modo === "decorar" && !gaveta && (
                  <Sobreposicao className="right-14 bottom-3">
                    <button type="button" onClick={() => setGaveta(true)} className="h-8 rounded-full px-3 text-[0.78rem] font-semibold text-white/85 hover:bg-white/10">{usuario ? "Meus itens" : "Catálogo"}</button>
                  </Sobreposicao>
                )}
                {usuario && (modo === "decorar" || sujo || salvouAgora) && (
                  <Sobreposicao className="bottom-14 left-1/2 -translate-x-1/2 sm:bottom-3">
                    <BotaoPalco rotulo="Desfazer (Ctrl+Z)" onClick={desfazer}><Undo2 className="size-4" /></BotaoPalco>
                    <BotaoPalco rotulo="Refazer (Ctrl+Shift+Z)" onClick={refazer}><Redo2 className="size-4" /></BotaoPalco>
                    {sujo && <span className="px-1 text-[0.78rem] whitespace-nowrap">Mudanças não salvas</span>}
                    {salvouAgora && !sujo ? (
                      <span className="inline-flex h-8 items-center gap-1 px-3 text-[0.8rem] font-bold text-[#8ff0bf]"><Check className="size-4" aria-hidden /> Salvo</span>
                    ) : (
                      <button type="button" onClick={enviar} disabled={!sujo || salvar.state !== "idle"} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-brand px-4 text-[0.8rem] font-bold text-white disabled:opacity-50">
                        {salvar.state !== "idle" && <Loader2 className="size-3.5 animate-spin" aria-hidden />} Salvar
                      </button>
                    )}
                  </Sobreposicao>
                )}
                {usuario?.avisoBoneco && !semAvisoBoneco && (
                  <Sobreposicao className="top-[6.6rem] left-1/2 w-max max-w-[calc(100%-1.5rem)] -translate-x-1/2 !px-3 text-[0.78rem] sm:top-14">
                    <span>Seu boneco está com o visual padrão.</span>
                    <Link to={usuario.avisoBoneco} className="py-1 font-semibold whitespace-nowrap underline">Montar meu avatar</Link>
                    <button type="button" aria-label="Fechar" onClick={() => setSemAvisoBoneco(true)} className="grid size-7 shrink-0 place-items-center rounded-full hover:bg-white/10"><X className="size-3.5" /></button>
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
              foto={fotografar}
              limpo={limpo}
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
              {usuario ? (
                <Botao icone={PackageOpen} className="!h-9" onClick={() => tirar(sel!)}>Guardar</Botao>
              ) : (
                <>
                  <Botao icone={Trash2} className="!h-9" onClick={() => tirar(sel!)}>Tirar do quarto</Botao>
                  <Botao icone={Pencil} className="!h-9" href={`/admin/quarto/${itemEscolhido.id}`}>Abrir no montador</Botao>
                </>
              )}
            </div>
          )}

          <section aria-label="Quarto" className={`flex flex-wrap items-start gap-x-8 gap-y-3 border border-line bg-surface ${usuario ? "rounded-2xl p-4" : "rounded-[14px] p-3.5"}`}>
            {usuario && <h2 className="w-full text-[0.8rem] font-bold tracking-[0.08em] text-ink-soft uppercase">Estilo do quarto</h2>}
            {estado.meta && (
              <CamposModelo meta={estado.meta} onChange={(m) => mudar((e) => ({ ...e, meta: { ...e.meta!, ...m } }))} />
            )}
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
            {!usuario && <span className="ml-auto self-center text-[0.8rem] text-ink-soft">{sujo ? <Selo tom="aviso">Alterações não salvas</Selo> : salvoEm ? `Salvo às ${salvoEm}` : "Ctrl+S salva"}</span>}
          </section>
        </div>

        {modo === "decorar" && gaveta && (
          <Gaveta
            moveis={usuario ? meusMoveis : d.moveis}
            mao={mao}
            loja={usuario?.loja}
            saldo={saldo}
            qtd={qtd}
            ocupado={lojaF.state !== "idle"}
            onLoja={(tipo, item) => setConfirmar({ tipo, item })}
            titulo={usuario ? "Meus itens" : "Catálogo"}
            livres={usuario ? livres : undefined}
            onEscolher={(id) => setMao(mao?.item === id ? null : livres(id) > 0 ? { item: id, variant: 0, rot: 0 } : mao)}
            onFechar={() => setGaveta(false)}
          />
        )}
      </div>

      {usuario && avisos}
      {usuario?.fotoAcao && foto && (
        <Suspense fallback={null}>
          <FotoQuarto3D
            key={foto.n}
            quarto={foto.quarto}
            itens={itens}
            onFoto={async (png) => {
              try {
                const blob = await (await fetch(png)).blob();
                const fd = new FormData();
                fd.set("arquivo", blob, "quarto.png");
                const r = await fetch(usuario.fotoAcao!, { method: "POST", body: fd, credentials: "same-origin" });
                if (!r.ok && r.status !== 429) {
                  console.warn("[quarto] foto não enviada", r.status);
                  setErroFoto(true);
                } else setErroFoto(false);
              } catch {
                console.warn("[quarto] foto não enviada");
                setErroFoto(true);
              }
            }}
            onFim={() => setFoto(null)}
          />
        </Suspense>
      )}
      {confirmar && (() => {
        const m = usuario?.loja?.find((l) => l.id === confirmar.item);
        if (!m) return null;
        const compra = confirmar.tipo === "comprar";
        return (
          <Confirmar
            aberto
            tom="primario"
            titulo={compra ? `Comprar ${m.name}?` : `Vender 1 ${m.name}?`}
            texto={compra ? `Custa ${m.preco} AP Coins. Seu saldo: ${saldo} AP. A cópia vai para Meus itens.` : `Você recebe ${valorDeVenda(m.preco)} AP Coins (metade do preço). Só sai uma cópia que está fora do quarto.`}
            botao={compra ? `Comprar por ${m.preco} AP` : `Vender por ${valorDeVenda(m.preco)} AP`}
            onConfirmar={() => {
              pedirLoja(confirmar.tipo, confirmar.item);
              setConfirmar(null);
            }}
            onCancelar={() => setConfirmar(null)}
          />
        );
      })()}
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

const FUNDO_ITEM = { backgroundImage: "radial-gradient(circle at 50% 60%, #ffffff 0%, transparent 70%)" };

/** Gaveta do catálogo: busca e categorias; clicar põe o item na mão. Lateral no computador, grade embaixo em telas menores. */
type PropsGaveta = {
  moveis: Movel[];
  mao: Mao | null;
  titulo: string;
  livres?: (id: number) => number;
  onEscolher: (id: number) => void;
  onFechar: () => void;
  /** Loja do quarto (modo usuário): aba "Loja", comprar e vender (com confirmação no editor). */
  loja?: MovelDaLoja[];
  saldo?: number;
  qtd?: Record<number, number | null>;
  ocupado?: boolean;
  onLoja?: (tipo: "comprar" | "vender", item: number) => void;
};

function Gaveta({ moveis, mao, titulo, livres, onEscolher, onFechar, loja, saldo = 0, qtd = {}, ocupado = false, onLoja }: PropsGaveta) {
  const [aba, setAba] = useState<"meus" | "loja">("meus");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [escolhaLoja, setEscolhaLoja] = useState<number | null>(null);
  const naLoja = aba === "loja" && Boolean(loja);
  const fonte: Movel[] = naLoja ? (loja ?? []) : moveis;
  const usadas = useMemo(() => new Set(fonte.map((m) => m.category)), [fonte]);
  const lista = fonte.filter((m) => (!cat || (cat === "pequenos" ? m.small : m.category === cat)) && (!q.trim() || m.name.toLowerCase().includes(q.trim().toLowerCase())));
  const precoDe = new Map((loja ?? []).map((l) => [l.id, l.preco]));
  const daSemana = new Set((loja ?? []).filter((l) => l.semana).map((l) => l.id));
  const naMao = mao ? moveis.find((m) => m.id === mao.item) : undefined;
  const vendivel = naMao && precoDe.has(naMao.id) && typeof qtd[naMao.id] === "number";
  const escolhido = naLoja && escolhaLoja !== null ? loja?.find((l) => l.id === escolhaLoja) : undefined;
  return (
    <section aria-label={titulo} className={`flex min-w-0 flex-col gap-2.5 border border-line bg-surface p-3 lg:max-h-[calc(100dvh-240px)] lg:min-h-[560px] ${livres ? "rounded-2xl" : "rounded-[14px]"}`}>
      <header className="flex items-center justify-between gap-2">
        {loja ? (
          <div role="tablist" aria-label="Itens do quarto" className="flex rounded-full bg-sunken p-0.5">
            {([["meus", titulo, Sofa], ["loja", "Loja", ShoppingBag]] as const).map(([id, rot, Ic]) => (
              <button key={id} type="button" role="tab" aria-selected={aba === id} onClick={() => { setAba(id); setCat(""); }} className={`flex h-8 items-center gap-1 rounded-full px-2.5 text-[0.76rem] font-bold whitespace-nowrap ${aba === id ? "bg-surface text-ink shadow-sm" : "text-ink-soft hover:text-ink"}`}>
                <Ic className="size-3.5" aria-hidden /> {rot}
              </button>
            ))}
          </div>
        ) : (
          <h2 className="text-[0.8rem] font-bold tracking-[0.08em] text-ink-soft uppercase">
            {titulo} <span className="tabular-nums opacity-70">{moveis.length}</span>
          </h2>
        )}
        <div className="flex items-center gap-1">
          {loja && <span title="Seu saldo de AP Coins" className="flex h-7 items-center gap-1 rounded-full bg-coin-soft px-2.5 text-[0.75rem] font-bold text-coin tabular-nums"><Coins className="size-3.5" aria-hidden />{saldo}</span>}
          <button type="button" onClick={onFechar} aria-label={`Fechar ${titulo.toLowerCase()}`} className="grid size-8 place-items-center rounded-full text-ink-soft hover:bg-sunken"><X className="size-4" /></button>
        </div>
      </header>
      <label className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar móvel" aria-label="Buscar móvel" className="h-9 w-full rounded-full border border-line bg-surface pr-3 pl-8 text-[0.85rem] outline-none focus:border-ink-soft" />
      </label>
      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        <Chip ativo={!cat} onClick={() => setCat("")}>Tudo</Chip>
        {fonte.some((m) => m.small) && <Chip ativo={cat === "pequenos"} onClick={() => setCat("pequenos")}>Pequenos</Chip>}
        {CATEGORIAS_MOVEL.filter((c) => usadas.has(c.id)).map((c) => (
          <Chip key={c.id} ativo={cat === c.id} onClick={() => setCat(c.id)}>{c.rotulo}</Chip>
        ))}
      </div>
      <ul className="grid max-h-[460px] grid-cols-2 content-start gap-2.5 overflow-y-auto pr-0.5 sm:grid-cols-4 lg:max-h-none lg:min-h-0 lg:flex-1 lg:grid-cols-2 min-[1440px]:grid-cols-3">
        {lista.map((m) => {
          if (naLoja) {
            const preco = precoDe.get(m.id) ?? 0;
            const tenho = qtd[m.id] ?? 0;
            const ativo = escolhaLoja === m.id;
            return (
              <li key={m.id} className="min-w-0">
                <button type="button" title={`${m.name} · ${preco} AP Coins`} aria-pressed={ativo} onClick={() => setEscolhaLoja(ativo ? null : m.id)} className={`flex w-full flex-col overflow-hidden rounded-xl border-2 bg-surface text-left ${ativo ? "border-coin" : "border-line hover:border-coin/50"}`}>
                  <span className="relative grid aspect-square w-full place-items-center bg-sunken" style={FUNDO_ITEM}>
                    {m.thumbUrl ? <img src={m.thumbUrl} alt="" loading="lazy" className="size-full object-contain p-1.5" /> : <span className="px-1 text-center text-[0.7rem] font-semibold">{m.name}</span>}
                    {daSemana.has(m.id) && <span className="absolute top-1 left-1 rounded-full bg-warn-soft px-1.5 text-[0.7rem] font-bold text-warn">Semana</span>}
                    {tenho ? <span className="absolute top-1 right-1 rounded-full bg-ok px-1.5 text-[0.7rem] font-bold text-white tabular-nums">tem ×{tenho}</span> : null}
                  </span>
                  <span className="flex flex-col gap-0.5 border-t border-line px-2 py-1.5">
                    <span className="truncate text-[0.75rem] font-semibold text-ink-soft">{m.name}</span>
                    <span className="flex items-center gap-1 text-[0.95rem] leading-tight font-extrabold text-ink tabular-nums">
                      <Coins className="size-4 shrink-0 text-coin" aria-hidden />
                      {preco} <span className="text-[0.7rem] font-bold text-ink-soft">AP</span>
                    </span>
                  </span>
                </button>
              </li>
            );
          }
          const ativo = mao?.item === m.id;
          const n = livres ? livres(m.id) : Infinity;
          const esgotado = n <= 0 && !ativo;
          return (
            <li key={m.id} className="min-w-0">
              <button type="button" title={esgotado ? "Todas as suas cópias já estão no quarto. Guarde uma para mover." : `${m.name} · ${rotuloCategoria(m.category)}`} aria-pressed={ativo} aria-disabled={esgotado || undefined} onClick={() => !esgotado && onEscolher(m.id)} className={`relative grid aspect-square w-full place-items-center overflow-hidden rounded-xl border-2 bg-sunken ${ativo ? "border-brand" : "border-line hover:border-brand/40"} ${esgotado ? "cursor-not-allowed opacity-45" : ""}`} style={FUNDO_ITEM}>
                {m.thumbUrl ? <img src={m.thumbUrl} alt={m.name} loading="lazy" className="size-full object-contain p-1" /> : <span className="px-1 text-center text-[0.7rem] font-semibold">{m.name}</span>}
                {Number.isFinite(n) && <span className="absolute top-1 right-1 rounded-full bg-ink/75 px-1.5 text-[0.7rem] font-bold text-surface tabular-nums">{n > 0 ? `×${n}` : "no quarto"}</span>}
              </button>
            </li>
          );
        })}
        {!lista.length && <li className="col-span-full text-[0.8rem] text-ink-soft">{fonte.length ? "Nada com esse filtro." : naLoja ? "Nenhum móvel à venda agora." : "Seus itens aparecem aqui."}</li>}
      </ul>
      {naLoja && escolhido && (
        <div className="mt-auto flex flex-col gap-2 rounded-xl border border-coin/40 bg-coin-soft/40 p-2.5">
          <p className="text-[0.85rem] font-bold">{escolhido.name}</p>
          <p className="text-[0.75rem] text-ink-soft">{rotuloCategoria(escolhido.category)} · você tem {qtd[escolhido.id] ?? 0}</p>
          <button type="button" disabled={ocupado || saldo < escolhido.preco} onClick={() => onLoja?.("comprar", escolhido.id)} className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-gradient-brand px-4 text-[0.82rem] font-bold text-white shadow-glow disabled:opacity-50">
            {ocupado ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Coins className="size-4" aria-hidden />}
            {saldo < escolhido.preco ? `Faltam ${escolhido.preco - saldo} AP` : `Comprar por ${escolhido.preco} AP`}
          </button>
        </div>
      )}
      {naLoja && !escolhido && <p className="mt-auto text-[0.75rem] text-ink-soft">Toque num móvel para ver e comprar. Missões e check-in rendem AP Coins. O kit inicial é grátis e fica em {titulo}.</p>}
      {!naLoja && vendivel && naMao && (
        <div className="mt-auto flex items-center justify-between gap-2 rounded-xl border border-line bg-sunken p-2.5">
          <span className="min-w-0 truncate text-[0.78rem]"><b>{naMao.name}</b> · {livres ? Math.max(0, livres(naMao.id)) : 0} fora do quarto</span>
          <button type="button" disabled={ocupado || !livres || livres(naMao.id) < 1} onClick={() => onLoja?.("vender", naMao.id)} className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-line px-3 text-[0.75rem] font-bold hover:bg-surface disabled:opacity-50">
            <Coins className="size-3.5 text-coin" aria-hidden /> Vender por {valorDeVenda(precoDe.get(naMao.id) ?? 0)}
          </button>
        </div>
      )}
      {!naLoja && !vendivel && livres && <p className="mt-auto text-[0.75rem] text-ink-soft">{loja ? "Mais móveis na aba Loja, com AP Coins." : "Itens novos chegam com a loja, em breve."}</p>}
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

/** Nome, descrição e status do quarto-modelo (cartão "Quarto"). */
function CamposModelo({ meta, onChange }: { meta: MetaEditor; onChange: (m: Partial<MetaEditor>) => void }) {
  return (
    <div className="flex w-full flex-col gap-2 border-b border-line pb-3">
      <span className="text-[0.75rem] font-semibold text-ink-soft">Modelo</span>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto]">
        <input value={meta.name} maxLength={60} onChange={(e) => onChange({ name: e.target.value })} aria-label="Nome do quarto-modelo" placeholder="Nome" className="h-9 min-w-0 rounded-lg border border-line bg-surface px-2.5 text-[0.85rem] outline-none focus:border-ink-soft" />
        <input value={meta.description ?? ""} maxLength={200} onChange={(e) => onChange({ description: e.target.value || null })} aria-label="Descrição" placeholder="Ex.: quarto de estudante com kotatsu" className="h-9 min-w-0 rounded-lg border border-line bg-surface px-2.5 text-[0.85rem] outline-none focus:border-ink-soft" />
        <div className="inline-flex rounded-full border border-line p-0.5" role="group" aria-label="Status">
          {(["draft", "active"] as const).map((s) => (
            <button key={s} type="button" aria-pressed={meta.status === s} onClick={() => meta.status !== s && onChange({ status: s })} className={`h-8 rounded-full px-3 text-[0.78rem] font-semibold ${meta.status === s ? "bg-ink text-surface" : "text-ink-soft hover:text-ink"}`}>
              {s === "draft" ? "Rascunho" : "Pronto"}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

