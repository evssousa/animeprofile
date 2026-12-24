// Moldura do palco 3D (sem three): fundo escuro e quente do QG, checagem de WebGL, carregando e tela cheia. O conteúdo
// 3D vem por lazy, então o three só é baixado nas telas do mundo. docs/plano-quarto-visual-qg.md, "Tokens › Palco".
import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";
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

export function BotaoPalco({ rotulo, onClick, ativo, children }: { rotulo: string; onClick: () => void; ativo?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      title={rotulo}
      aria-label={rotulo}
      aria-pressed={ativo}
      onClick={onClick}
      className={`grid h-9 w-9 place-items-center rounded-full transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff9a90] ${ativo ? "bg-white/20 text-white" : "text-white/85 hover:bg-white/10 hover:text-white"}`}
    >
      {children}
    </button>
  );
}

export function Sobreposicao({ className = "", children }: { className?: string; children: ReactNode }) {
  return <div className={`absolute z-10 flex items-center gap-1 rounded-xl border border-white/15 bg-[#1c1528]/80 p-1 text-white/85 backdrop-blur ${className}`}>{children}</div>;
}

export function Palco({ children, className = "h-[520px]", sobre, noite = false }: { children: ReactNode; className?: string; sobre?: ReactNode; noite?: boolean }) {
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
    <div className="grid h-full place-items-center text-white/80">
      <Loader2 className="size-7 animate-spin" aria-label="Carregando o 3D" />
    </div>
  );

  return (
    <div ref={caixa} className={`${cheia ? "" : "relative"} overflow-hidden rounded-[14px] border border-line ${cheia ? "fixed inset-0 z-50 !h-dvh rounded-none" : className}`} style={{ background: noite ? CEU_NOITE : CEU_CLARO }}>
      {gl === null && carregando}
      {gl === false && (
        <div className="grid h-full place-items-center p-6 text-center text-white/85">
          <div>
            <MonitorX className="mx-auto mb-2 size-8" aria-hidden />
            <p className="font-semibold">Este navegador não mostra 3D (WebGL desligado).</p>
            <p className="mt-1 text-sm text-white/70">Os dados do item continuam editáveis ao lado.</p>
          </div>
        </div>
      )}
      {gl && <Suspense fallback={carregando}>{children}</Suspense>}
      {gl && sobre}
      {gl && (
        <Sobreposicao className="right-3 bottom-3">
          <BotaoPalco rotulo={cheia ? "Sair da tela cheia" : "Tela cheia"} onClick={alternar}>
            {cheia ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
          </BotaoPalco>
        </Sobreposicao>
      )}
    </div>
  );
}
