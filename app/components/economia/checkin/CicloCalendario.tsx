// "Sua cartela": os 30 dias do ciclo. Dia feito ganha o carimbo com a nossa logo; os próximos mostram quantos AP valem.
import { Gift } from "lucide-react";
import { CARTAO } from "~/components/base";
import type { EstadoCheckin, PreviaCheckin } from "~/server/economia/checkin.server";
import { nf } from "./util";

export function CicloCalendario({ estado, previa, resgatadoAgora }: { estado: EstadoCheckin | null; previa: PreviaCheckin | null; resgatadoAgora: boolean }) {
  const ciclo = estado?.ciclo ?? previa?.ciclo ?? [];
  const marco30 = estado?.marco.coins30 || previa?.marco30 || 500;
  const feito = Boolean(estado && (estado.jaFeito || resgatadoAgora));
  // Prévia: sem sessão ou antes do primeiro resgate (nada corre ainda).
  const diaHoje = !estado || estado.inicio === "nova" ? 1 : estado.diaCiclo;
  const feitos = feito ? diaHoje : diaHoje - 1;
  return (
    <section aria-labelledby="titulo-ciclo" className={`${CARTAO} rounded-3xl p-4 sm:p-6`}>
      <div className="mb-3.5 flex items-baseline justify-between gap-3">
        <h2 id="titulo-ciclo" className="font-display text-xl font-bold">
          {estado ? "Sua cartela" : "A cartela"} de 30 dias
        </h2>
        <span className="shrink-0 text-sm font-semibold text-ink-soft tabular-nums">{feitos}/30</span>
      </div>
      <ol className="grid grid-cols-5 gap-1.5 min-[360px]:gap-2 sm:grid-cols-10 sm:gap-2.5">
        {ciclo.map((r, i) => {
          const d = i + 1;
          const ok = d <= feitos;
          const hoje = d === diaHoje && !feito;
          const coins = r.coins + (d === 30 ? marco30 : 0);
          const nome = `Dia ${d}: ${nf.format(coins)} AP Coins e ${nf.format(r.xp)} XP${ok ? ", feito" : hoje ? ", hoje" : ""}`;
          return (
            <li key={d} title={nome} aria-current={hoje ? "date" : undefined} className={`cartela-dia ${ok ? "bg-brand-soft" : hoje ? "cartela-dia--hoje" : d === 30 ? "bg-coin-soft text-coin" : "bg-sunken text-ink-soft"}`}>
              <span className="sr-only">{nome}</span>
              {ok ? (
                <>
                  <span aria-hidden className="absolute top-1 left-1.5 z-1 text-[11px] leading-none font-bold text-brand dark:text-glow">
                    {d}
                  </span>
                  <img src="/logo-192.png" alt="" loading="lazy" width={64} height={64} className={`mt-1.5 w-[58%] rounded-full ${resgatadoAgora && d === diaHoje ? "cartela-carimba" : ""}`} style={{ rotate: `${((d * 37) % 40) - 20}deg` }} />
                </>
              ) : (
                <span aria-hidden className="flex flex-col items-center">
                  {d === 30 && !hoje && <Gift className="mb-0.5 size-4" />}
                  <b className={`font-display text-[17px] leading-tight ${hoje || d === 30 ? "" : "text-ink"}`}>{hoje ? "Hoje" : d}</b>
                  <span className="mt-0.5 text-[11px] leading-none font-semibold tabular-nums">+{nf.format(coins)}</span>
                </span>
              )}
            </li>
          );
        })}
      </ol>
      <p className="mt-3.5 text-sm text-ink-soft text-pretty">
        Complete a cartela e leve <b className="text-coin">{nf.format(marco30)} AP</b> a mais no dia 30.
      </p>
    </section>
  );
}
