import { Eyebrow } from "~/components/base";
import { CONTEINER } from "~/lib/layout";

/**
 * Cabeçalho das páginas internas (como no antigo): sem faixa escura, direto no fundo da página.
 * `label` é o rótulo vermelho em caixa alta; `destaque` é o trecho do título em gradiente.
 */
export function PageHeader({ title, intro, label, destaque, children }: { title: string; intro?: string; label?: string; destaque?: string; children?: React.ReactNode }) {
  return (
    <header className={`relative ${CONTEINER} pt-8 pb-8 sm:pt-10`}>
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(620px_260px_at_85%_0%,color-mix(in_oklab,var(--brand)_18%,transparent),transparent_70%)]" />
      <div className="relative">
        {label && <Eyebrow>{label}</Eyebrow>}
        <h1 className={`${label ? "mt-2 " : ""}max-w-[24ch] font-display text-3xl leading-tight font-bold text-balance md:text-4xl`}>
          {title} {destaque && <span className="text-gradient-brand">{destaque}</span>}
        </h1>
        {intro && <p className="mt-4 max-w-[62ch] text-[1.05rem] leading-relaxed text-ink-soft text-pretty sm:text-lg">{intro}</p>}
        {children}
      </div>
    </header>
  );
}
