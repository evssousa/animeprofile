// Aba "Quarto" da gaveta (chão, paredes, clima e tamanho) e os conjuntos prontos da loja. Tocar num estilo que a pessoa não tem só mostra
// no palco; a compra fica na barra. docs/plano-quarto-otaku-2.md
import { useEffect, useRef, useState } from "react";
import { Check, ChevronLeft, Loader2, Maximize } from "lucide-react";
import { Moeda } from "~/components/recompensas/Bau";
import { PALETA_CHAO, PALETA_PAREDE } from "~/lib/mundo/categorias";
import { contaDoConjunto, type Conjunto } from "~/lib/mundo/conjuntos";
import { LADO, LISTAS, PAPEIS, PISOS, pintarEstilo, produtoEstilo, TAMANHOS, type EstiloDoQuarto, type TipoEstilo } from "~/lib/mundo/estilos";
import type { Estilo } from "~/lib/mundo/lugar";
import { Categoria, GRADE, Miniatura, Preco, Trilho } from "./pecas";
import { Bolinha, CorLivre, Titulo } from "./SeletorCores";

export type ConjuntoDaLoja = Omit<Conjunto, "itens"> & { itens: { id: number; slug: string; nome: string; preco: number; thumbUrl: string | null }[]; ate: string | null };
export type LojaDeEstilos = { /** Épocas abertas → "até 06/01". */ epocas: Record<string, string>; conjuntos: ConjuntoDaLoja[] };

/** O desenho do piso ou do papel, em pixels, na cor escolhida (2 × 2 quadros). */
export function MiniEstilo({ estilo, cor }: { estilo: EstiloDoQuarto; cor: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const x = ref.current?.getContext("2d");
    if (x) pintarEstilo(x, estilo, cor);
  }, [estilo, cor]);
  return <canvas ref={ref} width={LADO} height={LADO} aria-hidden className="size-full [image-rendering:pixelated]" style={{ background: cor }} />;
}

/** O clima em poucos cubinhos soltos. */
function MiniClima({ cor, vazio }: { cor: string; vazio: boolean }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden className="size-full">
      {!vazio && [[3, 4, 2], [9, 2, 1.4], [14, 6, 2.2], [6, 10, 1.6], [12, 12, 2], [4, 15, 2.2], [16, 15, 1.5], [10, 17, 1.4]].map(([x, y, s]) => <rect key={`${x}-${y}`} x={x} y={y} width={s} height={s} fill={cor} stroke="#2a1f1c" strokeOpacity={0.15} strokeWidth={0.2} />)}
    </svg>
  );
}

type Aba = TipoEstilo | "tamanho";
const ABAS: { id: Aba; nome: string }[] = [{ id: "piso", nome: "Chão" }, { id: "papel", nome: "Paredes" }, { id: "clima", nome: "Clima" }, { id: "tamanho", nome: "Tamanho" }];

export type PropsEstilos = {
  estilo: Estilo;
  tamanho: number;
  /** Códigos pagos que a pessoa pode usar. */
  meus: Set<string>;
  epocas: Record<string, string>;
  /** Código sendo visto no palco sem ter comprado. */
  vendo: string | null;
  saldo?: number;
  onEstilo: (e: Partial<Estilo>) => void;
  /** Escolher um estilo ou tamanho: usa se já é da pessoa; senão, mostra. */
  onEscolher: (codigo: string, muda: Partial<Estilo>, lado?: number) => void;
};

