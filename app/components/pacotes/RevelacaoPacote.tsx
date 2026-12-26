// Primeiro o pacotinho fechado (Pacotinho.tsx), que a pessoa rasga. Depois, a revelação no formato do antigo: pilha de figurinhas em que cada toque descarta a de cima, fundo e brilho
// seguem a raridade da figurinha do topo, "Pular tudo" e um resumo no fim. Tela cheia; Esc fecha.
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router";
import { ChevronRight, Crown, Sparkles, X, Zap } from "lucide-react";
import { RARITIES, RARITY_LABEL, type Rarity } from "~/lib/stickers";
import { useInclinar } from "~/lib/use-inclinar";
import type { ResultadoPacote, Sorteada } from "~/server/stickers/pacotes.server";
import { Carta, type Foil } from "~/components/Carta";
import { Pacotinho } from "./Pacotinho";
import type { AlbumDoPacote } from "./PelePacote";
import { VenderDoPacote } from "./Repetidas";
import type { PorRaridade } from "~/lib/economia/venda";

const nf = new Intl.NumberFormat("pt-BR");
const GRUPAR_A_PARTIR_DE = 30;

const FUNDO: Record<Rarity, string> = {
  lendario: "from-yellow-500/30 via-amber-600/10 to-black/90",
  epico: "from-fuchsia-600/25 via-purple-700/10 to-black/90",
  raro: "from-sky-500/20 via-indigo-700/10 to-black/90",
  comum: "from-slate-700/20 via-slate-900/40 to-black/90",
};
const BRILHO: Record<Rarity, string> = {
  lendario: "shadow-[0_0_80px_18px_rgba(250,204,21,0.65)]",
  epico: "shadow-[0_0_45px_10px_rgba(217,70,239,0.45)]",
  raro: "shadow-[0_0_30px_6px_rgba(56,189,248,0.35)]",
  comum: "",
};

/** A carta da série no tamanho do espaço do pai. */
const Arte = ({ f, foil = "parado" }: { f: Sorteada; foil?: Foil }) => <Carta raridade={f.rarity as Rarity} nome={f.name ?? "Figurinha"} anime={f.anime} numero={f.numero} src={f.thumb} foil={foil} />;

function Novo({ grande = false }: { grande?: boolean }) {
  return grande ? (
    <span className="absolute top-3 right-3 z-20 inline-flex">
      <span aria-hidden className="absolute inset-0 -m-1 animate-pulse rounded-md bg-emerald-400/70 blur-md motion-reduce:animate-none" />
      <span className="relative inline-flex items-center gap-1 rounded-md bg-gradient-to-r from-emerald-300 via-emerald-400 to-teal-500 px-2 py-0.5 text-[11px] font-extrabold tracking-widest text-emerald-950 uppercase shadow-[0_0_18px_rgba(16,185,129,0.85)] ring-1 ring-white/60">
        <Sparkles className="size-3" aria-hidden /> Novo
      </span>
    </span>
  ) : (
    <span className="absolute top-1 left-1 z-10 rounded-md bg-gradient-to-r from-emerald-400 to-teal-500 px-1.5 py-0.5 text-[11px] font-extrabold tracking-wider text-emerald-950 uppercase shadow ring-1 ring-white/40">Novo</span>
  );
}

/** Uma figurinha da pilha. É o mesmo elemento do fundo até sair: trocar o elemento quando ela vira a de cima mataria a animação de vir para a frente.
    A de cima (p = 0) gira com o mouse ou o dedo; arrastar só mexe nela, o toque é que chama a próxima. */
