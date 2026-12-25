// A cena dos dois bonecos com o balão e as partículas. Fica dentro de um palco creme (janela ou o próprio palco da visita).
import { lazy, Suspense } from "react";
import { Heart, Loader2, Music, Star, Zap } from "lucide-react";
import type { Interacao } from "~/lib/mundo/interacoes";
import type { mapaBoneco } from "./usar-interacao";

const Interacao3D = lazy(() => import("~/components/mundo/3d/Interacao3D"));
const PARTICULA = { coracoes: { Icone: Heart, cor: "text-[#ff5c8a]" }, estrelas: { Icone: Star, cor: "text-[#ffc233]" }, notas: { Icone: Music, cor: "text-[#6aa8ff]" }, faiscas: { Icone: Zap, cor: "text-[#ff8a3d]" } } as const;

function Particulas({ efeito, chave }: { efeito: Interacao["efeito"]; chave: number }) {
  if (efeito === "nenhum") return null;
  const { Icone, cor } = PARTICULA[efeito];
  return (
    <div key={chave} aria-hidden className="pointer-events-none absolute inset-x-0 bottom-[22%] z-[5] flex justify-center">
      {Array.from({ length: 9 }, (_, i) => (
        <Icone key={i} className={`absolute size-5 fill-current ${cor} opacity-0 motion-safe:animate-[ap-flutua_1.8s_ease-out_infinite]`} style={{ left: `${30 + ((i * 37) % 40)}%`, animationDelay: `${(i * 0.21).toFixed(2)}s`, ["--dx" as string]: `${((i % 3) - 1) * 26}px`, ["--giro" as string]: `${((i % 2) * 2 - 1) * 18}deg` }} />
      ))}
    </div>
  );
}

type Boneco = ReturnType<typeof mapaBoneco>;

/** `esq` null com `dir`: só o boneco da outra pessoa, acenando (visitante sem conta). */
export function CenaInteracao({ esq, dir, it, chave, sozinho = false }: { esq: Boneco | null; dir: Boneco | null; it: Interacao; chave: number; sozinho?: boolean }) {
  const pronto = Boolean(dir && (esq || sozinho));
  const girando = <div className="grid h-full place-items-center"><Loader2 className="size-7 animate-spin text-[#6b5a50]" aria-label="Carregando os bonecos" /></div>;
  if (!pronto || !dir) return girando;
  return (
    <>
      <Suspense fallback={girando}>
        <Interacao3D esquerda={sozinho ? null : esq} direita={dir} anims={it.anims} distancia={sozinho ? 0 : it.distancia} chave={chave} />
      </Suspense>
      <b key={chave} aria-hidden className="pointer-events-none absolute top-[9%] right-[7%] z-[6] font-display text-3xl leading-none font-extrabold text-[#c2352b] [paint-order:stroke_fill] [-webkit-text-stroke:7px_#fff] motion-safe:animate-[ap-balao_420ms_cubic-bezier(.2,1.6,.4,1)_both] sm:text-[2.8rem]">{it.onomatopeia}</b>
      <Particulas efeito={it.efeito} chave={chave} />
    </>
  );
}
