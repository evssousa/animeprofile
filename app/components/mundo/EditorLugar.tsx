// Editor de um lugar do painel (quarto de teste e quartos-modelo): palco 3D (por lazy), modos Decorar/Passear, gaveta
// do catálogo, desfazer/refazer, cores e tamanho, dia/tarde/noite, salvar com versão e, no modelo, nome/descrição/status e
// foto do palco. As rotas cuidam do loader e do action ("salvar"). docs/plano-quarto-otaku.md, Tela 4 e entrega 4 (fatia B).
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useBlocker, useFetcher, useSearchParams } from "react-router";
import { ArrowLeft, Check, Coins, Loader2, PackageOpen, Palette, Crosshair, Eye, Footprints, Hand, Moon, Pencil, Redo2, RotateCcw, RotateCw, Save, Search, Sofa, Sun, Sunset, Trash2, Undo2, X, ZoomIn, ZoomOut } from "lucide-react";
import { Aviso, Botao, Cabecalho, Confirmar, Selo } from "~/components/admin/ui";
import { BotaoCheia, BotaoPalco, OpcaoPalco, Palco, Sobreposicao } from "~/components/mundo/Palco";
import { Acao, BarraDaPeca } from "~/components/mundo/usuario/BarraDaPeca";
import { GavetaQuarto, type AbaGaveta } from "~/components/mundo/usuario/GavetaQuarto";
import type { LojaDeEstilos } from "~/components/mundo/usuario/GavetaEstilos";
import type { ControleCena } from "~/components/mundo/3d/Cena";
import type { ItemQuarto } from "~/components/mundo/3d/Pecas";
import type { QuartoParaFoto } from "~/components/mundo/3d/FotoQuarto3D";
import type { Mao } from "~/components/mundo/3d/Quarto3D";
import type { ItemVestivel, Look } from "~/lib/mundo/avatar";
import { CATEGORIAS_MOVEL, PALETA_CHAO, PALETA_PAREDE, rotuloCategoria, type Luz } from "~/lib/mundo/categorias";
import { codigosUsados, produtoEstilo } from "~/lib/mundo/estilos";
import { cabe, type ItemGrade } from "~/lib/mundo/grade";
import { filtrarQueCabem, superficiesDe, TAMANHOS_QUARTO, type Estilo, type PecaLugar } from "~/lib/mundo/lugar";
import { baseEm, levarOsDeCima, tirarComOsDeCima } from "~/lib/mundo/tampo";

const Quarto3D = lazy(() => import("~/components/mundo/3d/Quarto3D"));
const FotoQuarto3D = lazy(() => import("~/components/mundo/3d/FotoQuarto3D"));

export type Movel = ItemQuarto & { thumbUrl: string | null; collection: string | null };
/** À venda na loja do quarto (preço em AP Coins). `epoca`: coleção aberta agora e até que dia ("até 06/01"). */
export type AVenda = { preco: number; semana?: boolean; epoca?: { id: string; nome: string; ate: string } };
export type MovelDaLoja = Movel & AVenda;
/** Metade do preço (igual ao servidor, loja-quarto.server.ts). */
const valorDeVenda = (preco: number) => (preco > 0 ? Math.max(1, Math.floor(preco / 2)) : 0);
const novoPedido = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID().replace(/-/g, "").slice(0, 24) : `${Date.now()}${Math.random().toString(36).slice(2, 10)}`);

