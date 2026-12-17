// Peças base do visual do antigo (docs/plano-paridade-lovable.md). Classes por extenso: o Tailwind precisa enxergar cada uma.
// Cada peça exporta também a string de classe, para usar em <Link> sem embrulhar.
import type { ReactNode } from "react";
import { ChevronRight, Loader2, type LucideIcon } from "lucide-react";
import { Link } from "react-router";

export const CARTAO = "rounded-2xl border border-line bg-surface shadow-card";
export const BOTAO_MARCA = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-gradient-brand px-6 py-3 text-sm font-semibold shadow-glow transition hover:opacity-90 disabled:opacity-50";
export const BOTAO_MARCA_QUADRADO = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-brand px-6 py-3 text-sm font-semibold shadow-glow transition hover:opacity-90 disabled:opacity-50";
export const BOTAO_SECUNDARIO = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line bg-surface px-6 py-3 text-sm font-semibold shadow-card transition hover:bg-sunken";
/** Botão dos cartões pagos: neutro, para não parecer chamada da redação. */
export const BOTAO_PUBLI = "inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-line bg-surface/90 px-5 text-sm font-semibold text-ink backdrop-blur transition hover:bg-sunken";
const EYEBROW = "inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.22em] text-brand uppercase dark:text-glow";

/** Cartão. `clicavel` acrescenta o hover de borda. */
export function Cartao({ children, className = "", pad = true, clicavel = false }: { children: ReactNode; className?: string; pad?: boolean; clicavel?: boolean }) {
  return <div className={`${CARTAO} ${pad ? "p-5 sm:p-6" : ""} ${clicavel ? "transition-colors hover:border-brand/40" : ""} ${className}`}>{children}</div>;
}

/** Cartão de destaque, com brilho vermelho e um ícone grande de fundo. */
export function CartaoDestaque({ children, icone: Icone, className = "" }: { children: ReactNode; icone?: LucideIcon; className?: string }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl border-2 border-brand/40 bg-gradient-to-br from-brand/15 via-surface to-surface p-6 shadow-glow ${className}`}>
      {Icone && <Icone className="pointer-events-none absolute -right-8 -bottom-8 size-48 text-brand/5" aria-hidden />}
      <div className="relative">{children}</div>
    </div>
  );
}

/** Rótulo vermelho em caixa alta, com ícone opcional. */
export function Eyebrow({ children, icone: Icone }: { children: ReactNode; icone?: LucideIcon }) {
  return (
    <p className={EYEBROW}>
      {Icone && <Icone className="size-3.5" aria-hidden />} {children}
    </p>
  );
}

/** Título de seção: eyebrow + h2 (com um trecho em gradiente) + ação à direita. */
export function TituloSecao({ id, eyebrow, icone, titulo, destaque, acao, compact = false }: { id?: string; eyebrow?: string; icone?: LucideIcon; titulo: string; destaque?: string; acao?: { to: string; rotulo: string }; compact?: boolean }) {
  return (
    <div className={`flex flex-wrap items-end justify-between gap-4 ${compact ? "mb-4" : "mb-6"}`}>
      <div>
        {eyebrow && <Eyebrow icone={icone}>{eyebrow}</Eyebrow>}
        <h2 id={id} className={`font-display leading-tight font-bold ${eyebrow ? "mt-1" : ""} ${compact ? "text-xl md:text-2xl" : "text-2xl md:text-3xl"}`}>
          {titulo} {destaque && <span className="text-gradient-brand">{destaque}</span>}
        </h2>
      </div>
      {acao && (
        <Link to={acao.to} className="inline-flex items-center gap-1 text-sm font-semibold text-brand transition-all hover:gap-2 dark:text-glow">
          {acao.rotulo} <ChevronRight className="size-4" aria-hidden />
        </Link>
      )}
    </div>
  );
}

/** h2 de cartão com ícone vermelho ("Seu progresso", "Top sequências"). */
export function TituloComIcone({ id, icone: Icone, children }: { id?: string; icone: LucideIcon; children: ReactNode }) {
  return (
    <h2 id={id} className="flex items-center gap-2 font-display text-xl font-bold">
      <Icone className="size-5 text-brand dark:text-glow" aria-hidden /> {children}
    </h2>
  );
}

/** Botão de marca (gradiente). `carregando` mostra o giro e marca aria-busy. */
export function BotaoMarca({ children, carregando = false, quadrado = false, className = "", ...resto }: { children: ReactNode; carregando?: boolean; quadrado?: boolean; className?: string } & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "className">) {
  return (
    <button {...resto} disabled={resto.disabled || carregando} aria-busy={carregando || undefined} className={`${quadrado ? BOTAO_MARCA_QUADRADO : BOTAO_MARCA} ${className}`}>
      {carregando && <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />}
      {children}
    </button>
  );
}

const TOM_PILULA = {
  marca: "bg-gradient-brand",
  coin: "bg-coin-soft text-coin",
  ruby: "bg-ruby-soft text-ruby",
  neutro: "border border-line bg-sunken text-ink-soft",
} as const;

/** Pílula pequena (saldos, níveis, etiquetas). */
export function Pilula({ children, tom = "neutro", className = "" }: { children: ReactNode; tom?: keyof typeof TOM_PILULA; className?: string }) {
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold tabular-nums ${TOM_PILULA[tom]} ${className}`}>{children}</span>;
}

/** Barra de progresso (`fina` para o XP do topo). */
export function Barra({ valor, max = 100, rotulo, fina = false, className = "" }: { valor: number; max?: number; rotulo: string; fina?: boolean; className?: string }) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (valor / max) * 100)) : 0;
  return (
    <div role="progressbar" aria-label={rotulo} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.min(valor, max)} className={`relative overflow-hidden rounded-full bg-sunken ${fina ? "h-1.5" : "h-3"} ${className}`}>
      <div className="h-full bg-gradient-brand transition-all motion-reduce:transition-none" style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Abas em pílula, como links reais (a ativa leva o gradiente). */
export function Abas({ itens, ativo, rotulo = "Seções" }: { itens: { to: string; rotulo: string }[]; ativo: string; rotulo?: string }) {
  return (
    <nav aria-label={rotulo} className="flex gap-1 overflow-x-auto rounded-full border border-line bg-surface p-1 [scrollbar-width:none]">
      {itens.map((i) => {
        const on = i.to === ativo;
        return (
          <Link key={i.to} to={i.to} aria-current={on ? "page" : undefined} className={`min-h-10 shrink-0 rounded-full px-4 py-2 text-sm font-semibold whitespace-nowrap ${on ? "bg-gradient-brand shadow-glow" : "text-ink-soft hover:text-ink"}`}>
            {i.rotulo}
          </Link>
        );
      })}
    </nav>
  );
}

/** Selo (categoria, raridade). */
export function Selo({ children, className = "bg-gradient-brand" }: { children: ReactNode; className?: string }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase ${className}`}>{children}</span>;
}

/** Estado vazio. */
export function Vazio({ icone: Icone, children }: { icone?: LucideIcon; children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-surface p-10 text-center text-ink-soft">
      {Icone && <Icone className="mx-auto mb-3 size-10 text-brand/40" aria-hidden />}
      {children}
    </div>
  );
}

/** Esqueleto de carregamento (só onde a tela carrega no navegador). */
export function Esqueleto({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`animate-pulse rounded-2xl bg-sunken motion-reduce:animate-none ${className}`} />;
}
