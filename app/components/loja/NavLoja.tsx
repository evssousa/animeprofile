// Tipos da área aberta (Molduras · Formas · Auras...): fila de links com rolagem lateral no celular. Área com um tipo só não mostra a fila.
import { Link } from "react-router";
import { ABA_TIPO, SLUG_TIPO } from "~/lib/loja/areas";
import type { TipoLoja } from "~/lib/loja/regras";

export function NavLoja({ tipos, ativo, ver }: { tipos: TipoLoja[]; ativo: TipoLoja; ver: string }) {
  if (tipos.length < 2) return null;
  return (
    <nav aria-label="Tipos" className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
      {tipos.map((t) => (
        <Link
          key={t}
          to={`?tipo=${SLUG_TIPO[t]}&ver=${ver}`}
          preventScrollReset
          replace
          aria-current={t === ativo ? "page" : undefined}
          className={`inline-flex min-h-10 shrink-0 items-center rounded-full border px-3.5 text-sm font-semibold whitespace-nowrap ${t === ativo ? "border-brand/60 bg-brand-soft text-brand dark:text-glow" : "border-line bg-surface text-ink-soft hover:text-ink"}`}
        >
          {ABA_TIPO[t]}
        </Link>
      ))}
    </nav>
  );
}
