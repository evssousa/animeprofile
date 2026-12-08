// Contagem da aba e o seletor "Tudo · Cabe no saldo · Meus itens" (links reais: ?aba= e ?ver=).
import { Link } from "react-router";

const VERES = [["tudo", "Tudo"], ["cabe", "Cabe no saldo"], ["meus", "Meus itens"]] as const;
export type Ver = (typeof VERES)[number][0];

export function FiltrosLoja({ aba, ver, resumo, logado }: { aba: string; ver: Ver; resumo: string; logado: boolean }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-ink-soft">{resumo}</p>
      {logado && (
        <nav aria-label="Filtro" className="inline-flex rounded-full border border-line bg-surface p-1 text-sm font-semibold">
          {VERES.map(([v, rotulo]) => (
            <Link key={v} to={`?aba=${aba}&ver=${v}`} preventScrollReset replace aria-current={ver === v ? "page" : undefined} className={`inline-flex min-h-10 items-center rounded-full px-3 ${ver === v ? "bg-sunken text-ink" : "text-ink-soft hover:text-ink"}`}>
              {rotulo}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}