function CartaDaPilha({ rotulo, p, chega, brilho, estilo, onToque, children }: { rotulo: string; p: number; /** Veio de trás (a primeira já nasce em cima). */ chega: boolean; /** Sombra colorida: vai na parte que gira, senão sobra um vão escuro atrás. */ brilho: string; estilo: CSSProperties; onToque: () => void; children: ReactNode }) {
  const ref = useInclinar<HTMLButtonElement>(p === 0);
  const inicio = useRef({ x: 0, y: 0, arrastou: false });
  return (
    <button
      ref={ref}
      type="button"
      aria-label={rotulo}
      aria-hidden={p !== 0}
      tabIndex={p === 0 ? 0 : -1}
      className={`pilha-carta ${p === 0 ? `cursor-pointer touch-none ${chega ? "pilha-chega" : ""}` : "pointer-events-none"}`}
      style={estilo}
      onPointerDown={(e) => {
        inicio.current = { x: e.clientX, y: e.clientY, arrastou: false };
      }}
      onPointerMove={(e) => {
        if (e.buttons && Math.hypot(e.clientX - inicio.current.x, e.clientY - inicio.current.y) > 10) inicio.current.arrastou = true;
      }}
      onClick={(e) => {
        const arrastou = e.detail > 0 && inicio.current.arrastou; // detail 0 = teclado
        inicio.current.arrastou = false;
        if (!arrastou) onToque();
      }}
    >
      <span className={`inclina absolute inset-0 block rounded-[14px] transition-shadow duration-500 ${brilho}`}>{children}</span>
    </button>
  );
}

