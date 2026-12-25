import { Eyebrow } from "~/components/base";
import { BrilhoTopo } from "~/components/BrilhoTopo";
import { CONTEINER } from "~/lib/layout";

/**
 * Cabeçalho das páginas internas (como no antigo): sem faixa escura, direto no fundo da página.
 * `lado` fica à direita do título no computador (busca) e embaixo dele no celular; `children` vem depois dos dois.
 * `label` é o rótulo vermelho em caixa alta; `destaque` é o trecho do título em gradiente.
 */
export function PageHeader({ title, intro, label, destaque, lado, children }: { title: string; intro?: string; label?: string; destaque?: string; lado?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className={`relative ${CONTEINER} pt-8 pb-8 sm:pt-10`}>
      <BrilhoTopo />
      <div className="relative">
        <div className={lado ? "grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-end lg:gap-10" : undefined}>
          <div>
            {label && <Eyebrow>{label}</Eyebrow>}
            <h1 className={`${label ? "mt-2 " : ""}max-w-[24ch] font-display text-3xl leading-tight font-bold text-balance md:text-4xl`}>
              {title} {destaque && <span className="text-gradient-brand">{destaque}</span>}
            </h1>
            {intro && <p className="mt-4 max-w-[62ch] text-[1.05rem] leading-relaxed text-ink-soft text-pretty sm:text-lg">{intro}</p>}
          </div>
          {lado}
        </div>
        {children}
      </div>
    </header>
  );
}
