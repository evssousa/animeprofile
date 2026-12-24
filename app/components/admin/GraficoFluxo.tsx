// Barras de AP por dia (entrou × saiu), sem biblioteca. Passar o mouse ou tocar mostra os números; a tabela fica abaixo.
import { useState } from "react";

type Ponto = { dia: string; entrou: number; saiu: number };
const nf = new Intl.NumberFormat("pt-BR");
/** "2026-12-13" → "13/12"; "2026-12" → "12/2026". */
export const rotuloDia = (d: string) => d.split("-").reverse().slice(0, 2).join("/");

/** `unica`: uma série só (ex.: reais por mês), com a função que formata o valor. Sem ela: AP que entrou × saiu. */
export function GraficoFluxo({ pontos, unica }: { pontos: Ponto[]; unica?: (v: number) => string }) {
  const valor = unica ?? ((v: number) => `${nf.format(v)} AP`);
  const frase = (p: Ponto) => `${rotuloDia(p.dia)}: ${unica ? unica(p.entrou) : `entraram ${valor(p.entrou)}, saíram ${valor(p.saiu)}`}`;
  const [ativo, setAtivo] = useState<number | null>(null);
  const teto = Math.max(1, ...pontos.flatMap((p) => [p.entrou, p.saiu]));
  const barra = (v: number, cor: string) => <span className={`min-w-0 flex-1 rounded-t-sm ${cor}`} style={{ height: v ? `max(2px, ${(v / teto) * 100}%)` : 0 }} />;
  return (
    <div>
      <p className="min-h-5 text-[0.8rem] text-ink-soft" aria-live="polite">
        {ativo != null && pontos[ativo] ? frase(pontos[ativo]) : `Pico: ${valor(teto)}`}
      </p>
      <div className="mt-2 flex h-[220px] items-end gap-px border-b border-line" role="img" aria-label={unica ? "Valores por mês" : "AP que entraram e saíram por período"} onMouseLeave={() => setAtivo(null)}>
        {pontos.map((p, i) => (
          <span key={p.dia} title={frase(p)} onMouseEnter={() => setAtivo(i)} onClick={() => setAtivo(i)} className={`flex h-full min-w-0 flex-1 items-end gap-px ${ativo === i ? "bg-sunken" : ""}`}>
            {barra(p.entrou, unica ? "bg-brand" : "bg-ok")}
            {!unica && barra(p.saiu, "bg-brand")}
          </span>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[0.75rem] text-ink-soft tabular-nums">
        <span>{pontos[0] && rotuloDia(pontos[0].dia)}</span>
        <span>{pontos.length > 1 && rotuloDia(pontos[pontos.length - 1].dia)}</span>
      </div>
      <p className={`mt-2 gap-4 text-[0.8rem] ${unica ? "hidden" : "flex"}`}>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden className="size-2.5 rounded-sm bg-ok" /> Entraram
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden className="size-2.5 rounded-sm bg-brand" /> Saíram
        </span>
      </p>
      <details className="mt-2 text-[0.85rem]">
        <summary className="cursor-pointer py-1.5 font-semibold text-ink-soft">Ver em tabela</summary>
        <ul className="mt-2 max-h-60 overflow-y-auto tabular-nums">
          {pontos.filter((p) => p.entrou || p.saiu).map((p) => (
            <li key={p.dia}>{frase(p)}</li>
          ))}
        </ul>
      </details>
    </div>
  );
}