export function RevelacaoPacote({ r, album, venda, onVendeu, onFechar, onOutro }: { r: ResultadoPacote; /** Preço de cada repetida; sem ele o resumo não oferece a venda. */ venda?: PorRaridade; onVendeu?: () => void; album?: AlbumDoPacote | null; onFechar: () => void; onOutro?: () => void }) {
  const lista = r.figurinhas;
  // fechado: o pacotinho inteiro · saindo: rasgou, ele desce e as figurinhas sobem · aberto: só as figurinhas.
  const [fase, setFase] = useState<"fechado" | "saindo" | "aberto">("fechado");
  const [indice, setIndice] = useState(0);
  const [fim, setFim] = useState(false);
  const ultimoToque = useRef(0);

  function proxima() {
    // O intervalo evita que um toque duplo sem querer pule uma figurinha.
    if (fim || fase !== "aberto" || indice >= lista.length || performance.now() - ultimoToque.current < 280) return;
    ultimoToque.current = performance.now();
    setIndice(indice + 1);
  }
  // Depois da última, o resumo espera ela sair da tela.
  useEffect(() => {
    if (indice < lista.length) return;
    const t = window.setTimeout(() => setFim(true), 420);
    return () => window.clearTimeout(t);
  }, [indice, lista.length]);
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") onFechar();
      else if (e.key === "Enter" || e.key === " " || e.key === "ArrowRight") {
        if (fim || fase !== "aberto") return; // no pacotinho, o Enter é dele
        e.preventDefault();
        proxima();
      }
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  });
  useEffect(() => {
    if (fase !== "saindo") return;
    const t = window.setTimeout(() => setFase("aberto"), 950);
    return () => window.clearTimeout(t);
  }, [fase]);
  // As primeiras artes baixam enquanto a pessoa rasga.
  useEffect(() => {
    for (const f of lista.slice(0, 6)) if (f.thumb) new Image().src = f.thumb;
  }, [lista]);
  useEffect(() => {
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = antes;
    };
  }, []);

  const resumo = useMemo(() => {
    if (lista.length <= GRUPAR_A_PARTIR_DE) return lista.map((f) => ({ f, n: 1, novo: f.novo }));
    const m = new Map<string, { f: Sorteada; n: number; novo: boolean }>();
    for (const f of lista) {
      const c = m.get(f.id);
      if (c) {
        c.n++;
        c.novo = c.novo || f.novo;
      } else m.set(f.id, { f, n: 1, novo: f.novo });
    }
    return [...m.values()].sort((a, b) => RARITIES.indexOf(b.f.rarity as Rarity) - RARITIES.indexOf(a.f.rarity as Rarity) || Number(b.novo) - Number(a.novo));
  }, [lista]);

  const repetidas = lista.filter((f) => !f.novo);

  if (typeof document === "undefined") return null;
  const topo = lista[Math.min(indice, lista.length - 1)];
  const fechado = fase === "fechado" && !fim;
  // Com o pacote fechado o fundo não entrega o que vem dentro.
  const humor: Rarity = fechado ? "comum" : ((topo?.rarity as Rarity) ?? "comum");
  const raios = humor === "lendario" && !fim;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Resultado do pacote">
      <div className={`absolute inset-0 bg-gradient-to-b ${FUNDO[r.dourado && !fim ? "lendario" : humor]} backdrop-blur-md transition-colors duration-500`} onClick={fim ? onFechar : undefined} />
      {raios && (
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute top-1/2 left-1/2 h-[180vmax] w-[180vmax] -translate-x-1/2 -translate-y-1/2 animate-[spin_24s_linear_infinite] opacity-50 motion-reduce:animate-none" style={{ backgroundImage: "repeating-conic-gradient(from 0deg, rgba(255,215,0,0.45) 0deg 5deg, transparent 5deg 16deg)", maskImage: "radial-gradient(circle, black 0%, transparent 60%)", WebkitMaskImage: "radial-gradient(circle, black 0%, transparent 60%)" }} />
          <div className="absolute top-1/2 left-1/2 size-[60vmin] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl" style={{ background: "radial-gradient(circle, rgba(253,224,71,0.55) 0%, rgba(250,204,21,0.25) 35%, transparent 70%)" }} />
        </div>
      )}

      <div className="absolute inset-x-0 top-4 z-30 flex items-center justify-between px-4">
        <div className="text-white/90">
          <p className="text-[11px] tracking-[0.22em] uppercase opacity-70">{r.dourado ? "Pacote dourado!" : fechado ? "Seu pacote" : "Resultado do pacote"}</p>
          <p className="font-display text-lg font-bold">{fim ? `${lista.length} ${lista.length === 1 ? "figurinha obtida" : "figurinhas obtidas"}` : fechado ? "Rasgue para abrir" : `${Math.min(indice + 1, lista.length)} / ${lista.length}`}</p>
        </div>
        <div className="flex items-center gap-2">
          {!fim && (lista.length > 1 || fechado) && (
            <button type="button" onClick={() => setFim(true)} className="min-h-9 rounded-full border border-white/20 px-3 py-1.5 text-xs font-semibold text-white/80 backdrop-blur hover:border-white/50 hover:text-white">
              Pular tudo
            </button>
          )}
          <button type="button" onClick={onFechar} aria-label="Fechar" className="inline-flex size-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20">
            <X className="size-5" aria-hidden />
          </button>
        </div>
      </div>

      {!fim && fase !== "aberto" && (
        <div className={`absolute inset-0 z-20 grid place-items-center overflow-hidden ${fechado ? "" : "pointer-events-none"}`}>
          <Pacotinho r={r} album={album} onRasgou={() => setFase("saindo")} />
        </div>
      )}

      {!fim && !fechado && (
        <div className={`relative z-10 aspect-[3/4] w-[min(78vw,340px,calc((100dvh-13rem)*0.75))] ${fase === "saindo" ? "sai-do-pacote" : ""}`}>
          {lista.map((f, k) => {
            const p = k - indice; // 0 é a de cima; negativo já saiu
            if (p < -2 || p > 5) return null;
            const r = f.rarity as Rarity;
            const lado = k % 2 ? 1 : -1; // cada uma fica no próprio lado da pilha até vir para o meio
            const transform = p < 0 ? `translateX(${lado * 140}%) rotate(${lado * 25}deg)` : p === 0 ? "none" : `translate(${lado * (16 + p * 6)}px, ${p * 10}px) rotate(${lado * Math.min(2 + p * 1.2, 6)}deg) scale(${1 - p * 0.055})`;
            return (
              <CartaDaPilha key={k} rotulo={`Próxima figurinha (${f.name ?? "figurinha"})`} p={p} chega={k > 0} brilho={p <= 0 ? BRILHO[r] : ""} estilo={{ transform, opacity: p < 0 || p > 4 ? 0 : 1, zIndex: 50 - p }} onToque={proxima}>
                <Arte f={f} foil={p === 0 ? "vivo" : "parado"} />
                <span aria-hidden className="pilha-sombra" style={{ opacity: Math.max(0, Math.min(p * 0.18, 0.7)) }} />
                {p <= 0 && r === "lendario" && (
                  <span className="absolute -top-7 left-1/2 z-20 inline-flex -translate-x-1/2 items-center gap-1 rounded-full bg-yellow-400 px-3 py-1 text-[11px] font-extrabold tracking-widest text-yellow-950 uppercase shadow-lg">
                    <Sparkles className="size-3" aria-hidden /> Lendária!
                  </span>
                )}
                {p <= 0 && f.novo && <Novo grande />}
              </CartaDaPilha>
            );
          })}
        </div>
      )}

      {!fim && (
        <div className="absolute inset-x-0 bottom-8 z-10 text-center">
          <p className="inline-flex items-center gap-2 text-xs text-white/80 sm:text-sm">
            {fechado ? "Arraste para o lado para rasgar" : `Mexa para ver o brilho, toque para ${indice >= lista.length - 1 ? "o resumo" : "a próxima"}`} <ChevronRight className="size-4 animate-pulse motion-reduce:animate-none" aria-hidden />
          </p>
        </div>
      )}

      {fim && (
        <div className="relative z-10 mx-3 flex max-h-[calc(100dvh-8rem)] w-[calc(100%-1.5rem)] max-w-md flex-col rounded-2xl border-2 border-brand/40 bg-surface/95 p-4 text-ink backdrop-blur sm:p-6">
          <div className="mb-3 flex shrink-0 flex-wrap items-center justify-between gap-2 sm:mb-4">
            <h2 className="inline-flex items-center gap-2 font-display text-lg font-bold sm:text-xl">
              {r.dourado ? <Crown className="size-5 text-coin" aria-hidden /> : <Sparkles className="size-5 text-coin" aria-hidden />} {r.dourado ? "Pacote dourado!" : "Resumo do pacote"}
            </h2>
            <span className="inline-flex items-center gap-1 text-sm font-bold text-brand sm:text-base dark:text-glow">
              <Zap className="size-4" aria-hidden /> +{nf.format(r.xp)} XP
            </span>
          </div>
          <ul className="-mx-1 grid min-h-0 grid-cols-3 gap-2 overflow-y-auto px-1 pb-1">
            {resumo.map((it, k) => (
              <li key={`${it.f.id}-${k}`} className="relative aspect-[3/4]" title={`${it.f.name ?? "Figurinha"} · ${RARITY_LABEL[it.f.rarity as Rarity]}`}>
                <Arte f={it.f} />
                {it.novo && <Novo />}
                {it.n > 1 && <span className="absolute top-1 right-1 z-10 rounded-md bg-black/80 px-1.5 py-0.5 text-[11px] font-extrabold text-white">×{it.n}</span>}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[0.9rem] text-ink-soft">
            {r.novas} {r.novas === 1 ? "nova" : "novas"} · {r.fragmentos} {r.fragmentos === 1 ? "repetida" : "repetidas"} (+{r.fragmentos} {r.fragmentos === 1 ? "fragmento" : "fragmentos"})
          </p>
          {repetidas.length > 0 && venda && (
            <VenderDoPacote repetidas={repetidas} venda={venda} onVendeu={onVendeu} />
          )}
          {r.albumCompleto && (
            <p className="mt-2 rounded-xl bg-coin-soft px-3 py-2 text-[0.9rem] font-bold text-coin">
              Álbum “{r.albumCompleto.nome}” completo! +{nf.format(r.albumCompleto.coins)} AP Coins · +{nf.format(r.albumCompleto.xp)} XP
            </p>
          )}
          <div className="mt-4 flex shrink-0 flex-wrap items-center justify-end gap-2">
            <Link to="/notificacoes" onClick={onFechar} className="mr-auto text-[0.8rem] text-ink-soft underline">
              Ver notificações
            </Link>
            {onOutro && (
              <button type="button" onClick={onOutro} className="min-h-10 rounded-lg bg-gradient-brand px-4 py-2 text-sm font-bold shadow-glow hover:opacity-90">
                Abrir outro
              </button>
            )}
            <button type="button" onClick={onFechar} autoFocus className="min-h-10 rounded-lg border border-line bg-surface px-4 py-2 text-sm font-bold hover:bg-sunken">
              Fechar
            </button>
          </div>
        </div>
      )}
    </div>,
    document.body,
  );
}
