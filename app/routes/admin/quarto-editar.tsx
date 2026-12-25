// Montador de itens do mundo otaku (/admin/quarto/novo?tipo=movel e /admin/quarto/:id). Três colunas: dados do item,
// palco 3D (parte por parte, clique escolhe) e lista de partes com as propriedades da escolhida. Ao salvar, valida,
// grava e tira a foto da miniatura (sem piso, fundo transparente). Roupa: vestida num manequim, cada parte presa a um
// osso, com as animações para conferir o caimento. docs/plano-quarto-otaku.md, Tela 2.
import { lazy, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { data, Link, redirect, useBlocker, useFetcher, useNavigate } from "react-router";
import { AlertTriangle, Armchair, Box, Loader2, Maximize2, RefreshCw, ArrowDown, ArrowLeft, ArrowUp, Copy, Footprints, Home, ImagePlus, Minus, Moon, PersonStanding, Plus, RotateCcw, RotateCw, Save, Shirt, Sun, Sunset, Trash2, X, ZoomIn, ZoomOut, Crosshair } from "lucide-react";
import type { Route } from "./+types/quarto-editar";
import { BarraAcoes, Aviso, Botao, Confirmar, Selo } from "~/components/admin/ui";
import { BotaoPalco, Palco, Sobreposicao } from "~/components/mundo/Palco";
import type { ControleCena } from "~/components/mundo/3d/Cena";
import { adminMeta } from "~/lib/admin-meta";
import { CATEGORIAS_MOVEL, COLECOES, ROTULO_STATUS, SLOTS, STATUS_ITEM, type Luz, type StatusItem } from "~/lib/mundo/categorias";
import { ACABAMENTOS, CELULA, DESENHOS, FORMAS, NIVEL_PAREDE, OSSOS, PARTES_DO_CORPO, caixaDoGlb, caixaDoModelo, foraDoTamanho, triangulosDaParte, type Glb, lerModelo, type Forma, type Modelo, type Osso, type Parte, type ParteDoCorpo, type Ponto } from "~/lib/mundo/modelo";
import { ossoPadrao, problemaDaRoupa } from "~/lib/mundo/avatar";
import { escreverCelulasTampo, lerCelulasTampo, problemaDoTampo } from "~/lib/mundo/tampo";
import type { Anim } from "~/lib/mundo/animacoes";
import { requireAdmin } from "~/server/auth/viewer.server";
import { duplicarItem, modeloDoKit, obterItem, salvarItem, type ItemMundo } from "~/server/mundo/catalogo.server";

const Montador3D = lazy(() => import("~/components/mundo/3d/Montador3D"));

export const meta = ({ params, location }: Route.MetaArgs) => adminMeta(params.id ? "Editar item · Quarto otaku" : location.search.includes("vestivel") ? "Nova roupa · Quarto otaku" : "Novo móvel · Quarto otaku");

type Dados = Omit<ItemMundo, "id" | "updatedAt" | "model" | "thumbUrl"> & { id: number | null };

const NOVO: Dados = {
  id: null, slug: "", name: "", kind: "movel", slot: null, category: "decoracao", collection: null, placement: "chao", w: 1, d: 1, h: 2,
  freeColors: false, imageUrl: null, price: 100, currency: "coins", status: "draft", starter: false, weeklyOnly: false, surfaceH: null, surfaceCells: null, small: false, format: "partes", modelUrl: null, season: null,
};
const NOVA_ROUPA: Dados = { ...NOVO, kind: "vestivel", slot: "cabeca", category: "cabeca", placement: null, h: 1 };
const MODELO_ROUPA: Modelo = {
  v: 1,
  variantes: [{ nome: "Vermelho", cor1: "#c2352b" }, { nome: "Rosa", cor1: "#ff6f91" }],
  partes: [
    { f: "esfera", p: [0.09, 0.46, -0.04], s: [0.14, 0.1, 0.06], r: [0, 0, -20], c: "cor1", osso: "cabeca" },
    { f: "esfera", p: [-0.09, 0.46, -0.04], s: [0.14, 0.1, 0.06], r: [0, 0, 20], c: "cor1", osso: "cabeca" },
    { f: "esfera", p: [0, 0.46, -0.03], s: [0.06, 0.06, 0.06], c: "cor1", osso: "cabeca" },
  ],
};
const MODELO_NOVO: Modelo = {
  v: 1,
  variantes: [{ nome: "Rosa", cor1: "#f4a6c1", cor2: "#ffffff" }],
  partes: [
    { f: "caixa", p: [0, 0.2, 0], s: [0.42, 0.4, 0.42], rr: 0.08, c: "cor1" },
    { f: "esfera", p: [0, 0.48, 0], s: [0.26, 0.2, 0.26], c: "cor2" },
  ],
};

export async function loader({ request, params }: Route.LoaderArgs) {
  await requireAdmin(request);
  if (!params.id) {
    const tipo = new URL(request.url).searchParams.get("tipo");
    return { item: null, roupa: tipo === "vestivel", desenhoKit: null };
  }
  const id = Number(params.id);
  const item = Number.isInteger(id) && id > 0 ? await obterItem(id).catch(() => null) : null;
  if (!item) throw data("Item não encontrado", { status: 404 });
  // item do kit com desenho diferente do kit novo (visual do QG): o montador oferece "Usar o desenho do kit"
  const doKit = item.format === "partes" ? modeloDoKit(item.slug) : null;
  const desenhoKit = doKit && JSON.stringify(doKit) !== JSON.stringify(item.model) ? doKit : null;
  return { item, roupa: item.kind === "vestivel", desenhoKit };
}

type Resp = { ok: boolean; msg: string; id?: number };

export async function action({ request, params }: Route.ActionArgs): Promise<Resp | Response> {
  await requireAdmin(request);
  const f = await request.formData();
  const intent = String(f.get("intent") ?? "");
  try {
    if (intent === "salvar") {
      let dados: unknown;
      try {
        dados = JSON.parse(String(f.get("dados") ?? ""));
      } catch {
        return { ok: false, msg: "Envio inválido." };
      }
      const id = params.id ? Number(params.id) : undefined;
      const r = await salvarItem(dados, id);
      return r.ok ? { ok: true, msg: "Salvo.", id: r.id } : { ok: false, msg: r.erro };
    }
    if (intent === "duplicar" && params.id) {
      const novo = await duplicarItem(Number(params.id));
      return novo ? redirect(`/admin/quarto/${novo}`) : { ok: false, msg: "Item não encontrado." };
    }
    return { ok: false, msg: "Ação desconhecida." };
  } catch (e) {
    console.error(`[quarto] montador ${intent} falhou: ${String((e as Error)?.message ?? e).slice(0, 120)}`);
    return { ok: false, msg: "Não deu para salvar agora. Tente de novo." };
  }
}

const slugDe = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

const ROTULO_FORMA: Record<Forma, string> = { caixa: "Bloco", capsula: "Cápsula", esfera: "Esfera", toro: "Anel", cone: "Cone", cilindro: "Cilindro", perfil: "Perfil girado", forma: "Desenho", plano: "Imagem (plano)", cunha: "Cunha", voxel: "Cubinhos (voxel)" };
/** Formas do visual do QG (botões grandes); as arredondadas ficam em "Mais formas". */
const FORMAS_BLOCO: Forma[] = ["caixa", "cilindro", "cunha", "plano"];
const FORMAS_MAIS: Forma[] = ["esfera", "capsula", "cone", "toro", "perfil", "forma"];
const ROTULO_DESENHO: Record<string, string> = { estrela: "Estrela", coracao: "Coração", gota: "Gota", lua: "Lua", nuvem: "Nuvem", folha: "Folha", onigiri: "Onigiri", petala: "Pétala", raio: "Raio" };
const ROTULO_ACAB: Record<string, string> = { toon: "Fosco", brilho: "Acetinado", metal: "Metal", vidro: "Vidro", luz: "Luz (brilha no escuro)" };
const r3 = (n: number) => Math.round(n * 1000) / 1000;

const ROTULO_OSSO: Record<Osso, string> = {
  raiz: "Raiz (chão)", quadril: "Quadril", tronco: "Tronco", cabeca: "Cabeça", braco_e: "Braço esquerdo", braco_d: "Braço direito",
  mao_e: "Mão esquerda", mao_d: "Mão direita", perna_e: "Perna esquerda", perna_d: "Perna direita", pe_e: "Pé esquerdo", pe_d: "Pé direito",
};
const ROTULO_CORPO: Record<ParteDoCorpo, string> = { cabeca: "Cabeça", tronco: "Tronco", bracos: "Braços", pernas: "Pernas", pes: "Pés" };

/** Onde uma parte nova aparece em cada osso (à vista, fora do corpo). */
const POS_NOVA: Partial<Record<Osso, [number, number, number]>> = {
  cabeca: [0, 0.45, 0], tronco: [0, 0.11, 0.13], quadril: [0, -0.02, 0.13], braco_e: [0, -0.09, 0.07], braco_d: [0, -0.09, 0.07],
  mao_e: [0, -0.07, 0], mao_d: [0, -0.07, 0], perna_e: [0, -0.14, 0.08], perna_d: [0, -0.14, 0.08], pe_e: [0, 0, 0.12], pe_d: [0, 0, 0.12],
};

function parteNova(f: Forma, osso?: Osso): Parte {
  const n = parteBase(f);
  if (!osso) return n;
  const pequena: [number, number, number] = f === "forma" ? [0.1, 0.1, 0.03] : f === "plano" ? [0.12, 0.12, 0.01] : f === "caixa" ? [0.2, 0.2, 0.2] : [0.1, 0.1, 0.1];
  return { ...n, osso, p: POS_NOVA[osso] ?? [0, 0.1, 0], ...(f === "perfil" ? { s: [0.5, 0.5, 0.5] as [number, number, number] } : { s: pequena }) };
}

function parteBase(f: Forma): Parte {
  const base = { p: [0, 0.25, 0] as [number, number, number], c: "cor1" };
  switch (f) {
    case "caixa":
      return { f, ...base, p: [0, 0.1, 0], s: [0.2, 0.2, 0.2] };
    case "cilindro":
      return { f, ...base, s: [0.3, 0.3, 0.3], n: 8 };
    case "cunha":
      return { f, ...base, p: [0, 0.1, 0], s: [0.3, 0.2, 0.3] };
    case "perfil":
      return { f, ...base, p: [0, 0, 0], s: [1, 1, 1], pts: [[0, 0], [0.12, 0.02], [0.15, 0.2], [0.1, 0.3]] };
    case "forma":
      return { f, ...base, s: [0.3, 0.3, 0.06], d: "estrela" };
    case "plano":
      return { f, ...base, p: [0, 0.5, 0.05], s: [0.4, 0.5, 0.01], img: true, sc: false };
    default:
      return { f, ...base, s: [0.25, 0.25, 0.25] };
  }
}

export default function QuartoEditar({ loaderData }: Route.ComponentProps) {
  const inicial = loaderData.item;
  const roupa = loaderData.roupa;
  const [dados, setDados] = useState<Dados>(() => (inicial ? { ...inicial, id: inicial.id } : roupa ? NOVA_ROUPA : NOVO));
  const [modelo, setModelo] = useState<Modelo>(() => inicial?.model ?? (roupa ? MODELO_ROUPA : MODELO_NOVO));
  const [anim, setAnim] = useState<Anim>("parado");
  const [sel, setSel] = useState<number | null>(null);
  const [variante, setVariante] = useState(0);
  const [luz, setLuz] = useState<Luz>("tarde");
  const [semPiso, setSemPiso] = useState(false);
  const [sujo, setSujo] = useState(false);
  const [salvoEm, setSalvoEm] = useState<string | null>(null);
  const [erroFoto, setErroFoto] = useState(false);
  const [slugManual, setSlugManual] = useState(Boolean(inicial));
  const [usarKit, setUsarKit] = useState(false);
  const controle = useRef<ControleCena>(null);
  const salvar = useFetcher<Resp>();
  const dup = useFetcher<Resp>();
  const navigate = useNavigate();

  const mudar = (p: Partial<Dados>) => {
    setDados((d) => ({ ...d, ...p }));
    setSujo(true);
  };
  const mudarModelo = (fn: (m: Modelo) => Modelo) => {
    setModelo((m) => fn(m));
    setSujo(true);
  };
  const mudarParte = (i: number, p: Partial<Parte>) => mudarModelo((m) => ({ ...m, partes: m.partes.map((q, k) => (k === i ? ({ ...q, ...p } as Parte) : q)) }));

  const validacao = useMemo(() => lerModelo(modelo), [modelo]);
  const fora = useMemo(() => (validacao.ok && roupa ? problemaDaRoupa(modelo) : validacao.ok && dados.placement ? foraDoTamanho(modelo, { w: dados.w, d: dados.d, h: dados.h, placement: dados.placement }) : null), [validacao, modelo, roupa, dados.w, dados.d, dados.h, dados.placement]);
  const tampoErro = roupa ? null : problemaDoTampo({ kind: dados.kind, placement: dados.placement, category: dados.category, w: dados.w, d: dados.d, h: dados.h, surfaceH: dados.surfaceH, surfaceCells: dados.surfaceCells, small: dados.small });
  const glb = !roupa && dados.format === "glb";
  const problema = glb && !modelo.glb ? "Envie o arquivo 3D (.glb)." : !validacao.ok ? validacao.erro : (fora ?? tampoErro);

  // Depois de salvar: foto da miniatura (sem piso) e, se for novo, vai para o endereço do item.
  useEffect(() => {
    const r = salvar.data;
    if (salvar.state !== "idle" || !r?.ok || !r.id) return;
    const id = r.id;
    setSujo(false);
    setSalvoEm(new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }));
    setSemPiso(true);
    setSel(null);
    let vivo = true;
    const tirar = async () => {
      await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
      controle.current?.centralizar();
      await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
      const png = controle.current?.foto();
      if (vivo) setSemPiso(false);
      if (png) {
        try {
          const blob = await (await fetch(png)).blob();
          const fd = new FormData();
          fd.set("arquivo", blob, `item-${id}.png`);
          fd.set("tipo", "miniatura");
          fd.set("id", String(id));
          const resp = await fetch("/admin/quarto/imagem", { method: "POST", body: fd });
          if (vivo) setErroFoto(!resp.ok);
        } catch {
          if (vivo) setErroFoto(true);
        }
      }
      if (!dados.id) navigate(`/admin/quarto/${id}`, { replace: true });
    };
    void tirar();
    return () => {
      vivo = false;
    };
  }, [salvar.state, salvar.data]); // eslint-disable-line react-hooks/exhaustive-deps

  const enviar = () => {
    if (problema || salvar.state !== "idle") return;
    salvar.submit({ intent: "salvar", dados: JSON.stringify({ ...dados, model: modelo, thumbUrl: undefined }) }, { method: "post" });
  };

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        enviar();
      }
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  });

  useEffect(() => {
    if (!sujo) return;
    const aviso = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", aviso);
    return () => window.removeEventListener("beforeunload", aviso);
  }, [sujo]);
  const bloqueio = useBlocker(({ currentLocation, nextLocation }) => sujo && currentLocation.pathname !== nextLocation.pathname);

  const parte = sel !== null ? modelo.partes[sel] : null;
  const limite = roupa ? 40 : 80;
  const parede = dados.placement === "parede";
  const v = modelo.variantes[variante] ?? modelo.variantes[0];

  return (
    <div className="flex flex-col gap-4 pb-24">
      <div className="flex flex-wrap items-center gap-3">
        <Link to={roupa ? "/admin/quarto?tipo=vestivel" : "/admin/quarto"} className="inline-flex min-h-8 items-center gap-1 text-[0.85rem] font-semibold text-ink-soft hover:text-ink">
          <ArrowLeft className="size-4" aria-hidden /> Catálogo
        </Link>
        <h1 className="text-[1.5rem] leading-tight font-display font-bold tracking-[-0.02em]">{dados.name || (roupa ? "Nova roupa" : "Novo móvel")}</h1>
        <Selo tom={dados.status === "active" ? "ok" : dados.status === "hidden" ? "aviso" : "neutro"}>{ROTULO_STATUS[dados.status]}</Selo>
      </div>
      <p className="text-[0.8rem] text-ink-soft min-[1100px]:hidden">Fica melhor no computador.</p>
      {salvar.data && !salvar.data.ok && <Aviso tom="erro">{salvar.data.msg}</Aviso>}
      {erroFoto && <Aviso tom="aviso">Salvo, mas a miniatura não foi enviada. Salve de novo para tentar outra vez.</Aviso>}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 min-[1100px]:grid-cols-[260px_minmax(0,1fr)_300px]">
        {/* Palco */}
        <div className="flex flex-col gap-2 min-[1100px]:order-2">
          <Palco
            className="h-[320px] sm:h-[420px] min-[1100px]:h-[520px]"
            sobre={
              <>
                <Sobreposicao className="top-3 left-3">
                  {modelo.variantes.map((vv, i) => (
                    <button key={i} type="button" title={vv.nome} aria-label={`Variante ${vv.nome}`} aria-pressed={variante === i} onClick={() => setVariante(i)} className={`size-7 rounded-full border-2 ${variante === i ? "border-white" : "border-transparent"}`} style={{ background: vv.cor2 ? `linear-gradient(135deg, ${vv.cor1} 50%, ${vv.cor2} 50%)` : vv.cor1 }} />
                  ))}
                </Sobreposicao>
                <Sobreposicao className="top-3 right-3">
                  <BotaoPalco rotulo="Dia" ativo={luz === "dia"} onClick={() => setLuz("dia")}><Sun className="size-4" /></BotaoPalco>
                  <BotaoPalco rotulo="Tarde" ativo={luz === "tarde"} onClick={() => setLuz("tarde")}><Sunset className="size-4" /></BotaoPalco>
                  <BotaoPalco rotulo="Noite" ativo={luz === "noite"} onClick={() => setLuz("noite")}><Moon className="size-4" /></BotaoPalco>
                </Sobreposicao>
                <Sobreposicao className="bottom-3 left-3">
                  <BotaoPalco rotulo="Girar para a esquerda (Q)" onClick={() => controle.current?.girar(-30)}><RotateCcw className="size-4" /></BotaoPalco>
                  <BotaoPalco rotulo="Girar para a direita (E)" onClick={() => controle.current?.girar(30)}><RotateCw className="size-4" /></BotaoPalco>
                  <BotaoPalco rotulo="Aproximar" onClick={() => controle.current?.zoom(1.2)}><ZoomIn className="size-4" /></BotaoPalco>
                  <BotaoPalco rotulo="Afastar" onClick={() => controle.current?.zoom(1 / 1.2)}><ZoomOut className="size-4" /></BotaoPalco>
                  <BotaoPalco rotulo="Centralizar" onClick={() => controle.current?.centralizar()}><Crosshair className="size-4" /></BotaoPalco>
                </Sobreposicao>
                {roupa && (
                  <Sobreposicao className="right-14 bottom-3">
                    <BotaoPalco rotulo="Parado" ativo={anim === "parado"} onClick={() => setAnim("parado")}><PersonStanding className="size-4" /></BotaoPalco>
                    <BotaoPalco rotulo="Ver andando" ativo={anim === "andar"} onClick={() => setAnim("andar")}><Footprints className="size-4" /></BotaoPalco>
                    <BotaoPalco rotulo="Ver sentado" ativo={anim === "sentar"} onClick={() => setAnim("sentar")}><Armchair className="size-4" /></BotaoPalco>
                  </Sobreposicao>
                )}
                {problema && (
                  <div role="alert" className="absolute right-3 bottom-16 left-3 z-10 flex items-center gap-2 rounded-xl bg-[#ff5a4f]/90 px-3 py-2 text-[0.82rem] font-semibold text-white">
                    <AlertTriangle className="size-4 shrink-0" aria-hidden /> {problema}
                  </div>
                )}
              </>
            }
          >
            {validacao.ok && (
              <Montador3D modelo={validacao.modelo} variante={variante} selecionada={sel} onEscolher={setSel} w={dados.w} d={dados.d} h={dados.h} parede={parede} imagem={dados.imageUrl} pontos={modelo.pontos} luz={luz} semPiso={semPiso} controle={controle} url={glb ? dados.modelUrl : null} tampo={!roupa && dados.placement === "chao" && dados.surfaceH !== null ? { h: dados.surfaceH, celulas: lerCelulasTampo(dados.surfaceCells, dados.w, dados.d) } : undefined} roupa={roupa ? { slot: dados.slot, esconde: modelo.esconde ?? [], anim } : undefined} />
            )}
          </Palco>
          <p className="text-[0.75rem] text-ink-soft">Clique numa parte para editar. Arraste para girar; role para aproximar.{roupa ? " Cada parte é medida a partir do osso dela." : ""}</p>
        </div>

        {/* Item */}
        <div className="flex flex-col gap-3 min-[1100px]:order-1">
          <Bloco titulo="Item">
            <Campo rotulo="Nome">
              <input value={dados.name} maxLength={80} onChange={(e) => mudar({ name: e.target.value, ...(slugManual ? {} : { slug: slugDe(e.target.value) }) })} className={INPUT} />
            </Campo>
            <Campo rotulo="Endereço">
              <input value={dados.slug} maxLength={60} onChange={(e) => (setSlugManual(true), mudar({ slug: slugDe(e.target.value) }))} className={`${INPUT} font-mono text-[0.8rem]`} />
            </Campo>
            {!roupa && !dados.id && (
              <Campo rotulo="Formato">
                <div className="flex gap-1">
                  {(["partes", "glb"] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      aria-pressed={dados.format === f}
                      onClick={() => {
                        if (dados.format === f) return;
                        mudar({ format: f, modelUrl: null });
                        setSel(null);
                        setVariante(0);
                        setModelo(f === "glb" ? { v: 1, partes: [], variantes: [{ nome: "Original", cor1: "#ffffff" }], pontos: modelo.pontos } : MODELO_NOVO);
                      }}
                      className={`h-9 flex-1 rounded-full border text-[0.82rem] font-semibold ${dados.format === f ? "border-brand bg-brand text-brand-ink" : "border-line text-ink-soft"}`}
                    >
                      {f === "partes" ? "Formas" : "Arquivo 3D (.glb)"}
                    </button>
                  ))}
                </div>
              </Campo>
            )}
            {roupa ? (
              <>
                <Campo rotulo="Onde veste (slot)">
                  <select value={dados.slot ?? ""} onChange={(e) => mudar({ slot: e.target.value, category: e.target.value })} className={INPUT}>
                    {SLOTS.map((c) => <option key={c.id} value={c.id}>{c.rotulo}</option>)}
                  </select>
                </Campo>
                <fieldset className="flex flex-col gap-1">
                  <legend className="mb-1 text-[0.75rem] font-semibold text-ink-soft">Esconde do corpo</legend>
                  <div className="flex flex-wrap gap-1.5">
                    {PARTES_DO_CORPO.map((c) => {
                      const marcado = (modelo.esconde ?? []).includes(c);
                      return (
                        <button key={c} type="button" aria-pressed={marcado} onClick={() => mudarModelo((m) => ({ ...m, esconde: alternar(m.esconde ?? [], c) }))} className={`h-8 rounded-full border px-2.5 text-[0.75rem] font-semibold ${marcado ? "border-brand bg-brand text-brand-ink" : "border-line text-ink-soft"}`}>
                          {ROTULO_CORPO[c]}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[0.7rem] text-ink-soft">Camiseta esconde o tronco; calça, as pernas. Assim o corpo não aparece através da roupa.</p>
                </fieldset>
                <label className="flex items-center gap-2 text-[0.85rem]">
                  <input type="checkbox" checked={dados.freeColors} onChange={(e) => mudar({ freeColors: e.target.checked })} className="size-4 accent-[var(--brand)]" /> Cores livres (o usuário pinta as cores 1 a 3)
                </label>
              </>
            ) : (
              <>
                <Campo rotulo="Categoria">
                  <select value={dados.category} onChange={(e) => mudar({ category: e.target.value })} className={INPUT}>
                    {CATEGORIAS_MOVEL.map((c) => <option key={c.id} value={c.id}>{c.rotulo}</option>)}
                  </select>
                </Campo>
                <Campo rotulo="Colocação">
                  <div className="flex gap-1">
                    {(["chao", "parede"] as const).map((p) => (
                      <button key={p} type="button" aria-pressed={dados.placement === p} onClick={() => mudar({ placement: p, ...(p === "parede" ? { d: 1, h: Math.max(dados.h, 4) } : {}) })} className={`h-9 flex-1 rounded-full border text-[0.82rem] font-semibold ${dados.placement === p ? "border-brand bg-brand text-brand-ink" : "border-line text-ink-soft"}`}>
                        {p === "chao" ? "Chão" : "Parede"}
                      </button>
                    ))}
                  </div>
                </Campo>
                <div className="grid grid-cols-3 gap-2">
                  <Passo rotulo="Largura" valor={dados.w} min={1} max={8} onChange={(w) => mudar({ w })} />
                  {!parede && <Passo rotulo="Fundo" valor={dados.d} min={1} max={8} onChange={(d) => mudar({ d })} />}
                  <Passo rotulo={parede ? "Níveis" : "Altura"} valor={dados.h} min={1} max={12} onChange={(h) => mudar({ h })} />
                </div>
                <p className="text-[0.72rem] text-ink-soft">{parede ? "Na parede: largura em células de 0,5 m e altura em níveis de 0,25 m." : "Células de 0,5 m."}</p>
                {!parede && dados.category !== "tapete" && (
                  <Tampo
                    dados={dados}
                    topo={validacao.ok ? Math.round(caixaDoModelo(validacao.modelo).max[1] * 100) / 100 : 0.5}
                    onChange={(p) => mudar(p)}
                  />
                )}
              </>
            )}
            <Campo rotulo="Coleção">
              <select value={dados.collection ?? ""} onChange={(e) => mudar({ collection: e.target.value || null })} className={INPUT}>
                <option value="">Nenhuma</option>
                {COLECOES.map((c) => <option key={c.id} value={c.id}>{c.rotulo}</option>)}
              </select>
            </Campo>
            {!roupa && <ImagemPoster url={dados.imageUrl} onChange={(imageUrl) => mudar({ imageUrl })} />}
          </Bloco>
          <Bloco titulo="Loja">
            <div className="grid grid-cols-[1fr_auto] gap-2">
              <Campo rotulo="Preço">
                <input type="number" min={0} max={1000000} value={dados.price} onChange={(e) => mudar({ price: Math.max(0, Math.round(Number(e.target.value) || 0)) })} className={INPUT} />
              </Campo>
              <Campo rotulo="Moeda">
                <select value={dados.currency} onChange={(e) => mudar({ currency: e.target.value as Dados["currency"] })} className={INPUT}>
                  <option value="coins">AP Coins</option>
                  <option value="rubis">Rubis</option>
                </select>
              </Campo>
            </div>
            <p className="text-[0.72rem] text-ink-soft">Vale quando a loja abrir.</p>
            <label className="flex items-center gap-2 text-[0.85rem]">
              <input type="checkbox" checked={dados.starter} onChange={(e) => mudar({ starter: e.target.checked })} className="size-4 accent-[var(--brand)]" /> Kit inicial (grátis para todos)
            </label>
            {dados.kind === "movel" && !dados.starter && (
              <label className="flex items-center gap-2 text-[0.85rem]">
                <input type="checkbox" checked={dados.weeklyOnly} onChange={(e) => mudar({ weeklyOnly: e.target.checked })} className="size-4 accent-[var(--brand)]" /> Só na vitrine da semana (fora da loja fixa)
              </label>
            )}
            <Campo rotulo="Status">
              <select value={dados.status} onChange={(e) => mudar({ status: e.target.value as StatusItem })} className={INPUT}>
                {STATUS_ITEM.map((s) => <option key={s} value={s}>{ROTULO_STATUS[s]}</option>)}
              </select>
            </Campo>
          </Bloco>
          {!glb && <Variantes modelo={modelo} ativa={variante} onAtiva={setVariante} onChange={mudarModelo} />}
          {!roupa && <Pontos pontos={modelo.pontos ?? []} onChange={(pontos) => mudarModelo((m) => ({ ...m, pontos: pontos.length ? pontos : undefined }))} />}
        </div>

        {/* Partes (ou o arquivo 3D) */}
        <div className="flex flex-col gap-3 min-[1100px]:order-3">
          {glb ? (
            <ArquivoGlb
              modelo={modelo}
              url={dados.modelUrl}
              alvo={{ w: dados.w, d: dados.d, h: dados.h, parede }}
              onArquivo={(url, g) => {
                mudar({ modelUrl: url });
                mudarModelo((m) => ({ ...m, partes: [], variantes: [{ nome: "Original", cor1: "#ffffff" }], glb: g }));
              }}
              onGlb={(g) => mudarModelo((m) => (m.glb ? { ...m, glb: { ...m.glb, ...g } } : m))}
            />
          ) : (
          <>
          <Bloco titulo={`Partes (${modelo.partes.length}/${limite})`}>
            <ul className="flex max-h-[300px] flex-col gap-0.5 overflow-y-auto">
              {modelo.partes.map((p, i) => (
                <li key={i}>
                  <button type="button" onClick={() => setSel(i)} aria-pressed={sel === i} className={`flex h-9 w-full items-center gap-2 rounded-lg px-2 text-left text-[0.82rem] ${sel === i ? "bg-brand-soft font-semibold" : "hover:bg-sunken"}`}>
                    <span className="size-4 shrink-0 rounded-full border border-line" style={{ background: corVisivel(p.c, v) }} />
                    <span className="min-w-0 flex-1 truncate">
                      {i + 1}. {ROTULO_FORMA[p.f]}
                      {p.f === "forma" && p.d ? ` · ${ROTULO_DESENHO[p.d]}` : ""}
                      {roupa && p.osso ? <span className="text-ink-soft"> · {ROTULO_OSSO[p.osso]}</span> : null}
                    </span>
                    {p.a && p.a !== "toon" && <span className="text-[0.7rem] text-ink-soft">{ROTULO_ACAB[p.a].split(" ")[0]}</span>}
                  </button>
                </li>
              ))}
            </ul>
            <NovaParte desabilitada={modelo.partes.length >= limite} onEscolher={(f) => { mudarModelo((m) => ({ ...m, partes: [...m.partes, parteNova(f, roupa ? (parte?.osso ?? ossoPadrao(dados.slot)) : undefined)] })); setSel(modelo.partes.length); }} />
          </Bloco>
          {parte && sel !== null && (
            <Bloco
              titulo={`Parte ${sel + 1}`}
              acao={
                <div className="flex gap-0.5">
                  <Icone rotulo="Subir" disabled={sel === 0} onClick={() => { mudarModelo((m) => ({ ...m, partes: trocar(m.partes, sel, sel - 1) })); setSel(sel - 1); }}><ArrowUp className="size-4" /></Icone>
                  <Icone rotulo="Descer" disabled={sel === modelo.partes.length - 1} onClick={() => { mudarModelo((m) => ({ ...m, partes: trocar(m.partes, sel, sel + 1) })); setSel(sel + 1); }}><ArrowDown className="size-4" /></Icone>
                  <Icone rotulo="Duplicar parte" disabled={modelo.partes.length >= limite} onClick={() => { mudarModelo((m) => ({ ...m, partes: [...m.partes.slice(0, sel + 1), { ...parte, p: [r3(parte.p[0] + 0.05), parte.p[1], parte.p[2]] }, ...m.partes.slice(sel + 1)] })); setSel(sel + 1); }}><Copy className="size-4" /></Icone>
                  <Icone rotulo="Apagar parte" disabled={modelo.partes.length <= 1} onClick={() => { mudarModelo((m) => ({ ...m, partes: m.partes.filter((_, k) => k !== sel) })); setSel(null); }}><Trash2 className="size-4" /></Icone>
                </div>
              }
            >
              <Propriedades parte={parte} roupa={roupa} onChange={(p) => mudarParte(sel, p)} />
            </Bloco>
          )}
          </>
          )}
        </div>
      </div>

      {/* Barra de ações */}
      <BarraAcoes
        largura="max-w-[1600px]"
        estado={sujo ? <Selo tom="aviso">Não salvo</Selo> : <span className="truncate">{salvoEm ? `Salvo às ${salvoEm}` : "Ctrl+S salva"}</span>}
        principal={
          <Botao variante="primario" icone={Save} ocupado={salvar.state !== "idle" || semPiso} disabled={Boolean(problema)} onClick={enviar}>
            Salvar
          </Botao>
        }
      >
        {dados.id && (roupa ? (
          <Botao icone={Shirt} href={`/admin/quarto/avatar?item=${dados.id}`}>Testar no provador</Botao>
        ) : (
          <Botao icone={Home} href={`/admin/quarto/teste?item=${dados.id}`}>Testar no quarto</Botao>
        ))}
        {dados.id && (
          <dup.Form method="post" className="flex flex-col">
            <input type="hidden" name="intent" value="duplicar" />
            <Botao icone={Copy} type="submit" ocupado={dup.state !== "idle"}>Duplicar</Botao>
          </dup.Form>
        )}
        {loaderData.desenhoKit && JSON.stringify(modelo) !== JSON.stringify(loaderData.desenhoKit) && (
          <Botao icone={RefreshCw} onClick={() => setUsarKit(true)}>Usar o desenho do kit</Botao>
        )}
        <Botao href={roupa ? "/admin/quarto?tipo=vestivel" : "/admin/quarto"}>Voltar</Botao>
      </BarraAcoes>

      <Confirmar
        aberto={usarKit}
        titulo="Usar o desenho do kit?"
        texto="As partes deste item voltam a ser as do kit (visual do QG, de blocos). Depois é só salvar; a miniatura é refeita."
        botao="Usar o desenho do kit"
        tom="primario"
        onConfirmar={() => {
          const k = loaderData.desenhoKit;
          setUsarKit(false);
          if (!k) return;
          setSel(null);
          mudarModelo(() => k);
        }}
        onCancelar={() => setUsarKit(false)}
      />
      <Confirmar aberto={bloqueio.state === "blocked"} titulo="Sair sem salvar?" texto="As mudanças deste item se perdem." botao="Sair" onConfirmar={() => bloqueio.proceed?.()} onCancelar={() => bloqueio.reset?.()} />
    </div>
  );
}

const INPUT = "h-9 w-full rounded-lg border border-line bg-surface px-2.5 text-[0.85rem] outline-none focus:border-ink-soft";

function trocar<T>(lista: T[], a: number, b: number): T[] {
  const n = [...lista];
  [n[a], n[b]] = [n[b], n[a]];
  return n;
}

function corVisivel(c: string, v: Modelo["variantes"][number]) {
  if (c === "cor1") return v.cor1;
  if (c === "cor2") return v.cor2 ?? v.cor1;
  if (c === "cor3") return v.cor3 ?? v.cor2 ?? v.cor1;
  if (c === "pele") return "#f7c6a3";
  if (c === "cabelo") return "#3a2a3a";
  return c;
}

function Bloco({ titulo, acao, children }: { titulo: string; acao?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2.5 rounded-2xl border border-line bg-surface shadow-card p-3.5">
      <header className="flex items-center justify-between gap-2">
        <h2 className="text-[0.8rem] font-bold tracking-[0.08em] text-ink-soft uppercase">{titulo}</h2>
        {acao}
      </header>
      {children}
    </section>
  );
}

function Campo({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-[0.75rem] font-semibold text-ink-soft">
      {rotulo}
      {children}
    </label>
  );
}

function Icone({ rotulo, children, ...resto }: { rotulo: string; children: ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" title={rotulo} aria-label={rotulo} {...resto} className="grid size-8 place-items-center rounded-full text-ink-soft hover:bg-sunken hover:text-ink disabled:opacity-35">
      {children}
    </button>
  );
}

function Passo({ rotulo, valor, min, max, onChange }: { rotulo: string; valor: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <div className="flex flex-col gap-1 text-[0.75rem] font-semibold text-ink-soft">
      {rotulo}
      <div className="flex h-9 items-center justify-between rounded-lg border border-line">
        <button type="button" aria-label={`Menos ${rotulo.toLowerCase()}`} disabled={valor <= min} onClick={() => onChange(valor - 1)} className="grid h-full w-7 place-items-center disabled:opacity-30"><Minus className="size-3.5" /></button>
        <span className="text-[0.9rem] text-ink tabular-nums">{valor}</span>
        <button type="button" aria-label={`Mais ${rotulo.toLowerCase()}`} disabled={valor >= max} onClick={() => onChange(valor + 1)} className="grid h-full w-7 place-items-center disabled:opacity-30"><Plus className="size-3.5" /></button>
      </div>
    </div>
  );
}

/** Número com passo de 1 cm (Shift: 0,5 cm). */
function Num({ rotulo, valor, onChange, passo = 0.01, min, max }: { rotulo: string; valor: number; onChange: (n: number) => void; passo?: number; min?: number; max?: number }) {
  const [texto, setTexto] = useState(String(valor));
  useEffect(() => setTexto(String(valor)), [valor]);
  const aplicar = (n: number) => {
    if (!Number.isFinite(n)) return;
    const lim = Math.min(max ?? Infinity, Math.max(min ?? -Infinity, n));
    onChange(r3(lim));
  };
  return (
    <label className="flex min-w-0 flex-col gap-0.5 text-[0.7rem] font-semibold text-ink-soft">
      {rotulo}
      <input
        type="number"
        step={passo}
        value={texto}
        onChange={(e) => {
          setTexto(e.target.value);
          const n = Number(e.target.value.replace(",", "."));
          if (e.target.value !== "" && Number.isFinite(n)) aplicar(n);
        }}
        onKeyDown={(e) => {
          if ((e.key === "ArrowUp" || e.key === "ArrowDown") && e.shiftKey) {
            e.preventDefault();
            aplicar(valor + (e.key === "ArrowUp" ? 1 : -1) * passo * 0.5);
          }
        }}
        className="h-8 w-full min-w-0 rounded-md border border-line bg-surface px-1.5 text-[0.8rem] text-ink tabular-nums outline-none focus:border-ink-soft"
      />
    </label>
  );
}

function Trio({ rotulo, valor, onChange, passo, min, max }: { rotulo: string; valor: [number, number, number]; onChange: (v: [number, number, number]) => void; passo?: number; min?: number; max?: number }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[0.75rem] font-semibold text-ink-soft">{rotulo}</span>
      <div className="grid grid-cols-3 gap-1.5">
        {(["x", "y", "z"] as const).map((eixo, i) => (
          <Num key={eixo} rotulo={eixo} valor={valor[i]} passo={passo} min={min} max={max} onChange={(n) => onChange(valor.map((q, k) => (k === i ? n : q)) as [number, number, number])} />
        ))}
      </div>
    </div>
  );
}

const CORES_RAPIDAS = ["cor1", "cor2", "cor3"] as const;
const CORES_ROUPA = ["cor1", "cor2", "cor3", "pele", "cabelo"] as const;
const ROTULO_COR: Record<string, string> = { cor1: "Cor 1", cor2: "Cor 2", cor3: "Cor 3", pele: "Pele", cabelo: "Cabelo" };

/** Liga/desliga uma parte do corpo na lista "esconde" (na ordem padrão; vazia vira undefined). */
function alternar(lista: ParteDoCorpo[], c: ParteDoCorpo): ParteDoCorpo[] | undefined {
  const e = new Set(lista);
  if (e.has(c)) e.delete(c);
  else e.add(c);
  return e.size ? PARTES_DO_CORPO.filter((x) => e.has(x)) : undefined;
}

function Propriedades({ parte, roupa, onChange }: { parte: Parte; roupa: boolean; onChange: (p: Partial<Parte>) => void }) {
  const hex = parte.c.startsWith("#") ? parte.c : null;
  const maxRr = Math.min(...parte.s) / 2;
  return (
    <div className="flex flex-col gap-3">
      {parte.f === "voxel" && parte.vox && (
        <p className="rounded-lg border border-line bg-sunken p-2 text-[0.75rem] text-ink-soft">
          Grade de cubinhos {parte.vox.n.join(" × ")} ({Math.round(parte.vox.t * 1000) / 10} cm cada), {triangulosDaParte(parte).toLocaleString("pt-BR")} triângulos. Só dá para mover, girar, mudar o acabamento ou apagar; o desenho dos cubinhos vem do código.
        </p>
      )}
      {parte.f !== "voxel" && (
      <Campo rotulo="Forma">
        <select value={parte.f} onChange={(e) => { const f = e.target.value as Forma; const n = parteNova(f); onChange({ f, ...(f === "perfil" ? { pts: n.pts, s: [1, 1, 1] } : {}), ...(f === "forma" ? { d: parte.d ?? "estrela" } : {}), ...(f === "plano" ? { img: true } : {}) }); }} className={INPUT}>
          {FORMAS.filter((f) => f !== "voxel").map((f) => <option key={f} value={f}>{ROTULO_FORMA[f]}</option>)}
        </select>
      </Campo>
      )}
      {parte.f === "forma" && (
        <Campo rotulo="Desenho">
          <select value={parte.d ?? "estrela"} onChange={(e) => onChange({ d: e.target.value as Parte["d"] })} className={INPUT}>
            {DESENHOS.map((d) => <option key={d} value={d}>{ROTULO_DESENHO[d]}</option>)}
          </select>
        </Campo>
      )}
      {(parte.f === "cilindro" || parte.f === "cone") && (
        <Campo rotulo="Lados">
          <select value={parte.n ?? 0} onChange={(e) => onChange({ n: Number(e.target.value) || undefined, ...(Number(e.target.value) ? { rr: undefined } : {}) })} className={INPUT}>
            <option value={0}>Redondo</option>
            {[3, 4, 5, 6, 8, 10, 12, 16, 24, 32].map((n) => <option key={n} value={n}>{n} lados</option>)}
          </select>
        </Campo>
      )}
      {(parte.f === "caixa" || parte.f === "cilindro") && (parte.rr ?? 0) > 0 && (
        <label className="flex flex-col gap-1 text-[0.75rem] font-semibold text-ink-soft">
          Arredondado: {Math.round((parte.rr ?? 0) * 100)} cm
          <input type="range" min={0} max={Math.max(0.005, maxRr)} step={0.005} value={Math.min(parte.rr ?? 0, maxRr)} onChange={(e) => onChange({ rr: r3(Number(e.target.value)) })} className="accent-[var(--brand)]" />
        </label>
      )}
      {parte.f === "perfil" && <EditorPerfil pts={parte.pts ?? []} onChange={(pts) => onChange({ pts })} />}
      {roupa && (
        <Campo rotulo="Presa ao osso">
          <select value={parte.osso ?? ""} onChange={(e) => onChange({ osso: e.target.value as Osso })} className={INPUT}>
            {!parte.osso && <option value="">Escolha</option>}
            {OSSOS.map((o) => <option key={o} value={o}>{ROTULO_OSSO[o]}</option>)}
          </select>
        </Campo>
      )}
      <Trio rotulo="Posição (m)" valor={parte.p} min={-3} max={3} onChange={(p) => onChange({ p })} />
      {parte.f !== "voxel" && <Trio rotulo={parte.f === "perfil" ? "Escala" : "Tamanho (m)"} valor={parte.s} min={0.005} max={3} onChange={(s) => onChange({ s })} />}
      <Trio rotulo="Giro (graus)" valor={parte.r ?? [0, 0, 0]} passo={5} min={-360} max={360} onChange={(r) => onChange({ r: r.every((q) => q === 0) ? undefined : r })} />
      {parte.f !== "voxel" && (
      <div className="flex flex-col gap-1">
        <span className="text-[0.75rem] font-semibold text-ink-soft">Cor</span>
        <div className="flex flex-wrap items-center gap-1.5">
          {(roupa ? CORES_ROUPA : CORES_RAPIDAS).map((c) => (
            <button key={c} type="button" aria-pressed={parte.c === c} onClick={() => onChange({ c })} className={`h-8 rounded-full border px-2.5 text-[0.75rem] font-semibold ${parte.c === c ? "border-brand bg-brand text-brand-ink" : "border-line text-ink-soft"}`}>
              {ROTULO_COR[c]}
            </button>
          ))}
          <label className={`flex h-8 items-center gap-1.5 rounded-full border px-2 text-[0.75rem] font-semibold ${hex ? "border-brand" : "border-line"} text-ink-soft`}>
            <input type="color" value={hex ?? "#ffffff"} onChange={(e) => onChange({ c: e.target.value })} className="size-5 cursor-pointer rounded-full border-0 bg-transparent p-0" aria-label="Cor fixa" />
            Fixa
          </label>
        </div>
        <p className="text-[0.7rem] text-ink-soft">Cor 1 a 3 mudam com a variante; “Fixa” é sempre a mesma.{roupa ? " Pele e Cabelo seguem o boneco." : ""}</p>
      </div>
      )}
      <Campo rotulo="Acabamento">
        <select value={parte.a ?? "toon"} onChange={(e) => onChange({ a: e.target.value === "toon" ? undefined : (e.target.value as Parte["a"]) })} className={INPUT}>
          {ACABAMENTOS.map((a) => <option key={a} value={a}>{ROTULO_ACAB[a]}</option>)}
        </select>
      </Campo>
      {parte.f === "plano" && (
        <label className="flex items-center gap-2 text-[0.85rem]">
          <input type="checkbox" checked={Boolean(parte.img)} onChange={(e) => onChange({ img: e.target.checked ? true : undefined })} className="size-4 accent-[var(--brand)]" /> Mostra a imagem do item
        </label>
      )}
    </div>
  );
}

function EditorPerfil({ pts, onChange }: { pts: [number, number][]; onChange: (pts: [number, number][]) => void }) {
  const maxR = Math.max(0.05, ...pts.map((p) => p[0]));
  const ys = pts.map((p) => p[1]);
  const y0 = Math.min(...ys, 0);
  const y1 = Math.max(...ys, 0.05);
  const esc = 100 / Math.max(maxR * 2, y1 - y0);
  const caminho = (lado: 1 | -1) => pts.map(([r, y], i) => `${i ? "L" : "M"}${60 + lado * r * esc},${110 - (y - y0) * esc}`).join(" ");
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[0.75rem] font-semibold text-ink-soft">Contorno (raio, altura em m), de baixo para cima</span>
      <div className="flex gap-2">
        <svg viewBox="0 0 120 120" className="size-[120px] shrink-0 rounded-lg border border-line bg-sunken" aria-hidden>
          <line x1="60" y1="0" x2="60" y2="120" stroke="currentColor" strokeOpacity="0.15" strokeDasharray="3 3" />
          <path d={caminho(1)} fill="none" stroke="#c2352b" strokeWidth="2" />
          <path d={caminho(-1)} fill="none" stroke="#c2352b" strokeWidth="2" strokeOpacity="0.4" />
        </svg>
        <ol className="flex max-h-[120px] min-w-0 flex-1 flex-col gap-1 overflow-y-auto">
          {pts.map(([r, y], i) => (
            <li key={i} className="flex items-end gap-1">
              <Num rotulo="r" valor={r} min={0} max={3} onChange={(n) => onChange(pts.map((p, k) => (k === i ? [n, p[1]] : p)))} />
              <Num rotulo="y" valor={y} min={-3} max={3} onChange={(n) => onChange(pts.map((p, k) => (k === i ? [p[0], n] : p)))} />
              <button type="button" aria-label={`Tirar ponto ${i + 1}`} disabled={pts.length <= 2} onClick={() => onChange(pts.filter((_, k) => k !== i))} className="grid size-8 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-sunken disabled:opacity-30">
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ol>
      </div>
      <Botao icone={Plus} disabled={pts.length >= 16} onClick={() => { const [r, y] = pts[pts.length - 1] ?? [0.1, 0]; onChange([...pts, [r, r3(y + 0.05)]]); }} className="!h-8 self-start">
        Ponto
      </Botao>
    </div>
  );
}

function NovaParte({ onEscolher, desabilitada }: { onEscolher: (f: Forma) => void; desabilitada: boolean }) {
  const [aberto, setAberto] = useState(false);
  const botao = (f: Forma, grande: boolean) => (
    <button key={f} type="button" onClick={() => (setAberto(false), onEscolher(f))} className={`flex flex-col items-center gap-1 rounded-lg border border-line text-[0.7rem] font-semibold text-ink-soft hover:border-brand/50 hover:text-ink ${grande ? "p-2" : "p-1.5"}`}>
      <IconeForma f={f} />
      {ROTULO_FORMA[f].split(" ")[0]}
    </button>
  );
  return (
    <div>
      <Botao icone={Plus} disabled={desabilitada} onClick={() => setAberto((a) => !a)} className="!h-9 w-full" aria-expanded={aberto}>
        Parte
      </Botao>
      {aberto && (
        <div className="mt-2 flex flex-col gap-2">
          <div className="grid grid-cols-4 gap-1.5">{FORMAS_BLOCO.map((f) => botao(f, true))}</div>
          <details className="rounded-lg border border-line px-2 py-1.5">
            <summary className="cursor-pointer text-[0.72rem] font-semibold text-ink-soft">Mais formas (arredondadas)</summary>
            <div className="mt-2 grid grid-cols-3 gap-1.5">{FORMAS_MAIS.map((f) => botao(f, false))}</div>
          </details>
        </div>
      )}
    </div>
  );
}

function IconeForma({ f }: { f: Forma }) {
  const st = { fill: "#f4a6c1", stroke: "#3a2a3a", strokeWidth: 2 };
  return (
    <svg viewBox="0 0 32 32" className="size-7" aria-hidden>
      {f === "caixa" && <><path d="M6 11 L16 6 L26 11 L16 16 Z" {...st} strokeLinejoin="round" /><path d="M6 11 V22 L16 27 V16 Z" {...st} fill="#e58fae" strokeLinejoin="round" /><path d="M26 11 V22 L16 27 V16 Z" {...st} fill="#c97597" strokeLinejoin="round" /></>}
      {f === "cunha" && <><path d="M5 24 L16 28 L27 24 L27 10 Z" {...st} fill="#c97597" strokeLinejoin="round" /><path d="M5 24 L27 10 L16 6 Z" {...st} strokeLinejoin="round" /></>}
      {f === "capsula" && <rect x="11" y="4" width="10" height="24" rx="5" {...st} />}
      {f === "esfera" && <circle cx="16" cy="16" r="10" {...st} />}
      {f === "toro" && <><circle cx="16" cy="16" r="10" {...st} /><circle cx="16" cy="16" r="4" fill="white" stroke="#3a2a3a" strokeWidth="2" /></>}
      {f === "cone" && <path d="M16 5 L26 26 H6 Z" {...st} strokeLinejoin="round" />}
      {f === "cilindro" && <><path d="M8 9 L12 6 H20 L24 9 V23 L20 26 H12 L8 23 Z" {...st} strokeLinejoin="round" /><path d="M8 9 L12 12 H20 L24 9" fill="none" stroke="#3a2a3a" strokeWidth="2" strokeLinejoin="round" /></>}
      {f === "perfil" && <path d="M10 26 Q8 18 12 12 Q14 8 12 6 H20 Q18 8 20 12 Q24 18 22 26 Z" {...st} />}
      {f === "forma" && <path d="M16 4 L19 12 L27 12 L21 17 L23 26 L16 21 L9 26 L11 17 L5 12 L13 12 Z" {...st} strokeLinejoin="round" />}
      {f === "plano" && <><rect x="6" y="7" width="20" height="18" rx="2" {...st} fill="#8ecae6" /><path d="M8 23 L14 15 L18 20 L21 17 L24 23 Z" fill="#4c8a5f" /></>}
    </svg>
  );
}

function Variantes({ modelo, ativa, onAtiva, onChange }: { modelo: Modelo; ativa: number; onAtiva: (i: number) => void; onChange: (fn: (m: Modelo) => Modelo) => void }) {
  const mudarV = (i: number, p: Partial<Modelo["variantes"][number]>) => onChange((m) => ({ ...m, variantes: m.variantes.map((v, k) => (k === i ? { ...v, ...p } : v)) }));
  return (
    <Bloco
      titulo={`Variantes (${modelo.variantes.length}/6)`}
      acao={
        <Icone rotulo="Nova variante" disabled={modelo.variantes.length >= 6} onClick={() => { onChange((m) => ({ ...m, variantes: [...m.variantes, { ...m.variantes[m.variantes.length - 1], nome: `Cor ${m.variantes.length + 1}` }] })); onAtiva(modelo.variantes.length); }}>
          <Plus className="size-4" />
        </Icone>
      }
    >
      {modelo.variantes.map((v, i) => (
        <div key={i} className={`flex items-center gap-1.5 rounded-lg p-1 ${ativa === i ? "bg-sunken" : ""}`}>
          <input value={v.nome} maxLength={30} onFocus={() => onAtiva(i)} onChange={(e) => mudarV(i, { nome: e.target.value })} aria-label={`Nome da variante ${i + 1}`} className="h-8 min-w-0 flex-1 rounded-md border border-line bg-surface px-2 text-[0.8rem] outline-none" />
          {(["cor1", "cor2", "cor3"] as const).map((c) => (
            <input key={c} type="color" value={v[c] ?? v.cor2 ?? v.cor1} onChange={(e) => (onAtiva(i), mudarV(i, { [c]: e.target.value }))} aria-label={`${c.replace("cor", "Cor ")} da variante ${v.nome}`} className="size-7 shrink-0 cursor-pointer rounded-full border border-line bg-transparent p-0" />
          ))}
          <button type="button" aria-label={`Tirar a variante ${v.nome}`} disabled={modelo.variantes.length <= 1} onClick={() => { onChange((m) => ({ ...m, variantes: m.variantes.filter((_, k) => k !== i) })); onAtiva(0); }} className="grid size-7 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-surface disabled:opacity-30">
            <X className="size-3.5" />
          </button>
        </div>
      ))}
    </Bloco>
  );
}

const ROTULO_PONTO: Record<Ponto["tipo"], string> = { sentar: "Sentar", deitar: "Deitar", usar: "Usar" };

function Pontos({ pontos, onChange }: { pontos: Ponto[]; onChange: (p: Ponto[]) => void }) {
  return (
    <Bloco
      titulo="Onde o boneco interage"
      acao={
        <Icone rotulo="Novo ponto" disabled={pontos.length >= 8} onClick={() => onChange([...pontos, { tipo: "sentar", p: [0, 0.4, 0], r: 0 }])}>
          <Plus className="size-4" />
        </Icone>
      }
    >
      {pontos.length === 0 && <p className="text-[0.75rem] text-ink-soft">Nenhum. Camas, cadeiras e sofás precisam de um ponto para o boneco deitar ou sentar.</p>}
      {pontos.map((p, i) => (
        <div key={i} className="flex flex-col gap-1.5 rounded-lg border border-line p-2">
          <div className="flex items-center gap-1.5">
            <select value={p.tipo} onChange={(e) => onChange(pontos.map((q, k) => (k === i ? { ...q, tipo: e.target.value as Ponto["tipo"] } : q)))} className={`${INPUT} !h-8`} aria-label="Tipo do ponto">
              {(["sentar", "deitar", "usar"] as const).map((t) => <option key={t} value={t}>{ROTULO_PONTO[t]}</option>)}
            </select>
            <button type="button" aria-label={`Tirar ponto ${i + 1}`} onClick={() => onChange(pontos.filter((_, k) => k !== i))} className="grid size-8 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-sunken">
              <X className="size-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-4 gap-1">
            {(["x", "y", "z"] as const).map((eixo, k) => (
              <Num key={eixo} rotulo={eixo} valor={p.p[k]} min={-3} max={3} onChange={(n) => onChange(pontos.map((q, j) => (j === i ? { ...q, p: q.p.map((c, m) => (m === k ? n : c)) as Ponto["p"] } : q)))} />
            ))}
            <Num rotulo="giro" valor={p.r} passo={15} min={-180} max={180} onChange={(n) => onChange(pontos.map((q, j) => (j === i ? { ...q, r: n } : q)))} />
          </div>
        </div>
      ))}
    </Bloco>
  );
}

function ImagemPoster({ url, onChange }: { url: string | null; onChange: (u: string | null) => void }) {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const enviar = async (arquivo: File) => {
    setEnviando(true);
    setErro(null);
    try {
      const fd = new FormData();
      fd.set("arquivo", arquivo);
      fd.set("tipo", "poster");
      const r = await fetch("/admin/quarto/imagem", { method: "POST", body: fd });
      const j = (await r.json()) as { url?: string; erro?: string };
      if (j.url) onChange(j.url);
      else setErro(j.erro ?? "Não deu para enviar.");
    } catch {
      setErro("Não deu para enviar.");
    } finally {
      setEnviando(false);
    }
  };
  return (
    <div className="flex flex-col gap-1 text-[0.75rem] font-semibold text-ink-soft">
      Imagem (pôster, quadro, tela)
      <div className="flex items-center gap-2">
        {url ? <img src={url} alt="" className="size-12 rounded-md border border-line object-cover" /> : <span className="grid size-12 place-items-center rounded-md border border-dashed border-line"><ImagePlus className="size-5" aria-hidden /></span>}
        <label className={`inline-flex h-8 cursor-pointer items-center rounded-full border border-line px-3 text-[0.78rem] text-ink hover:bg-sunken ${enviando ? "opacity-50" : ""}`}>
          {enviando ? "Enviando…" : url ? "Trocar" : "Enviar"}
          <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" disabled={enviando} onChange={(e) => { const a = e.target.files?.[0]; if (a) void enviar(a); e.target.value = ""; }} />
        </label>
        {url && <button type="button" onClick={() => onChange(null)} className="text-[0.75rem] text-ink-soft underline">Tirar</button>}
      </div>
      <p className="font-normal">Só arte própria ou com licença.</p>
      {erro && <p className="text-brand dark:text-glow">{erro}</p>}
    </div>
  );
}

/** Tampo (aceita itens pequenos em cima) e "item pequeno" (vai em cima de tampos). Entrega 4. */
function Tampo({ dados, topo, onChange }: { dados: Dados; topo: number; onChange: (p: Partial<Dados>) => void }) {
  const ligado = dados.surfaceH !== null;
  const celulas = lerCelulasTampo(dados.surfaceCells, dados.w, dados.d);
  const ativa = (i: number, j: number) => celulas.some((c) => c[0] === i && c[1] === j);
  const alternar = (i: number, j: number) => {
    const nova = ativa(i, j) ? celulas.filter((c) => c[0] !== i || c[1] !== j) : [...celulas, [i, j] as [number, number]];
    onChange({ surfaceCells: nova.length ? escreverCelulasTampo(nova, dados.w, dados.d) : "" });
  };
  const podePequeno = dados.w === 1 && dados.d === 1 && dados.h <= 2 && !ligado;
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-line p-2.5">
      <label className="flex items-center gap-2 text-[0.85rem]">
        <input type="checkbox" checked={ligado} disabled={dados.small} onChange={(e) => onChange(e.target.checked ? { surfaceH: Math.min(Math.max(0.1, topo), dados.h * 0.5 + 0.05), surfaceCells: null } : { surfaceH: null, surfaceCells: null })} className="size-4 accent-[var(--brand)]" />
        Aceita itens em cima (tampo)
      </label>
      {ligado && (
        <>
          <div className="flex items-end gap-2">
            <div className="w-24">
              <Num rotulo="Altura do tampo (m)" valor={dados.surfaceH ?? 0} min={0.1} max={2.4} onChange={(n) => onChange({ surfaceH: n })} />
            </div>
            <button type="button" onClick={() => onChange({ surfaceH: Math.min(Math.max(0.1, topo), 2.4) })} className="h-8 rounded-full border border-line px-2.5 text-[0.72rem] font-semibold text-ink-soft hover:text-ink">
              Usar o topo do item
            </button>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[0.75rem] font-semibold text-ink-soft">Células do tampo</span>
            <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${dados.w}, 28px)` }}>
              {Array.from({ length: dados.d }, (_, j) =>
                Array.from({ length: dados.w }, (_, i) => (
                  <button key={`${i},${j}`} type="button" aria-label={`Célula ${i + 1}, ${j + 1}`} aria-pressed={ativa(i, j)} onClick={() => alternar(i, j)} className={`size-7 rounded-md border ${ativa(i, j) ? "border-[#2f9e6c] bg-[#4cc98f]" : "border-line bg-sunken"}`} />
                )),
              )}
            </div>
            <p className="text-[0.72rem] text-ink-soft">Fundo em cima. Desligue as células onde já há algo no tampo.</p>
          </div>
        </>
      )}
      <label className={`flex items-center gap-2 text-[0.85rem] ${podePequeno || dados.small ? "" : "opacity-50"}`} title={podePequeno ? undefined : "Só para itens 1 × 1, até 2 de altura e sem tampo."}>
        <input type="checkbox" checked={dados.small} disabled={!podePequeno && !dados.small} onChange={(e) => onChange({ small: e.target.checked })} className="size-4 accent-[var(--brand)]" />
        Item pequeno (vai em cima de mesas e estantes)
      </label>
    </div>
  );
}

/** Escala e deslocamento para a caixa do arquivo caber nas células (base no chão, centro na pegada; parede: costas na parede). */
function ajustarGlb(g: Glb, t: { w: number; d: number; h: number; parede: boolean }): Pick<Glb, "escala" | "desloc"> {
  const c = caixaDoGlb({ ...g, escala: 1, desloc: [0, 0, 0] });
  const tam = [c.max[0] - c.min[0], c.max[1] - c.min[1], c.max[2] - c.min[2]].map((x) => Math.max(x, 1e-6));
  const alvo = [t.w * CELULA - 0.04, t.parede ? t.h * NIVEL_PAREDE - 0.02 : t.h * CELULA - 0.02, t.d * CELULA - (t.parede ? 0.02 : 0.04)];
  const escala = Math.min(20, Math.max(0.01, Math.floor(Math.min(alvo[0] / tam[0], alvo[1] / tam[1], alvo[2] / tam[2]) * 1000) / 1000));
  const c2 = caixaDoGlb({ ...g, escala, desloc: [0, 0, 0] });
  const desloc: [number, number, number] = [r3(-(c2.min[0] + c2.max[0]) / 2), r3(-c2.min[1]), r3(t.parede ? -c2.min[2] : -(c2.min[2] + c2.max[2]) / 2)];
  return { escala, desloc };
}

function Medidor({ rotulo, valor, max, unidade }: { rotulo: string; valor: number; max: number; unidade?: string }) {
  const k = Math.min(1, valor / max);
  return (
    <div className="flex flex-col gap-1">
      <div className="flex justify-between text-[0.75rem] font-semibold text-ink-soft">
        <span>{rotulo}</span>
        <span className="tabular-nums">
          {valor.toLocaleString("pt-BR")} / {max.toLocaleString("pt-BR")}
          {unidade ? ` ${unidade}` : ""}
        </span>
      </div>
      <div className="h-1.5 rounded-full bg-sunken">
        <div className={`h-full rounded-full ${k > 0.8 ? "bg-warn" : "bg-ok"}`} style={{ width: `${k * 100}%` }} />
      </div>
    </div>
  );
}

/** Bloco "Arquivo 3D": enviar o .glb (conferido no servidor), medidores, encaixe no tamanho em células. */
function ArquivoGlb({ modelo, url, alvo, onArquivo, onGlb }: { modelo: Modelo; url: string | null; alvo: { w: number; d: number; h: number; parede: boolean }; onArquivo: (url: string, g: Glb) => void; onGlb: (g: Partial<Glb>) => void }) {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [nome, setNome] = useState<string | null>(null);
  const [texturas, setTexturas] = useState<number | null>(null);
  const [arrastando, setArrastando] = useState(false);
  const g = modelo.glb;

  const enviar = async (arquivo: File) => {
    setEnviando(true);
    setErro(null);
    try {
      const fd = new FormData();
      fd.set("arquivo", arquivo);
      const r = await fetch("/admin/quarto/arquivo", { method: "POST", body: fd });
      const j = (await r.json()) as { url?: string; info?: { tris: number; bytes: number; texturas?: number }; erro?: string };
      if (!j.url || !j.info) {
        setErro(j.erro ?? "Não deu para enviar.");
        return;
      }
      // o navegador abre o arquivo para medir a caixa (o 3D vem por lazy)
      const { carregarGlb } = await import("~/components/mundo/3d/glb");
      const bruto = await carregarGlb(j.url);
      const novo: Glb = { tris: j.info.tris, bytes: j.info.bytes, caixa: { min: bruto.caixa.min.map(r3) as [number, number, number], max: bruto.caixa.max.map(r3) as [number, number, number] }, escala: 1, desloc: [0, 0, 0], giro: 0, contorno: true };
      onArquivo(j.url, { ...novo, ...ajustarGlb(novo, alvo) });
      setNome(arquivo.name);
      setTexturas(j.info.texturas ?? 0);
    } catch {
      setErro("Não consegui abrir este .glb no navegador.");
    } finally {
      setEnviando(false);
    }
  };

  const zona = (
    <label
      onDragOver={(e) => (e.preventDefault(), setArrastando(true))}
      onDragLeave={() => setArrastando(false)}
      onDrop={(e) => {
        e.preventDefault();
        setArrastando(false);
        const a = e.dataTransfer.files?.[0];
        if (a) void enviar(a);
      }}
      className={`flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed p-5 text-center ${arrastando ? "border-brand/60 bg-brand-soft" : "border-line bg-sunken"}`}
    >
      {enviando ? <Loader2 className="size-8 animate-spin text-ink-soft" aria-hidden /> : <Box className="size-8 text-ink-soft" aria-hidden />}
      <span className="text-[0.85rem]">{enviando ? "Conferindo o arquivo…" : <>Solte o .glb aqui ou <b className="underline">escolha um arquivo</b></>}</span>
      <input type="file" accept=".glb,model/gltf-binary" className="sr-only" disabled={enviando} onChange={(e) => { const a = e.target.files?.[0]; if (a) void enviar(a); e.target.value = ""; }} />
    </label>
  );

  return (
    <Bloco titulo="Arquivo 3D">
      {!g || !url ? (
        <>
          {zona}
          <p className="text-[0.72rem] text-ink-soft">Até 300 KB e 6.000 triângulos, sem animação. Texturas em PNG, JPEG ou WebP, dentro do arquivo. Prepare no gltf.report com compressão meshopt e texturas WebP de até 512 px.</p>
        </>
      ) : (
        <>
          <div className="flex items-center gap-2 text-[0.82rem]">
            <span className="min-w-0 flex-1 truncate font-semibold">{nome ?? url.split("/").pop()}</span>
            <label className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-line px-2.5 text-[0.75rem] font-semibold text-ink-soft hover:text-ink">
              {enviando ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : <RefreshCw className="size-3.5" aria-hidden />} Trocar
              <input type="file" accept=".glb,model/gltf-binary" className="sr-only" disabled={enviando} onChange={(e) => { const a = e.target.files?.[0]; if (a) void enviar(a); e.target.value = ""; }} />
            </label>
          </div>
          <Medidor rotulo="Tamanho" valor={Math.round(g.bytes / 1024)} max={300} unidade="KB" />
          <Medidor rotulo="Triângulos" valor={g.tris} max={6000} />
          {texturas !== null && <p className="text-[0.75rem] text-ink-soft">{texturas ? `Texturas: ${texturas}` : "Sem textura (as cores vêm dos materiais)"}</p>}
          <Botao icone={Maximize2} className="!h-9 w-full" onClick={() => onGlb(ajustarGlb(g, alvo))}>
            Ajustar ao tamanho
          </Botao>
          <div className="grid grid-cols-[1fr_auto] items-end gap-2">
            <Num rotulo="Escala" valor={g.escala} min={0.01} max={20} onChange={(escala) => onGlb({ escala })} />
            <Botao icone={RotateCw} className="!h-8" onClick={() => onGlb({ giro: (g.giro + 1) % 4 })}>
              Girar 90°
            </Botao>
          </div>
          <Trio rotulo="Deslocamento (m)" valor={g.desloc} min={-3} max={3} onChange={(desloc) => onGlb({ desloc })} />
          <p className="text-[0.72rem] text-ink-soft tabular-nums">
            {(() => {
              const c = caixaDoGlb(g);
              return `${[c.max[0] - c.min[0], c.max[1] - c.min[1], c.max[2] - c.min[2]].map((x) => x.toFixed(2).replace(".", ",")).join(" × ")} m`;
            })()}
          </p>
        </>
      )}
      {erro && <Aviso tom="erro">{erro}</Aviso>}
    </Bloco>
  );
}
