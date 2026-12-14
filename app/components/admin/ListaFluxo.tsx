// Lista "rótulo · valor" com uma barrinha proporcional ao maior.
export function ListaFluxo({ linhas, cor, formatar }: { linhas: { origem: string; valor: number }[]; cor: "bg-ok" | "bg-brand"; formatar: (v: number) => string }) {
  const maior = Math.max(1, ...linhas.map((l) => l.valor));
  return (
    <ul className="space-y-3">
      {linhas.map((l) => (
        <li key={l.origem}>
          <p className="flex justify-between gap-3 text-[0.9rem]">
            <span className="min-w-0 truncate">{l.origem}</span>
            <strong className="shrink-0 tabular-nums">{formatar(l.valor)}</strong>
          </p>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-sunken">
            <div className={`h-full rounded-full ${cor}`} style={{ width: `${(l.valor / maior) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