export function GavetaEstilos({ estilo, tamanho, meus, epocas, vendo, saldo, onEstilo, onEscolher }: PropsEstilos) {
  const [aba, setAba] = useState<Aba>("piso");
  const lista = aba === "tamanho" ? [] : LISTAS[aba].filter((e) => !e.epoca || epocas[e.epoca] !== undefined || meus.has(`${aba}:${e.id}`));
  const [campo, nome, paleta] = aba === "piso" ? (["chao", "Cor do chão", PALETA_CHAO] as const) : (["parede", "Cor das paredes", PALETA_PAREDE] as const);
  const atual = (t: TipoEstilo) => estilo[t] ?? LISTAS[t][0].id;
  return (
    <div className="mt-3 flex flex-col gap-4">
      <Trilho rotulo="O que mudar no quarto">
        {ABAS.map((a) => <Categoria key={a.id} ativa={aba === a.id} onClick={() => setAba(a.id)}>{a.nome}</Categoria>)}
      </Trilho>
      {saldo !== undefined && <p className="flex items-center gap-1.5 text-sm text-ink-soft">Você tem <b className="inline-flex items-center gap-1 text-ink tabular-nums"><Moeda className="size-4" />{saldo.toLocaleString("pt-BR")} AP</b></p>}
      {(aba === "piso" || aba === "papel") && (
        <div>
          <Titulo>{nome}</Titulo>
          {/* no celular as cores ficam numa linha só, para os desenhos aparecerem sem rolar */}
          <div className="flex gap-2.5 max-lg:-mx-4 max-lg:overflow-x-auto max-lg:p-1.5 max-lg:px-4 max-lg:[scrollbar-width:none] sm:max-lg:-mx-8 sm:max-lg:px-8 lg:flex-wrap">
            {paleta.map((c) => <Bolinha key={c} cor={c} ativa={estilo[campo] === c} rotulo={`${nome}: ${c}`} onClick={() => onEstilo({ [campo]: c })} />)}
            <CorLivre valor={estilo[campo]} rotulo={`${nome}: outra`} onChange={(c) => onEstilo({ [campo]: c })} />
          </div>
        </div>
      )}
      {aba === "tamanho" ? (
        <ul className="flex flex-col gap-2">
          {TAMANHOS.map((t) => {
            const codigo = `tamanho:${t.lado}`, ativo = vendo ? vendo === codigo : tamanho === t.lado, tem = !t.preco || meus.has(codigo);
            return (
              <li key={t.lado}>
                <button type="button" aria-pressed={ativo} onClick={() => onEscolher(codigo, {}, t.lado)} className={`flex min-h-14 w-full items-center gap-3 rounded-2xl px-4 text-left ${ativo ? "bg-ink text-paper" : "bg-sunken hover:text-link"}`}>
                  <Maximize style={{ width: 8 + t.lado, height: 8 + t.lado }} className="shrink-0" aria-hidden />
                  <span className="flex-1 font-semibold">{t.nome}<span className="block text-xs font-normal opacity-75">{t.lado / 2} por {t.lado / 2} metros</span></span>
                  {tem ? (tamanho === t.lado && <Check className="size-5" aria-hidden />) : <Preco valor={t.preco} />}
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <ul className={GRADE}>
          {lista.map((e) => {
            const codigo = `${aba}:${e.id}`, tem = !e.preco || meus.has(codigo);
            const cor = e.cor ?? (aba === "piso" ? estilo.chao : estilo.parede);
            const muda = { [aba]: e.id, ...(e.cor && aba !== "clima" && atual(aba) !== e.id ? { [campo]: e.cor } : {}) } as Partial<Estilo>;
            return (
              <Miniatura key={codigo} url={null} arte={aba === "clima" ? <MiniClima cor={cor} vazio={e.id === "nenhum"} /> : <MiniEstilo estilo={e} cor={cor} />} nome={tem ? e.nome : `${e.nome}, ${e.preco} AP Coins`} ativo={vendo?.startsWith(`${aba}:`) ? vendo === codigo : atual(aba) === e.id} selo={!tem && e.epoca ? epocas[e.epoca]?.replace(/^a/, "A") : undefined} onClick={() => onEscolher(codigo, muda)}>
                {tem ? e.nome : <Preco valor={e.preco} />}
              </Miniatura>
            );
          })}
        </ul>
      )}
    </div>
  );
}

const desenhoDe = (c: ConjuntoDaLoja) => ({ piso: PISOS.find((p) => p.id === c.piso)!, papel: PAPEIS.find((p) => p.id === c.papel)! });

/** Trilho dos conjuntos no topo da loja: a parede e o chão de verdade, com três móveis na frente. */
export function TrilhoConjuntos({ conjuntos, onVer }: { conjuntos: ConjuntoDaLoja[]; onVer: (id: string) => void }) {
  if (!conjuntos.length) return null;
  return (
    <div className="mt-4 min-w-0">
      <Titulo>Conjuntos prontos, 25% mais baratos</Titulo>
      <Trilho rotulo="Conjuntos prontos">
        {conjuntos.map((c) => (
          <button key={c.id} type="button" onClick={() => onVer(c.id)} className="group relative w-[164px] shrink-0 text-left">
            <Vitrine c={c} className="h-[112px]" />
            {c.ate && <span className="absolute top-1.5 left-1.5 rounded-full bg-white/90 px-2 py-0.5 text-[11px] leading-tight font-bold text-[#7a4a00]">{c.ate.replace(/^a/, "A")}</span>}
            <span className="mt-1.5 block truncate text-sm font-semibold group-hover:text-link">{c.nome}</span>
          </button>
        ))}
      </Trilho>
    </div>
  );
}

function Vitrine({ c, className }: { c: ConjuntoDaLoja; className: string }) {
  const { piso, papel } = desenhoDe(c);
  return (
    <span className={`relative block overflow-hidden rounded-[17px] ${className}`}>
      <span className="absolute inset-0 grid grid-cols-3" aria-hidden>{[0, 1, 2].map((i) => <span key={i} className="aspect-square"><MiniEstilo estilo={papel} cor={c.parede} /></span>)}</span>
      <span className="absolute inset-x-0 bottom-0 grid h-[34%] grid-cols-3 overflow-hidden" aria-hidden>{[0, 1, 2].map((i) => <span key={i} className="aspect-square"><MiniEstilo estilo={piso} cor={c.chao} /></span>)}</span>
      <span className="absolute inset-x-1 bottom-1 flex items-end justify-center">{c.itens.slice(0, 3).map((i, n) => i.thumbUrl && <img key={i.id} src={i.thumbUrl} alt="" loading="lazy" className={`${n ? "-ml-2" : ""} w-[38%] object-contain`} />)}</span>
    </span>
  );
}

/** O conjunto aberto: o que vem nele, o que a pessoa já tem e o preço do que falta. */
export function DetalheConjunto({ c, tem, saldo, ocupado, onVoltar, onComprar }: { c: ConjuntoDaLoja; tem: (chave: string) => boolean; saldo: number; ocupado: boolean; onVoltar: () => void; onComprar: (total: number) => void }) {
  const conta = contaDoConjunto({ ...c, itens: c.itens.map((i) => i.slug) }, (s) => c.itens.find((i) => i.slug === s)!.preco, tem);
  const { piso, papel } = desenhoDe(c);
  return (
    <section aria-label={c.nome} className="min-w-0">
      <button type="button" onClick={onVoltar} className="-ml-1 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-ink-soft hover:text-ink"><ChevronLeft className="size-4" aria-hidden />Voltar à loja</button>
      <h2 className="mt-1 font-display text-xl font-bold">{c.nome}</h2>
      <p className="mt-1 text-sm text-ink-soft">{conta.falta.length ? "O piso e a parede aparecem no quarto. Os móveis vão para Meus móveis." : "Você já tem tudo deste conjunto."}</p>
      {conta.total > 0 && (
        <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-sunken p-3">
          <p className="flex flex-col leading-tight"><s className="text-xs text-ink-soft"><span className="sr-only">Separados: </span>{conta.cheio.toLocaleString("pt-BR")} AP</s><Preco valor={conta.total} /></p>
          <button type="button" disabled={ocupado || saldo < conta.total} onClick={() => onComprar(conta.total)} className="inline-flex h-11 items-center gap-2 rounded-full bg-[#c2352b] px-5 text-sm font-semibold text-white disabled:bg-ink/20 disabled:text-ink">
            {ocupado && <Loader2 className="size-4 animate-spin" aria-hidden />}{saldo < conta.total ? `Faltam ${(conta.total - saldo).toLocaleString("pt-BR")} AP` : "Comprar conjunto"}
          </button>
        </div>
      )}
      <ul className={`${GRADE} mt-4`}>
        {c.itens.map((i) => <Miniatura key={i.id} url={i.thumbUrl} nome={i.nome} ativo={false} selo={tem(i.slug) ? "Já é seu" : undefined} onClick={() => {}}>{i.nome}</Miniatura>)}
        {([[`piso:${c.piso}`, piso, c.chao], [`papel:${c.papel}`, papel, c.parede]] as const).map(([k, e, cor]) => <Miniatura key={k} url={null} arte={<MiniEstilo estilo={e} cor={cor} />} nome={produtoEstilo(k)!.nome} ativo={false} selo={tem(k) ? "Já é seu" : undefined} onClick={() => {}}>{e.nome}</Miniatura>)}
      </ul>
    </section>
  );
}
