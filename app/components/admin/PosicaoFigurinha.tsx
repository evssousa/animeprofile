// Número da figurinha no álbum, com setas: para cima vem antes, para baixo vai para depois. Digitar um número leva direto para o lugar.
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";

const SETA = "grid size-9 shrink-0 place-items-center rounded-full border border-line hover:bg-sunken disabled:opacity-35";

export function PosicaoFigurinha({ numero, primeiro = 1, ultimo, nome, parado = false, onMudar }: { numero: number; primeiro?: number; ultimo: number; nome: string; parado?: boolean; onMudar: (numero: number) => void }) {
  const [texto, setTexto] = useState(String(numero));
  const caixa = useRef<HTMLDivElement>(null);
  // O cartão muda de lugar na lista e o navegador solta o foco: devolve para dar para apertar de novo pelo teclado.
  const foco = useRef<string | null>(null);
  useEffect(() => {
    setTexto(String(numero));
    if (!foco.current) return;
    const alvo = caixa.current?.querySelector<HTMLElement>(`[data-p="${foco.current}"]:not(:disabled)`) ?? caixa.current?.querySelector<HTMLElement>('[data-p="n"]');
    foco.current = null;
    alvo?.focus({ preventScroll: true });
    caixa.current?.scrollIntoView({ block: "nearest" });
  }, [numero]);
  const ir = (n: number, de: string | null) => {
    const destino = Math.max(primeiro, Math.min(ultimo, n));
    if (destino === numero) return setTexto(String(numero));
    foco.current = de;
    onMudar(destino);
  };
  const digitado = (de: string | null) => ir(/^\d+$/.test(texto.trim()) ? Number(texto) : numero, de);
  return (
    <div ref={caixa} role="group" aria-label={`Posição de ${nome}`} className="flex scroll-my-24 items-center gap-1.5">
      <button type="button" data-p="cima" disabled={parado || numero <= primeiro} onClick={() => ir(numero - 1, "cima")} aria-label={`Mover ${nome} para antes`} title="Mover para antes" className={SETA}>
        <ArrowUp className="size-4" aria-hidden />
      </button>
      <input
        data-p="n"
        value={texto}
        inputMode="numeric"
        maxLength={4}
        disabled={parado}
        aria-label={`Número de ${nome}, de ${primeiro} a ${ultimo}`}
        onChange={(e) => setTexto(e.target.value)}
        onFocus={(e) => e.target.select()}
        onBlur={() => digitado(null)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            digitado("n");
          } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
            e.preventDefault();
            ir(numero + (e.key === "ArrowUp" ? -1 : 1), "n");
          }
        }}
        className="h-9 w-12 min-w-0 rounded-lg border border-line bg-surface text-center text-[0.9rem] font-bold tabular-nums max-sm:text-base"
      />
      <button type="button" data-p="baixo" disabled={parado || numero >= ultimo} onClick={() => ir(numero + 1, "baixo")} aria-label={`Mover ${nome} para depois`} title="Mover para depois" className={SETA}>
        <ArrowDown className="size-4" aria-hidden />
      </button>
    </div>
  );
}
