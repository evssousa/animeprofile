// Peças das gavetas do quarto (Decorar e Avatar): trilho de categorias, miniatura sobre o creme e preço.
import type { ReactNode } from "react";
import { Moeda } from "~/components/recompensas/Bau";

const TRILHO = "-mx-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] sm:-mx-8 sm:px-8 lg:mx-0 lg:px-0";

export function Trilho({ rotulo, className = "", children }: { rotulo: string; className?: string; children: ReactNode }) {
  return <div role="group" aria-label={rotulo} className={`${TRILHO} ${className}`}>{children}</div>;
}

export function Categoria({ ativa, onClick, destaque = false, children }: { ativa: boolean; onClick: () => void; destaque?: boolean; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={ativa} onClick={onClick} className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold whitespace-nowrap ${ativa ? "bg-sunken text-ink" : destaque ? "text-coin" : "text-ink-soft hover:text-ink"}`}>
      {children}
    </button>
  );
}

export const GRADE = "grid grid-cols-3 gap-x-2.5 gap-y-3.5";

export const Preco = ({ valor }: { valor: number }) => (
  <span className="inline-flex items-center gap-1 text-sm font-bold tabular-nums"><Moeda className="size-4" />{valor.toLocaleString("pt-BR")}<span className="sr-only"> AP Coins</span></span>
);

/** Aviso de venda que acaba: a data da época ou o domingo da vitrine. */
export const seloDaVenda = (i: { semana?: boolean; epoca?: { ate: string } }) => (i.epoca ? i.epoca.ate.replace(/^a/, "A") : i.semana ? "Só até domingo" : undefined);
/** Épocas abertas entre os itens à venda, para os filtros. */
export const epocasDe = (l: { epoca?: { id: string; nome: string } }[]) => [...new Map(l.flatMap((i) => (i.epoca ? [[i.epoca.id, i.epoca.nome] as const] : []))).entries()].map(([id, nome]) => ({ id, nome }));

/** Um item da grade. `selo`: canto de cima (só para o que muda a decisão: época, já é seu). */
export function Miniatura({ url, arte, nome, ativo, apagado = false, selo, onClick, children }: { url: string | null; /** Desenho no lugar da foto (pisos e papéis). */ arte?: ReactNode; nome: string; ativo: boolean; apagado?: boolean; selo?: ReactNode; onClick: () => void; children?: ReactNode }) {
  return (
    <li className="min-w-0">
      <button type="button" title={nome} aria-label={nome} aria-pressed={ativo} aria-disabled={apagado || undefined} onClick={onClick} className={`group block w-full text-center ${apagado ? "opacity-50" : ""}`}>
        <span className={`palco-creme relative grid aspect-square place-items-center overflow-hidden rounded-[17px] ${ativo ? "outline-3 outline-brand" : ""}`}>
          {arte ?? (url ? <img src={url} alt="" loading="lazy" decoding="async" className="size-full object-contain p-[9%] transition-transform group-hover:scale-105 motion-reduce:transition-none" /> : <span className="px-1.5 text-xs font-semibold">{nome}</span>)}
          {selo && <span className="absolute top-1.5 left-1.5 rounded-full bg-white/90 px-2 py-0.5 text-[11px] leading-tight font-bold text-[#7a4a00]">{selo}</span>}
        </span>
        <span className="mt-1.5 block truncate text-xs text-ink-soft">{children}</span>
      </button>
    </li>
  );
}
