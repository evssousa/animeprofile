// Cartão "Vitrine da semana" no hub do quarto: os móveis que só ficam à venda até domingo.
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { ArrowRight, Clock, Coins } from "lucide-react";
import { CARTAO, Eyebrow } from "~/components/base";
import type { VitrineDoHub } from "~/server/mundo/loja-quarto.server";

function falta(fim: string): string {
  const h = Math.max(0, Math.floor((Date.parse(fim) - Date.now()) / 3_600_000));
  if (h < 1) return "acaba em menos de 1 h";
  return h < 24 ? `acaba em ${h} h` : `acaba em ${Math.floor(h / 24)} d ${h % 24} h`;
}

export function VitrineSemana({ v }: { v: VitrineDoHub }) {
  // calculado só no navegador: o relógio do servidor não precisa bater com o da tela
  const [relogio, setRelogio] = useState<string | null>(null);
  useEffect(() => setRelogio(falta(v.fim)), [v.fim]);
  return (
    <section aria-labelledby="h-vitrine-semana">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <Eyebrow>Só esta semana</Eyebrow>
          <h2 id="h-vitrine-semana" className="mt-1 font-display text-xl font-bold">Vitrine da semana</h2>
          {relogio && <p className="mt-0.5 flex items-center gap-1 text-[0.8rem] text-warn"><Clock className="size-3.5" aria-hidden /> {relogio}</p>}
        </div>
        <Link to="/quarto/decorar" className="inline-flex items-center gap-1 text-[0.85rem] font-semibold text-brand hover:underline dark:text-glow">
          Ir à loja <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {v.itens.map((i) => (
          <li key={i.id} className={`${CARTAO} flex flex-col items-center gap-2 p-3 text-center`}>
            <span className="grid aspect-square w-full place-items-center overflow-hidden rounded-xl bg-sunken">
              {i.thumbUrl ? <img src={i.thumbUrl} alt="" loading="lazy" className="size-full object-contain p-2" /> : <span className="px-2 text-[0.75rem] font-semibold">{i.name}</span>}
            </span>
            <p className="w-full truncate text-[0.85rem] font-bold">{i.name}</p>
            <span className="inline-flex items-center gap-1 rounded-full bg-coin-soft px-2.5 py-0.5 text-[0.75rem] font-bold text-coin tabular-nums">
              <Coins className="size-3.5" aria-hidden /> {i.preco}
            </span>
            {i.meu && <span className="rounded-full bg-ok-soft px-2.5 py-0.5 text-[0.72rem] font-semibold text-ok">Seu</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}
