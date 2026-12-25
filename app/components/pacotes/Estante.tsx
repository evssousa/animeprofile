// Prateleira de pacotinhos que rola para o lado: dedo no celular; no computador, setas, roda do mouse e Tab.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CheckCircle2, ChevronLeft, ChevronRight } from "lucide-react";
import { menosMovimento } from "~/lib/use-inclinar";

export function Estante({ rotulo, escolhido, className = "", children }: { rotulo: string; /** Muda o escolhido: a prateleira rola até ele. */ escolhido: string; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pontas, setPontas] = useState({ inicio: true, fim: true });
  const montou = useRef(false);
  useEffect(() => {
    const el = ref.current;
    const it = el?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (el && it) el.scrollTo({ left: it.offsetLeft - (el.clientWidth - it.offsetWidth) / 2, behavior: montou.current && !menosMovimento() ? "smooth" : "instant" });
    montou.current = true;
  }, [escolhido]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ver = () => {
      const inicio = el.scrollLeft < 4;
      const fim = el.scrollLeft + el.clientWidth > el.scrollWidth - 4;
      setPontas((p) => (p.inicio === inicio && p.fim === fim ? p : { inicio, fim }));
    };
    ver();
    el.addEventListener("scroll", ver, { passive: true });
    const ro = new ResizeObserver(ver);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", ver);
      ro.disconnect();
    };
  }, [children]);
  const seta = (lado: -1 | 1) => (
    <button
      type="button"
      aria-label={lado < 0 ? "Pacotes anteriores" : "Mais pacotes"}
      onClick={() => ref.current?.scrollBy({ left: lado * ref.current.clientWidth * 0.7, behavior: menosMovimento() ? "instant" : "smooth" })}
      className={`absolute top-[42%] z-10 hidden size-9 -translate-y-1/2 place-items-center rounded-full border border-line bg-surface text-ink shadow-card hover:border-brand/50 pointer-fine:grid ${lado < 0 ? "left-1" : "right-1"}`}
    >
      {lado < 0 ? <ChevronLeft className="size-5" aria-hidden /> : <ChevronRight className="size-5" aria-hidden />}
    </button>
  );
  return (
    <div className={`relative ${className}`}>
      <div ref={ref} role="group" aria-label={rotulo} className="relative flex snap-x items-start gap-1 overflow-x-auto overflow-y-hidden overscroll-x-contain px-4 pt-3 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {children}
      </div>
      {!pontas.inicio && seta(-1)}
      {!pontas.fim && seta(1)}
    </div>
  );
}

/** Um pacotinho da prateleira. O escolhido sobe e ganha luz; os outros ficam um pouco apagados. */
export function ItemEstante({ ativo, nome, detalhe, selo, largura, onClick, children }: { ativo: boolean; nome: string; detalhe?: ReactNode; selo?: ReactNode; /** A mesma do pacotinho, para o nome não alargar a peça. */ largura: number; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={ativo} onClick={onClick} style={{ width: largura + 16 }} className="group relative flex shrink-0 snap-center flex-col items-center rounded-2xl px-2 pt-2 pb-1 text-center">
      <span className={`relative block transition duration-300 motion-reduce:transition-none ${ativo ? "-translate-y-1 -rotate-2" : "opacity-75 group-hover:-translate-y-0.5 group-hover:opacity-100"}`}>
        {children}
        {selo && <span className="absolute top-3 -left-1.5 z-10">{selo}</span>}
        {ativo && <CheckCircle2 className="absolute -top-1 -right-1.5 z-10 size-6 rounded-full bg-white text-brand" aria-hidden />}
      </span>
      <span className={`mt-2 line-clamp-2 w-full text-xs leading-tight font-bold ${ativo ? "" : "text-ink-soft"}`}>{nome}</span>
      {detalhe && <span className="mt-0.5 block text-[11px] text-ink-soft">{detalhe}</span>}
    </button>
  );
}
