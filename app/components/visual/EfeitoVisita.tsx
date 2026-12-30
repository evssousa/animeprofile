// Efeito que cai ao abrir o perfil (Loja: "Efeito de visita"). Só no navegador, uma vez por abertura, ~6 s, sem pegar clique.
// Posições e atrasos saem de contas fixas (nada de Math.random: o servidor e o navegador desenham o mesmo). Não roda com
// "reduzir movimento" ligado no sistema. `FormaParticula` também serve de amostra parada no cartão da Loja.
import { useEffect, useState } from "react";
import { CenaVisita } from "./CenaVisita";
import { QUEDAS, ehCena, ehQueda, type ChaveQueda } from "~/lib/visual-registro";

const ESTRELA = "polygon(50% 0%,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%)";
const TOTAL = 18;

/** Uma partícula parada (a forma e a cor do efeito). `i` escolhe a cor entre as do efeito. */
export function FormaParticula({ chave, i = 0, className = "", style }: { chave: ChaveQueda; i?: number; className?: string; style?: React.CSSProperties }) {
  const cor = QUEDAS[chave].cores[i % QUEDAS[chave].cores.length];
  const forma: Record<ChaveQueda, { className: string; style?: React.CSSProperties }> = {
    petalas: { className: "h-3 w-2.5 rounded-[100%_0]" },
    neve: { className: "size-1.5 rounded-full opacity-90 blur-[0.5px]" },
    estrelas: { className: "size-2.5", style: { clipPath: ESTRELA } },
    confete: { className: "h-2.5 w-1.5 rounded-[1px]" },
  };
  return <span aria-hidden className={`inline-block shrink-0 ${forma[chave].className} ${className}`} style={{ backgroundColor: cor, ...forma[chave].style, ...style }} />;
}

/** O efeito do perfil: as cenas animadas (CenaVisita) ou as partículas que caem. */
export function EfeitoVisita({ chave }: { chave: string }) {
  return ehCena(chave) ? <CenaVisita chave={chave} onde="pagina" /> : <Queda chave={chave} />;
}

function Queda({ chave }: { chave: string }) {
  const [ativo, setAtivo] = useState(false);
  useEffect(() => {
    if (!ehQueda(chave) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setAtivo(true);
    const t = setTimeout(() => setAtivo(false), 6500);
    return () => {
      clearTimeout(t);
      setAtivo(false);
    };
  }, [chave]);
  if (!ativo || !ehQueda(chave)) return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-40 overflow-hidden motion-reduce:hidden">
      {Array.from({ length: TOTAL }, (_, i) => (
        <FormaParticula
          key={i}
          chave={chave}
          i={i}
          className="absolute -top-4 animate-[ap-cair_var(--dur)_linear_var(--atraso)_both]"
          style={{
            left: `${(i * 37 + 11) % 97}%`,
            ["--dur" as string]: `${3.5 + (i % 4) * 0.4}s`,
            ["--atraso" as string]: `${((i * 23) % 22) / 10}s`,
            ["--dx" as string]: `${((i % 5) - 2) * 28}px`,
            ["--giro" as string]: `${(i % 2 ? 1 : -1) * (180 + i * 20)}deg`,
          }}
        />
      ))}
    </div>
  );
}
