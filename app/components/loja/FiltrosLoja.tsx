// Grupos do tipo (links de texto: Simples · destaque · De recompensa), contagem e o seletor "Tudo · Cabe no saldo · Meus itens" (links reais: ?tipo= ?grupo= ?ver=).
import { Link } from "react-router";
import type { Grupo } from "~/lib/loja/regras";

const VERES = [["tudo", "Tudo"], ["cabe", "Cabe no saldo"], ["meus", "Meus itens"]] as const;
export type Ver = (typeof VERES)[number][0];

export function FiltrosLoja({ aba, ver, grupo, grupos, resumo, logado }: {
  aba: string; ver: Ver; grupo: Grupo; grupos: { valor: Grupo; rotulo: string; n: number }[]; resumo: string; logado: boolean;
}) {
  return (
    <div className="space-y-3">
      <nav aria-label="Grupo" className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm sm:gap-x-2 font-semibold">
        {grupos.map((g, i) => (
          <span key={g.valor} className="inline-flex items-center gap-2">
            {i > 0 && <span aria-hidden className="hidden text-ink-soft sm:inline">·</span>}
            <Link
              to={`?tipo=${aba}&ver=${ver}&grupo=${g.valor}`}
              preventScrollReset
              replace
              aria-current={grupo === g.valor ? "page" : undefined}
              className={`inline-flex min-h-10 items-center gap-1.5 ${grupo === g.valor ? "text-ink underline underline-offset-4" : "text-ink-soft hover:text-ink"}`}
            >
              {g.rotulo}
              <span className="text-xs font-medium tabular-nums">{g.n}</span>
            </Link>
          </span>
        ))}
      </nav>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-soft">{resumo}</p>
        {logado && (
          <nav aria-label="Filtro" className="inline-flex rounded-full border border-line bg-surface p-1 text-sm font-semibold">
            {VERES.map(([v, rotulo]) => (
              <Link key={v} to={`?tipo=${aba}&ver=${v}&grupo=${grupo}`} preventScrollReset replace aria-current={ver === v ? "page" : undefined} className={`inline-flex min-h-10 items-center rounded-full px-3 ${ver === v ? "bg-sunken text-ink" : "text-ink-soft hover:text-ink"}`}>
                {rotulo}
              </Link>
            ))}
          </nav>
        )}
      </div>
    </div>
  );
}
