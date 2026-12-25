// Moldura do palco 3D (sem three): fundo escuro e quente do QG, checagem de WebGL, carregando e tela cheia. O conteúdo
// 3D vem por lazy, então o three só é baixado nas telas do mundo. docs/plano-quarto-visual-qg.md, "Tokens › Palco".
import { createContext, Suspense, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Loader2, Maximize2, Minimize2, MonitorX } from "lucide-react";

/** Fundo do palco (e das fotos dos quartos): escuro e quente, como o QG. Igual nos temas claro e escuro. */
export const CEU = "radial-gradient(ellipse 120% 90% at 50% 30%, #2b221c 0%, #1a1410 60%, #110d0a 100%)";
/** Fundo claro e suave do dia (voxel chibi: bonecos e móveis sobre creme, com sombra leve). */
export const CEU_CLARO = "radial-gradient(ellipse 120% 90% at 50% 30%, #fcf9f2 0%, #f4efe4 60%, #e7e0d1 100%)";
export const CEU_NOITE = "radial-gradient(ellipse 120% 90% at 50% 30%, #1a1626 0%, #0c0a14 65%, #07060c 100%)";

function temWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") ?? c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Controles claros sobre o palco creme (telas do usuário). O painel continua com os escuros. */
const Claro = createContext(false);
const Cheia = createContext<{ cheia: boolean; alternar: () => void }>({ cheia: false, alternar: () => {} });

export function BotaoPalco({ rotulo, onClick, ativo, children }: { rotulo: string; onClick: () => void; ativo?: boolean; children: ReactNode }) {
  const claro = useContext(Claro);
  const cor = claro
    ? ativo ? "bg-[#2a1f1c] text-white" : "text-[#2a1f1c] hover:bg-[#2a1f1c]/10"
    : ativo ? "bg-white/20 text-white" : "text-white/85 hover:bg-white/10 hover:text-white";
  return (
    <button
      type="button"
      title={rotulo}
      aria-label={rotulo}
      aria-pressed={ativo}
      onClick={onClick}
      className={`grid h-9 w-9 place-items-center rounded-full transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff9a90] ${cor}`}
    >
      {children}
    </button>
  );
}

export function Sobreposicao({ className = "", children }: { className?: string; children: ReactNode }) {
  const claro = useContext(Claro);
  return <div className={`absolute z-10 flex items-center ${claro ? "gap-0.5 rounded-full bg-white/90 p-[3px] text-[#2a1f1c] shadow-[0_2px_10px_rgb(96_70_40/.16)]" : "gap-1 rounded-xl border border-white/15 bg-[#1c1528]/80 p-1 text-white/85 backdrop-blur"} ${className}`}>{children}</div>;
}

/** Botão de texto dentro de uma Sobreposicao clara (Decorar/Passear, Corpo/Rosto). */
export function OpcaoPalco({ ativo, onClick, children }: { ativo: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={ativo} onClick={onClick} className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[0.85rem] font-semibold whitespace-nowrap max-[359px]:px-2.5 ${ativo ? "bg-[#2a1f1c] text-white" : "hover:bg-[#2a1f1c]/10"}`}>
      {children}
    </button>
  );
}

export function BotaoCheia() {
  const { cheia, alternar } = useContext(Cheia);
  return (
    <BotaoPalco rotulo={cheia ? "Sair da tela cheia" : "Tela cheia"} onClick={alternar}>
      {cheia ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
    </BotaoPalco>
  );
}

export function Palco({ children, className = "h-[520px]", sobre, noite = false, claro = false, semCheia = claro, semGl }: { children: ReactNode; className?: string; sobre?: ReactNode; noite?: boolean; claro?: boolean; /** Sem o botão de tela cheia no canto (use BotaoCheia dentro de `sobre`). */ semCheia?: boolean; /** O que mostrar quando o navegador não tem 3D. */ semGl?: ReactNode }) {
  const [gl, setGl] = useState<boolean | null>(null);
  const [cheia, setCheia] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);

  useEffect(() => setGl(temWebGL()), []);
  useEffect(() => {
    const sair = () => setCheia(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", sair);
    return () => document.removeEventListener("fullscreenchange", sair);
  }, []);

  const alternar = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else if (caixa.current?.requestFullscreen) void caixa.current.requestFullscreen();
    else setCheia((c) => !c); // iPhone: o Safari não tem tela cheia, então o palco cobre a janela
  };

  const carregando = (
    <div className={`grid h-full place-items-center ${claro && !noite ? "text-[#6b5a50]" : "text-white/80"}`}>
      <Loader2 className="size-7 animate-spin" aria-label="Carregando o 3D" />
    </div>
  );

  const forma = claro ? `isolate max-sm:-mx-4 sm:rounded-[30px] ${noite ? "text-white" : "palco-creme"}` : "rounded-[14px] border border-line";
  return (
    <Claro.Provider value={claro}>
    <Cheia.Provider value={{ cheia, alternar }}>
    <div ref={caixa} className={`${cheia ? "" : "relative"} overflow-hidden ${forma} ${cheia ? "fixed inset-0 z-50 !mx-0 !h-dvh !rounded-none" : className}`} style={noite || !claro ? { background: noite ? CEU_NOITE : CEU_CLARO } : undefined}>
      {gl === null && carregando}
      {gl === false && semGl}
      {gl === false && !semGl && (
        <div className={`grid h-full place-items-center p-6 text-center ${claro && !noite ? "text-[#2a1f1c]" : "text-white/85"}`}>
          <div>
            <MonitorX className="mx-auto mb-2 size-8" aria-hidden />
            <p className="font-semibold">Este navegador não mostra 3D (WebGL desligado).</p>
            {!claro && <p className="mt-1 text-sm text-white/70">Os dados do item continuam editáveis ao lado.</p>}
          </div>
        </div>
      )}
      {gl && <Suspense fallback={carregando}>{children}</Suspense>}
      {gl && sobre}
      {gl && !semCheia && (
        <Sobreposicao className="right-3 bottom-3">
          <BotaoCheia />
        </Sobreposicao>
      )}
    </div>
    </Cheia.Provider>
    </Claro.Provider>
  );
}
