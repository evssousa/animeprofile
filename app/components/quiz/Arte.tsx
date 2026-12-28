// Arte dos quizzes: tudo sai da cor do anime e dos retratos (resultados, pôster ou personagens). Não usa a capa enviada, que costuma ser pequena.
import { useCallback, useState, type CSSProperties } from "react";
import { Check } from "lucide-react";
import type { QuizArte, QuizKind } from "~/lib/quiz";
import { mini } from "~/lib/images";

/** A cor do anime para `.quiz-palco` (app.css). Sem anime, fica o vermelho do site. */
export const corDoPalco = (arte: QuizArte) => (arte.cor ? ({ "--cor": arte.cor } as CSSProperties) : undefined);

/** Retrato em pé. Se a imagem falhar, vira um quadro com a inicial. */
export function Retrato({ src, nome = "", className = "", largura = 320, prioridade = false }: { src?: string | null; nome?: string; className?: string; largura?: 320 | 640; prioridade?: boolean }) {
  const [falhou, setFalhou] = useState(false);
  // A imagem pode ter falhado antes de a página ficar interativa: aí o onError não dispara.
  const conferir = useCallback((img: HTMLImageElement | null) => {
    if (img?.complete && img.naturalWidth === 0 && img.currentSrc) setFalhou(true);
  }, []);
  if (!src || falhou) {
    return (
      <span aria-hidden className={`${className} grid place-items-center bg-[linear-gradient(150deg,#5e1a1c,#1a0910)] font-display text-3xl font-bold text-white/80`}>
        {nome.trim()[0]?.toUpperCase() ?? "?"}
      </span>
    );
  }
  return <img ref={conferir} src={mini(src, largura)} alt="" loading={prioridade ? "eager" : "lazy"} decoding="async" onError={() => setFalhou(true)} className={`${className} object-cover object-top`} />;
}

const LEQUE = ["z-1", "-translate-x-[62%] translate-y-[5%] -rotate-9 group-hover:-translate-x-[72%] group-hover:-rotate-12", "translate-x-[62%] translate-y-[5%] rotate-9 group-hover:translate-x-[72%] group-hover:rotate-12"];

/** Três retratos em leque, o primeiro na frente. A altura vem de quem chama. */
export function Leque({ rostos, className, largura = 320, prioridade }: { rostos: string[]; className: string; largura?: 320 | 640; prioridade?: boolean }) {
  return (
    <div aria-hidden className={`relative aspect-[2/3] ${className}`}>
      {rostos.slice(0, 3).map((r, i) => (
        <Retrato key={r} src={r} largura={largura} prioridade={prioridade} className={`absolute inset-0 size-full rounded-[10%/6.6%] shadow-[0_14px_28px_rgb(0_0_0/.45)] ring-2 ring-white/85 transition-transform duration-300 motion-reduce:transition-none ${LEQUE[i]}`} />
      ))}
    </div>
  );
}

/** O desenho do cartão: leque de personagens (quem você seria) ou pôster com uma folha de respostas (conhecimento). */
export function ArteDoCartao({ kind, arte }: { kind: QuizKind; arte: QuizArte }) {
  if (kind === "personalidade") {
    return (
      <div className="grid h-full place-items-center">
        <Leque rostos={arte.rostos} className="h-[78%]" />
      </div>
    );
  }
  return (
    <div aria-hidden className="flex h-full items-center justify-center gap-[7%] px-[8%]">
      <Retrato src={arte.rostos[0]} className="aspect-[2/3] h-[80%] -rotate-4 rounded-[10%/6.6%] shadow-[0_14px_28px_rgb(0_0_0/.45)] ring-2 ring-white/85 transition-transform duration-300 group-hover:-rotate-1 motion-reduce:transition-none" />
      <div className="flex w-[42%] flex-col gap-2">
        {["A", "B", "C"].map((l, i) => (
          <span key={l} className={`flex h-8 items-center gap-2 rounded-lg px-2 text-xs font-bold ${i === 1 ? "bg-[#1f7a47] text-white" : "bg-white/14 text-white"}`}>
            {l}
            <span className={`h-1.5 rounded-full bg-white/40 ${["w-3/5", "w-1/2", "w-2/5"][i]}`} />
            {i === 1 && <Check className="ml-auto size-4" />}
          </span>
        ))}
      </div>
    </div>
  );
}
