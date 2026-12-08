// Barra de duas camadas: o que você já tem e, mais clara, o que o resgate de hoje soma.
const COR = { coin: ["bg-coin", "bg-coin/35"], info: ["bg-info", "bg-info/35"], brand: ["bg-gradient-brand", "bg-brand/35"] } as const;

export function BarraMeta({ valor, extra = 0, max, rotulo, tom }: { valor: number; extra?: number; max: number; rotulo: string; tom: keyof typeof COR }) {
  const a = max > 0 ? Math.min(1, Math.max(0, valor / max)) : 0;
  const b = max > 0 ? Math.min(1, Math.max(0, (valor + extra) / max)) : 0;
  return (
    <div role="progressbar" aria-label={rotulo} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.min(valor, max)} className="relative h-2 overflow-hidden rounded-full bg-sunken">
      <div className={`absolute inset-y-0 left-0 ${COR[tom][1]} transition-[width] duration-500 motion-reduce:transition-none`} style={{ width: `${b * 100}%` }} />
      <div className={`absolute inset-y-0 left-0 ${COR[tom][0]} transition-[width] duration-500 motion-reduce:transition-none`} style={{ width: `${a * 100}%` }} />
    </div>
  );
}
