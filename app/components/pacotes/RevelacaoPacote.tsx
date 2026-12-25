// Primeiro o pacotinho fechado (Pacotinho.tsx), que a pessoa rasga. Depois, a revelação no formato do antigo: pilha de figurinhas em que cada toque descarta a de cima, fundo e brilho
// seguem a raridade da figurinha do topo, "Pular tudo" e um resumo no fim. Tela cheia; Esc fecha.
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router";
import { ChevronRight, Crown, Sparkles, X, Zap } from "lucide-react";
import { RARITIES, RARITY_LABEL, type Rarity } from "~/lib/stickers";
import { useInclinar } from "~/lib/use-inclinar";
import type { ResultadoPacote, Sorteada } from "~/server/stickers/pacotes.server";
import { Carta3d, tem3d } from "~/components/Carta3d";
import { Pacotinho } from "./Pacotinho";
import type { AlbumDoPacote } from "./PelePacote";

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

/** A figurinha em si (moldura de raridade, brilho, nome embaixo). Ocupa o espaço do pai. `foil`: "vivo" segue o ponteiro; "parado" não anima. */
function Arte({ f, mostrarNome = true, foil }: { f: Sorteada; mostrarNome?: boolean; foil?: "vivo" | "parado" }) {
  const r = f.rarity as Rarity;
  if (tem3d(r))
    return (
      <Carta3d raridade={r} src={f.thumb} leve={foil !== "vivo"}>
        {mostrarNome && (
          <span className="rotulo-nome absolute inset-x-0 bottom-0 p-2 text-left">
            <span className="line-clamp-2 block text-xs leading-tight font-semibold text-white drop-shadow-sm">{f.name ?? "Figurinha"}</span>
            <span className="block text-[11px] font-bold tracking-wider text-white/80 uppercase">{RARITY_LABEL[r]}</span>
          </span>
        )}
      </Carta3d>
    );
  return (
    <span className={`sticker-frame sticker-frame--${r} ${r === "comum" ? "" : `sticker-foil--${r}`} ${foil ? `foil-${foil}` : ""} absolute inset-0 block`}>
      {f.thumb ? <img src={f.thumb} alt="" draggable={false} className="absolute inset-0 size-full object-cover" /> : <span className="absolute inset-0 grid place-items-center bg-[#181818] text-5xl font-extrabold text-white/50">?</span>}
      <span className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-2/5 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
      <span className="absolute top-1.5 left-1.5 z-[3] rounded border border-white/30 bg-black/60 px-1.5 py-0.5 text-[11px] font-bold tracking-wider text-white uppercase">{RARITY_LABEL[r][0]}</span>
      {foil === "vivo" && <span aria-hidden className="foil-reflexo" />}
      {mostrarNome && (
        <span className="absolute inset-x-0 bottom-0 z-[4] p-2 text-left">
          <span className="line-clamp-2 block text-xs leading-tight font-semibold text-white drop-shadow-sm">{f.name ?? "Figurinha"}</span>
          <span className="block text-[11px] font-bold tracking-wider text-white/80 uppercase">{RARITY_LABEL[r]}</span>
        </span>
      )}
    </span>
  );
}

function Novo({ grande = false }: { grande?: boolean }) {
  return grande ? (
    <span className="absolute top-2 left-2 z-20 inline-flex">
      <span aria-hidden className="absolute inset-0 -m-1 animate-pulse rounded-md bg-emerald-400/70 blur-md motion-reduce:animate-none" />
      <span className="relative inline-flex items-center gap-1 rounded-md bg-gradient-to-r from-emerald-300 via-emerald-400 to-teal-500 px-2 py-0.5 text-[11px] font-extrabold tracking-widest text-emerald-950 uppercase shadow-[0_0_18px_rgba(16,185,129,0.85)] ring-1 ring-white/60">
        <Sparkles className="size-3" aria-hidden /> Novo
      </span>
    </span>
  ) : (
    <span className="absolute top-1 left-1 z-10 rounded-md bg-gradient-to-r from-emerald-400 to-teal-500 px-1.5 py-0.5 text-[11px] font-extrabold tracking-wider text-emerald-950 uppercase shadow ring-1 ring-white/40">Novo</span>
  );
}

/** A figurinha de cima da pilha: gira com o mouse ou o dedo. Arrastar só mexe nela; o toque é que chama a próxima. */
function Topo({ rotulo, classe, em3d, brilho, estilo, onToque, children }: { rotulo: string; classe: string; em3d: boolean; /** Sombra colorida: vai na parte que gira, senão sobra um vão escuro atrás. */ brilho: string; estilo: CSSProperties; onToque: () => void; children: ReactNode }) {
  const ref = useInclinar<HTMLButtonElement>();
  const inicio = useRef({ x: 0, y: 0, arrastou: false });
  return (
    <button
      ref={ref}
      type="button"
      aria-label={rotulo}
      className={classe}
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
      <span className={`inclina absolute inset-0 block ${em3d ? "inclina--3d" : `rounded-[14px] ${brilho}`}`}>{children}</span>
    </button>
  );
}