type Resp = { ok: boolean; msg: string; version?: number; conflito?: boolean; loja?: "comprar" | "vender" | "estilo" | "conjunto"; item?: number; qtd?: number; saldo?: number; estilos?: string[]; qtds?: Record<number, number> };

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
   * salvar no palco, sem botões de painel, salvar em `acao` (sem id de lugar), abre em Decorar. */
  usuario?: { qtd: Record<number, number | null>; acao: string; avisoBoneco?: string | null; fotoAcao?: string; loja?: MovelDaLoja[]; saldo?: number; /** Estilos comprados e o que está à venda; ausentes na prévia do painel. */ estilos?: string[]; lojaEstilos?: LojaDeEstilos };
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
  const [modo, setModo] = useState<"decorar" | "passear">("decorar");
  const [abaGaveta, setAbaGaveta] = useState<AbaGaveta>(usuario?.loja && sp.get("aba") === "loja" ? "loja" : usuario && sp.get("aba") === "quarto" ? "quarto" : "meus");
  /** Móvel da loja sendo visto (barra com o preço e Comprar). */
  const [vendo, setVendo] = useState<number | null>(null);
  const [pintando, setPintando] = useState(false);
  const [semAvisoBoneco, setSemAvisoBoneco] = useState(false);
  const [salvouAgora, setSalvouAgora] = useState(false);
  const [sel, setSel] = useState<number | null>(null);
  const [mao, setMao] = useState<Mao | null>(null);
  const [acenar, setAcenar] = useState(0);
  const [seguir, setSeguir] = useState(false);
  const [gaveta, setGaveta] = useState(true);
  const [aviso, setAviso] = useState<string | null>(null);
  const [avisoBom, setAvisoBom] = useState(false);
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
  // estilos do quarto: os comprados e os que já estavam salvos nele (nada do que a pessoa usa é tirado)
  const [estilosMeus, setEstilosMeus] = useState(() => new Set([...(usuario?.estilos ?? []), ...codigosUsados(d.lugar.estilo, d.lugar.w)]));
  /** Estilo mostrado no palco sem ter comprado: não entra no quarto nem no desfazer. */
  const [prova, setProva] = useState<{ codigo: string; muda: Partial<Estilo>; lado?: number } | null>(null);
  const [conjunto, setConjunto] = useState<string | null>(null);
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
      setAvisoBom(false);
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
    if (r.junto) setAvisoBom(false), setAviso(`${r.junto === 1 ? "Saiu também 1 item que estava" : `Saíram também ${r.junto} itens que estavam`} em cima (Ctrl+Z desfaz).`);
  };
  const girar = (i: number) => {
    const p = estado.pecas[i];
    const it = itens.get(p.item);
    if (!it || (p.surface !== "chao" && p.surface !== "sobre")) return;
    for (const r of [1, 2, 3]) if (tentar(i, { ...p, rot: (p.rot + r) % 4 })) return;
    setAvisoBom(false);
    setAviso("Não há espaço para girar esta peça aqui.");
  };

  const mudarTamanho = (t: number) => {
    const { ficam, fora } = filtrarQueCabem({ ...lugar, w: t, d: t }, estado.pecas, grade);
    mudar((e) => ({ ...e, w: t, d: t, pecas: ficam }));
    setSel(null);
    setAvisoBom(false);
    setAviso(fora ? `${fora === 1 ? "1 peça saiu" : `${fora} peças saíram`} do quarto por falta de espaço (Ctrl+Z desfaz).` : null);
  };

  const usarEstilo = (muda: Partial<Estilo>, lado?: number) => {
    if (lado && lado !== estado.w) mudarTamanho(lado);
    if (Object.keys(muda).length) mudar((e) => ({ ...e, estilo: { ...e.estilo, ...muda } }));
  };
  const escolherEstilo = (codigo: string, muda: Partial<Estilo>, lado?: number) => {
    setMao(null);
    setSel(null);
    setAviso(null);
    if (!produtoEstilo(codigo)?.preco || estilosMeus.has(codigo)) {
      setProva(null);
      usarEstilo(muda, lado);
    } else setProva(prova?.codigo === codigo ? null : { codigo, muda, lado });
  };
  const comprarEstilo = (intent: "estilo" | "conjunto", codigo: string, preco: number) =>
    usuario && lojaF.submit({ intent, codigo, pedido: novoPedido(), preco: String(preco) }, { method: "post", action: usuario.acao });

  useEffect(() => {
    const r = lojaF.data;
    if (lojaF.state !== "idle" || !r?.loja) return;
    if (r.ok && r.item !== undefined && r.qtd !== undefined) {
      setQtd((q) => ({ ...q, [r.item!]: r.qtd! }));
      if (r.saldo !== undefined) setSaldo(r.saldo);
      if (r.loja === "comprar") {
        // comprou: já fica na mão, é só tocar no quarto
        setVendo(null);
        setSel(null);
        setModo("decorar");
        setMao({ item: r.item, variant: 0, rot: 0 });
      }
    }
    if (r.ok && r.estilos) {
      const novos = r.estilos;
      setEstilosMeus((x) => new Set([...x, ...novos]));
      if (r.saldo !== undefined) setSaldo(r.saldo);
      if (r.qtds) setQtd((q) => ({ ...q, ...r.qtds }));
      if (prova && (r.loja === "conjunto" || novos.includes(prova.codigo))) usarEstilo(prova.muda, prova.lado);
      setProva(null);
      setConjunto(null);
      if (r.loja === "conjunto") setAbaGaveta("meus");
    }
    setAviso(r.msg);
    setAvisoBom(r.ok);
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

  // ?item=ID: abre com o item na mão (painel) ou à vista na loja (usuário)
  useEffect(() => {
    const id = Number(sp.get("item"));
    if (usuario) {
      if (usuario.loja?.some((l) => l.id === id)) setVendo(id);
      return;
    }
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
        <Aviso tom={avisoBom ? "ok" : "aviso"}>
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
  useEffect(() => setPintando(false), [sel]);

  if (usuario) {
    const naMao = mao ? itens.get(mao.item) : undefined;
    const visto = vendo !== null ? usuario.loja?.find((l) => l.id === vendo) : undefined;
    const precoNaMao = naMao && typeof qtd[naMao.id] === "number" ? usuario.loja?.find((l) => l.id === naMao.id)?.preco : undefined;
    const pegar = (id: number) => {
      setVendo(null);
      setProva(null);
      setSel(null);
      setMao(mao?.item === id ? null : livres(id) > 0 ? { item: id, variant: 0, rot: 0 } : mao);
    };
    const pecaNoQuarto = escolhida && itemEscolhido && modo === "decorar" ? { peca: escolhida, item: itemEscolhido } : null;
    const produto = prova && !conjunto ? produtoEstilo(prova.codigo) : null;
    const estiloVisto = prova ? { ...estado.estilo, ...prova.muda } : estado.estilo;
    const conjuntoAberto = usuario.lojaEstilos?.conjuntos.find((c) => c.id === conjunto);
    const comBarra = Boolean((naMao && mao) || visto || produto || pecaNoQuarto);
    const Luz = luz === "noite" ? Moon : luz === "tarde" ? Sunset : Sun;
    const proximaLuz: Luz = luz === "dia" ? "tarde" : luz === "tarde" ? "noite" : "dia";
    return (
      <>
        <div className={`flex grid-cols-1 flex-col gap-4 lg:grid lg:items-start lg:gap-6.5 ${modo === "decorar" ? "lg:grid-cols-[minmax(0,1fr)_372px]" : "lg:grid-cols-1"}`}>
          <Palco
            claro
            noite={luz === "noite"}
            className="!sticky top-[var(--altura-topo)] z-[5] h-[46dvh] min-h-[320px] transition-[top] topo-oculto:max-lg:top-0 lg:top-[calc(var(--altura-topo)+16px)] lg:h-[calc(100dvh-var(--altura-topo)-48px)] lg:max-h-[720px] lg:min-h-[480px]"
            sobre={
              <>
                <Sobreposicao className="top-3 left-3 lg:top-4.5 lg:left-4.5">
                  <OpcaoPalco ativo={modo === "decorar"} onClick={() => setModo("decorar")}><Sofa className="size-4" aria-hidden />Decorar</OpcaoPalco>
                  <OpcaoPalco ativo={modo === "passear"} onClick={() => { setModo("passear"); setMao(null); setSel(null); setVendo(null); setProva(null); setConjunto(null); }}><Footprints className="size-4" aria-hidden />Passear</OpcaoPalco>
                </Sobreposicao>
                <Sobreposicao className="top-3 right-3 lg:top-4.5 lg:right-4.5">
                  {modo === "decorar" ? (
                    <>
                      <BotaoPalco rotulo="Desfazer (Ctrl+Z)" onClick={desfazer}><Undo2 className="size-4" /></BotaoPalco>
                      <BotaoPalco rotulo="Refazer (Ctrl+Shift+Z)" onClick={refazer}><Redo2 className="size-4" /></BotaoPalco>
                    </>
                  ) : (
                    <>
                      <BotaoPalco rotulo="Acenar" onClick={() => setAcenar((n) => n + 1)}><Hand className="size-4" /></BotaoPalco>
                      <BotaoPalco rotulo="Seguir o boneco (F)" ativo={seguir} onClick={() => setSeguir((s) => !s)}><Crosshair className="size-4" /></BotaoPalco>
                    </>
                  )}
                </Sobreposicao>
                <Sobreposicao className={`bottom-3 left-3 lg:bottom-4.5 lg:left-4.5 ${comBarra ? "max-xl:hidden" : ""}`}>
                  <BotaoPalco rotulo={luz === "dia" ? "Está de dia. Mudar para tarde" : luz === "tarde" ? "Está de tarde. Mudar para noite" : "Está de noite. Mudar para dia"} onClick={() => mudar((e) => ({ ...e, estilo: { ...e.estilo, luz: proximaLuz } }))}><Luz className="size-4" /></BotaoPalco>
                  <BotaoPalco rotulo="Girar o quarto (E)" onClick={() => controle.current?.girar(45)}><RotateCw className="size-4" /></BotaoPalco>
                  <BotaoPalco rotulo="Visão de cima (T)" onClick={() => controle.current?.deCima()}><Eye className="size-4" /></BotaoPalco>
                  <BotaoPalco rotulo="Centralizar (0)" onClick={() => controle.current?.centralizar()}><Crosshair className="size-4" /></BotaoPalco>
                  <BotaoCheia />
                </Sobreposicao>
                {(sujo || salvouAgora || salvar.state !== "idle") && (
                  <button type="button" onClick={enviar} disabled={!sujo || salvar.state !== "idle"} className={`absolute right-3 ${comBarra ? "bottom-[4.9rem] xl:bottom-4.5" : "bottom-3 lg:bottom-4.5"} z-10 inline-flex h-[42px] items-center gap-1.5 rounded-full px-5 text-[0.95rem] font-semibold text-white shadow-[0_2px_10px_rgb(96_70_40/.2)] lg:right-4.5 ${salvouAgora && !sujo ? "bg-[#1f9d57]" : "bg-[#c2352b] hover:bg-[#a92c23]"}`}>
                    {salvar.state !== "idle" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : salvouAgora && !sujo ? <Check className="size-4" aria-hidden /> : null}
                    {salvouAgora && !sujo ? "Salvo" : "Salvar"}
                  </button>
                )}
                {naMao && mao ? (
                  <BarraDaPeca nome={naMao.name} detalhe="Toque no quarto para colocar" thumb={naMao.thumbUrl}>
                    {precoNaMao !== undefined && livres(naMao.id) > 0 && <Acao rotulo={`Vender por ${valorDeVenda(precoNaMao)} AP`} icone={Coins} onClick={() => setConfirmar({ tipo: "vender", item: naMao.id })} />}
                    <Acao rotulo="Girar (R)" icone={RotateCw} onClick={() => setMao({ ...mao, rot: (mao.rot + 1) % 4 })} />
                    <Acao rotulo="Soltar (Esc)" icone={X} onClick={() => setMao(null)} />
                  </BarraDaPeca>
                ) : visto ? (
                  <BarraDaPeca nome={visto.name} detalhe={(qtd[visto.id] ?? 0) > 0 ? `${visto.preco} AP, você tem ${qtd[visto.id]}` : `${visto.preco} AP`} thumb={visto.thumbUrl}>
                    <button type="button" disabled={lojaF.state !== "idle" || saldo < visto.preco} onClick={() => pedirLoja("comprar", visto.id)} className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-[#c2352b] px-4 text-sm font-semibold disabled:bg-white/15">
                      {lojaF.state !== "idle" && <Loader2 className="size-4 animate-spin" aria-hidden />}
                      {saldo < visto.preco ? `Faltam ${visto.preco - saldo} AP` : "Comprar"}
                    </button>
                    <Acao rotulo="Fechar" icone={X} onClick={() => setVendo(null)} />
                  </BarraDaPeca>
                ) : produto && prova ? (
                  <BarraDaPeca nome={produto.nome} detalhe={`${produto.preco.toLocaleString("pt-BR")} AP, só mostrando`} thumb={null}>
                    <button type="button" disabled={lojaF.state !== "idle" || saldo < produto.preco} onClick={() => comprarEstilo("estilo", prova.codigo, produto.preco)} className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-[#c2352b] px-4 text-sm font-semibold disabled:bg-white/15">
                      {lojaF.state !== "idle" && <Loader2 className="size-4 animate-spin" aria-hidden />}
                      {saldo < produto.preco ? `Faltam ${(produto.preco - saldo).toLocaleString("pt-BR")} AP` : "Comprar"}
                    </button>
                    <Acao rotulo="Tirar do quarto" icone={X} onClick={() => setProva(null)} />
                  </BarraDaPeca>
                ) : pecaNoQuarto ? (
                  <BarraDaPeca nome={pecaNoQuarto.item.name} detalhe="Arraste para mudar de lugar" thumb={pecaNoQuarto.item.thumbUrl}>
                    <Acao rotulo="Cores" icone={Palette} ativo={pintando} onClick={() => setPintando((x) => !x)} />
                    {(pecaNoQuarto.peca.surface === "chao" || pecaNoQuarto.peca.surface === "sobre") && <Acao rotulo="Girar (R)" icone={RotateCw} onClick={() => girar(sel!)} />}
                    <Acao rotulo="Guardar" icone={PackageOpen} onClick={() => tirar(sel!)} />
                  </BarraDaPeca>
                ) : modo === "passear" && usuario.avisoBoneco && !semAvisoBoneco ? (
                  <BarraDaPeca nome="Seu boneco é o padrão" detalhe={<Link to={usuario.avisoBoneco} className="underline">Montar o meu</Link>} thumb={null}>
                    <Acao rotulo="Fechar" icone={X} onClick={() => setSemAvisoBoneco(true)} />
                  </BarraDaPeca>
                ) : null}
              </>
            }
          >
            <Quarto3D w={prova?.lado ?? estado.w} d={prova?.lado ?? estado.d} walls={walls} estilo={estiloVisto} itens={itens} pecas={estado.pecas} modo={modo} sel={sel} mao={modo === "decorar" ? mao : null} onColocar={colocar} onMover={moverPeca} onSelecionar={(i) => { setSel(i); if (i !== null && !conjunto) setProva(null); }} look={d.boneco.look} vestiveis={vestiveis} acenar={acenar} seguir={seguir} controle={controle} />
          </Palco>
          {modo === "decorar" && (
            <div className="flex min-w-0 flex-col gap-3">
              {avisos}
              <GavetaQuarto
                aba={abaGaveta}
                onAba={(a) => { setAbaGaveta(a); setVendo(null); setMao(null); setProva(null); setConjunto(null); }}
                meus={meusMoveis}
                loja={usuario.loja ?? []}
                saldo={saldo}
                livres={livres}
                ativo={mao?.item ?? vendo}
                onPegar={pegar}
                onVer={(id) => { setMao(null); setSel(null); setVendo(vendo === id ? null : id); }}
                estilos={{
                  estilo: estado.estilo,
                  tamanho: estado.w,
                  meus: estilosMeus,
                  epocas: usuario.lojaEstilos?.epocas ?? {},
                  vendo: prova?.codigo ?? null,
                  saldo: usuario.lojaEstilos ? saldo : undefined,
                  // a cor muda também o que está sendo mostrado
                  onEstilo: (x) => (prova && Object.keys(prova.muda).length ? setProva({ ...prova, muda: { ...prova.muda, ...x } }) : mudar((e) => ({ ...e, estilo: { ...e.estilo, ...x } }))),
                  onEscolher: escolherEstilo,
                }}
                conjuntos={usuario.lojaEstilos?.conjuntos ?? []}
                conjunto={conjuntoAberto ? {
                  c: conjuntoAberto,
                  tem: (k) => { const i = conjuntoAberto.itens.find((x) => x.slug === k); return i ? (qtd[i.id] ?? 0) > 0 : estilosMeus.has(k); },
                  ocupado: lojaF.state !== "idle",
                  onComprar: (total) => comprarEstilo("conjunto", conjuntoAberto.id, total),
                } : null}
                onConjunto={(id) => {
                  const c = usuario.lojaEstilos?.conjuntos.find((x) => x.id === id);
                  setConjunto(c?.id ?? null);
                  setMao(null); setSel(null); setVendo(null); setAviso(null);
                  setProva(c ? { codigo: c.id, muda: { piso: c.piso, papel: c.papel, chao: c.chao, parede: c.parede } } : null);
                }}
                pintando={pintando && pecaNoQuarto ? {
                  ...pecaNoQuarto,
                  onChange: (variant, colors) => mudar((e) => ({ ...e, pecas: e.pecas.map((p, k) => (k === sel ? { ...p, variant, colors } : p)) })),
                  onPronto: () => setPintando(false),
                } : null}
              />
            </div>
          )}
          {modo === "passear" && avisos}
        </div>
        {foto && usuario.fotoAcao && (
          <Suspense fallback={null}>
            <FotoQuarto3D
              key={foto.n}
              quarto={foto.quarto}
              itens={itens}
              boneco={{ look: d.boneco.look, vestiveis }}
              onFoto={async (png) => {
                try {
                  const blob = await (await fetch(png)).blob();
                  const fd = new FormData();
                  fd.set("arquivo", blob, "quarto.png");
                  const resp = await fetch(usuario.fotoAcao!, { method: "POST", body: fd, credentials: "same-origin" });
                  setErroFoto(!resp.ok && resp.status !== 429);
                } catch {
                  setErroFoto(true);
                }
              }}
              onFim={() => setFoto(null)}
            />
          </Suspense>
        )}
        {confirmar && (() => {
          const m = usuario.loja?.find((l) => l.id === confirmar.item);
          return m ? <Confirmar aberto tom="primario" titulo={`Vender 1 ${m.name}?`} texto={`Você recebe ${valorDeVenda(m.preco)} AP Coins, metade do preço.`} botao={`Vender por ${valorDeVenda(m.preco)} AP`} onConfirmar={() => { pedirLoja("vender", m.id); setConfirmar(null); }} onCancelar={() => setConfirmar(null)} /> : null;
        })()}
        <Confirmar aberto={bloqueio.state === "blocked"} titulo="Sair sem salvar?" texto="As mudanças do quarto se perdem." botao="Sair" onConfirmar={() => bloqueio.proceed?.()} onCancelar={() => bloqueio.reset?.()} />
      </>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {voltar && (
        <Link to={voltar.href} className="inline-flex items-center gap-1 self-start text-[0.85rem] font-semibold text-ink-soft hover:text-ink">
          <ArrowLeft className="size-4" aria-hidden /> {voltar.rotulo}
        </Link>
      )}
      <Cabecalho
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
      />
      <div className="lg:hidden">
        <Aviso tom="info">O montador foi feito para o computador. No celular dá para olhar e salvar, mas posicionar peças é difícil.</Aviso>
      </div>
      {avisos}
      {!d.moveis.length && (
        <Aviso tom="info">
          Ainda não há móveis no catálogo. <Link to="/admin/quarto" className="font-semibold underline">Importe o kit de móveis</Link> para decorar.
        </Aviso>
      )}

      <div className={`grid grid-cols-1 gap-4 ${modo === "decorar" && gaveta ? "lg:grid-cols-[minmax(0,1fr)_340px] min-[1440px]:grid-cols-[minmax(0,1fr)_420px]" : ""}`}>
        <div className="flex min-w-0 flex-col gap-2">
          <Palco
            noite={luz === "noite"}
            className="h-[60dvh] min-h-[360px] lg:h-[calc(100dvh-240px)] lg:min-h-[520px]"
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
              <Botao icone={Trash2} className="!h-9" onClick={() => tirar(sel!)}>Tirar do quarto</Botao>
              <Botao icone={Pencil} className="!h-9" href={`/admin/quarto/${itemEscolhido.id}`}>Abrir no montador</Botao>
            </div>
          )}

          <section aria-label="Quarto" className={`flex flex-wrap items-start gap-x-8 gap-y-3 border border-line bg-surface rounded-[14px] p-3.5`}>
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
            <span className="ml-auto self-center text-[0.8rem] text-ink-soft">{sujo ? <Selo tom="aviso">Alterações não salvas</Selo> : salvoEm ? `Salvo às ${salvoEm}` : "Ctrl+S salva"}</span>
          </section>
        </div>

        {modo === "decorar" && gaveta && (
          <Gaveta moveis={d.moveis} mao={mao} onEscolher={(id) => setMao(mao?.item === id ? null : { item: id, variant: 0, rot: 0 })} onFechar={() => setGaveta(false)} />
        )}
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

const FUNDO_ITEM = { backgroundImage: "radial-gradient(circle at 50% 60%, #ffffff 0%, transparent 70%)" };

/** Gaveta do catálogo: busca e categorias; clicar põe o item na mão. Lateral no computador, grade embaixo em telas menores. */
type PropsGaveta = { moveis: Movel[]; mao: Mao | null; onEscolher: (id: number) => void; onFechar: () => void };

function Gaveta({ moveis, mao, onEscolher, onFechar }: PropsGaveta) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const usadas = useMemo(() => new Set(moveis.map((m) => m.category)), [moveis]);
  const lista = moveis.filter((m) => (!cat || (cat === "pequenos" ? m.small : m.category === cat)) && (!q.trim() || m.name.toLowerCase().includes(q.trim().toLowerCase())));
  return (
    <section aria-label="Catálogo" className="flex min-w-0 flex-col gap-2.5 rounded-[14px] border border-line bg-surface p-3 lg:max-h-[calc(100dvh-240px)] lg:min-h-[560px]">
      <header className="flex items-center justify-between gap-2">
        <h2 className="text-[0.8rem] font-bold tracking-[0.08em] text-ink-soft uppercase">
          Catálogo <span className="tabular-nums opacity-70">{moveis.length}</span>
        </h2>
        <button type="button" onClick={onFechar} aria-label="Fechar catálogo" className="grid size-8 place-items-center rounded-full text-ink-soft hover:bg-sunken"><X className="size-4" /></button>
      </header>
      <label className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar móvel" aria-label="Buscar móvel" className="h-9 w-full rounded-full border border-line bg-surface pr-3 pl-8 text-[0.85rem] outline-none focus:border-ink-soft" />
      </label>
      <div className="-mx-1 flex shrink-0 gap-1.5 overflow-x-auto px-1 pb-1">
        <Chip ativo={!cat} onClick={() => setCat("")}>Tudo</Chip>
        {moveis.some((m) => m.small) && <Chip ativo={cat === "pequenos"} onClick={() => setCat("pequenos")}>Pequenos</Chip>}
        {CATEGORIAS_MOVEL.filter((c) => usadas.has(c.id)).map((c) => (
          <Chip key={c.id} ativo={cat === c.id} onClick={() => setCat(c.id)}>{c.rotulo}</Chip>
        ))}
      </div>
      <ul className="grid max-h-[460px] grid-cols-2 content-start gap-2.5 overflow-y-auto pr-0.5 sm:grid-cols-4 lg:max-h-none lg:min-h-0 lg:flex-1 lg:grid-cols-2 min-[1440px]:grid-cols-3">
        {lista.map((m) => {
          const ativo = mao?.item === m.id;
          return (
            <li key={m.id} className="min-w-0">
              <button type="button" title={`${m.name}, ${rotuloCategoria(m.category)}`} aria-pressed={ativo} onClick={() => onEscolher(m.id)} className={`relative grid aspect-square w-full place-items-center overflow-hidden rounded-xl border-2 bg-sunken ${ativo ? "border-brand" : "border-line hover:border-brand/40"}`} style={FUNDO_ITEM}>
                {m.thumbUrl ? <img src={m.thumbUrl} alt={m.name} loading="lazy" className="size-full object-contain p-1" /> : <span className="px-1 text-center text-[0.7rem] font-semibold">{m.name}</span>}
              </button>
            </li>
          );
        })}
        {!lista.length && <li className="col-span-full text-[0.8rem] text-ink-soft">{moveis.length ? "Nada com esse filtro." : "Os itens aparecem aqui."}</li>}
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

