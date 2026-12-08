// Grupos da aba (Simples · Animadas/Coloridas/Animados · De recompensa), contagem e o seletor "Tudo · Cabe no saldo · Meus itens" (links reais: ?aba= ?grupo= ?ver=).
import { Link } from "react-router";
import type { Grupo } from "~/lib/loja/regras";

const VERES = [["tudo", "Tudo"], ["cabe", "Cabe no saldo"], ["meus", "Meus itens"]] as const;
export type Ver = (typeof VERES)[number][0];
export type FiltroGrupo = Grupo | "todos";

export function FiltrosLoja({ aba, ver, grupo, grupos, resumo, logado }: {
  aba: string; ver: Ver; grupo: FiltroGrupo; grupos: { valor: FiltroGrupo; rotulo: string; n: number }[]; resumo: string; logado: boolean;
}) {
  return (
    <div className="space-y-3">
      <nav aria-label="Grupo" className="flex flex-wrap gap-2">
        {grupos.map((g) => (
          <Link
            key={g.valor}
            to={`?aba=${aba}&ver=${ver}&grupo=${g.valor}`}
            preventScrollReset
            replace
            aria-current={grupo === g.valor ? "page" : undefined}
            className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold ${grupo === g.valor ? "border-brand/60 bg-brand-soft text-brand dark:text-glow" : "border-line bg-surface text-ink-soft hover:text-ink"}`}
          >
            {g.rotulo}
            <span className="text-xs font-medium tabular-nums opacity-70">{g.n}</span>
          </Link>
        ))}
      </nav>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-soft">{resumo}</p>
        {logado && (
          <nav aria-label="Filtro" className="inline-flex rounded-full border border-line bg-surface p-1 text-sm font-semibold">
            {VERES.map(([v, rotulo]) => (
              <Link key={v} to={`?aba=${aba}&ver=${v}&grupo=${grupo}`} preventScrollReset replace aria-current={ver === v ? "page" : undefined} className={`inline-flex min-h-10 items-center rounded-full px-3 ${ver === v ? "bg-sunken text-ink" : "text-ink-soft hover:text-ink"}`}>
                {rotulo}
              </Link>
            ))}
          </nav>
        )}
      </div>
    </div>
  );
}