export function RevelacaoPacote({ r, album, onFechar, onOutro }: { r: ResultadoPacote; album?: AlbumDoPacote | null; onFechar: () => void; onOutro?: () => void }) {
  const lista = r.figurinhas;
  // fechado: o pacotinho inteiro · saindo: rasgou, ele desce e as figurinhas sobem · aberto: só as figurinhas.
  const [fase, setFase] = useState<"fechado" | "saindo" | "aberto">("fechado");
  const [indice, setIndice] = useState(0);
  const [descarte, setDescarte] = useState<"left" | "right" | null>(null);
  const fim = indice >= lista.length;

  function proxima() {
    if (descarte || fim || fase !== "aberto") return;
    setDescarte(indice >= lista.length - 1 || Math.random() > 0.5 ? "right" : "left");
    window.setTimeout(() => {
      setIndice((i) => i + 1);
      setDescarte(null);
    }, 420);
  }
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

  if (typeof document === "undefined") return null;
  const restantes = lista.slice(indice);
  const topo = restantes[0];
  const fechado = fase === "fechado" && !fim;
  // Com o pacote fechado o fundo não entrega o que vem dentro.
  const humor: Rarity = fechado ? "comum" : ((topo?.rarity as Rarity) ?? "comum");
  const raios = humor === "lendario" && !descarte && !fim;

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
            <button type="button" onClick={() => setIndice(lista.length)} className="min-h-9 rounded-full border border-white/20 px-3 py-1.5 text-xs font-semibold text-white/80 backdrop-blur hover:border-white/50 hover:text-white">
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
          {restantes.slice(0, 5).map((f, i) => {
            const topoDaPilha = i === 0;
            const saindo = topoDaPilha && descarte !== null;
            const dir = i === 0 ? 0 : i % 2 === 1 ? 1 : -1;
            const transform = saindo ? `translateX(${descarte === "right" ? 140 : -140}%) rotate(${descarte === "right" ? 25 : -25}deg)` : `translate(${dir * (6 + i * 4)}px, ${i * 6}px) rotate(${dir * Math.min(2 + i * 1.2, 6)}deg) scale(${1 - i * 0.03})`;
            const base = "absolute inset-0 rounded-[14px] transition-all duration-[420ms] ease-out motion-reduce:transition-none";
            const estilo = { transform, opacity: saindo ? 0 : 1, zIndex: 50 - i };
            if (!topoDaPilha)
              return (
                <div key={`${f.id}-${indice + i}`} aria-hidden className={`${base} pointer-events-none`} style={estilo}>
                  <Arte f={f} foil="parado" />
                </div>
              );
            return (
              <Topo key={`${f.id}-${indice + i}`} rotulo={`Próxima figurinha (${f.name ?? "figurinha"})`} classe={`${base} cursor-pointer touch-none`} em3d={tem3d(f.rarity as Rarity)} brilho={BRILHO[f.rarity as Rarity]} estilo={estilo} onToque={proxima}>
                <Arte f={f} foil="vivo" />
                <span className={`absolute inset-0 z-20 block ${tem3d(f.rarity as Rarity) ? "carta3d-frente" : ""}`}>
                {f.rarity === "lendario" && (
                  <span className="absolute -top-7 left-1/2 z-20 inline-flex -translate-x-1/2 items-center gap-1 rounded-full bg-yellow-400 px-3 py-1 text-[11px] font-extrabold tracking-widest text-yellow-950 uppercase shadow-lg">
                    <Sparkles className="size-3" aria-hidden /> Lendária!
                  </span>
                )}
                {f.novo && <Novo grande />}
                </span>
              </Topo>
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
        <div className="relative z-10 mx-3 flex max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-2xl flex-col rounded-2xl border-2 border-brand/40 bg-surface/95 p-4 text-ink backdrop-blur sm:p-6">
          <div className="mb-3 flex shrink-0 flex-wrap items-center justify-between gap-2 sm:mb-4">
            <h2 className="inline-flex items-center gap-2 font-display text-lg font-bold sm:text-xl">
              {r.dourado ? <Crown className="size-5 text-coin" aria-hidden /> : <Sparkles className="size-5 text-coin" aria-hidden />} {r.dourado ? "Pacote dourado!" : "Resumo do pacote"}
            </h2>
            <span className="inline-flex items-center gap-1 text-sm font-bold text-brand sm:text-base dark:text-glow">
              <Zap className="size-4" aria-hidden /> +{nf.format(r.xp)} XP
            </span>
          </div>
          <ul className="-mx-1 grid min-h-0 grid-cols-3 gap-2 overflow-y-auto px-1 pb-1 sm:grid-cols-4 sm:gap-3 md:grid-cols-5">
            {resumo.map((it, k) => (
              <li key={`${it.f.id}-${k}`} className="relative aspect-[3/4]" title={`${it.f.name ?? "Figurinha"} · ${RARITY_LABEL[it.f.rarity as Rarity]}`}>
                <Arte f={it.f} mostrarNome={false} />
                {it.novo && <Novo />}
                {it.n > 1 && <span className="absolute top-1 right-1 z-10 rounded-md bg-black/80 px-1.5 py-0.5 text-[11px] font-extrabold text-white">×{it.n}</span>}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[0.9rem] text-ink-soft">
            {r.novas} {r.novas === 1 ? "nova" : "novas"} · {r.fragmentos} {r.fragmentos === 1 ? "repetida" : "repetidas"} (+{r.fragmentos} {r.fragmentos === 1 ? "fragmento" : "fragmentos"})
          </p>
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
