// Calendário leve do ciclo de 30 dias: uma peça por dia, detalhe do dia tocado embaixo.
import { useState } from "react";
import { Barra } from "~/components/base";
import { useSistemas } from "~/components/layout/UserMenu";
import type { EstadoCheckin, PreviaCheckin } from "~/server/economia/checkin.server";
import { nf, plural } from "./util";

// Marcas da barra, como no antigo.
const MARCAS = [7, 14, 21, 30];

export function CicloCalendario({ estado, previa, resgatadoAgora }: { estado: EstadoCheckin | null; previa: PreviaCheckin | null; resgatadoAgora: boolean }) {
  const ciclo = estado?.ciclo ?? previa?.ciclo ?? [];
  const marco30 = estado?.marco.coins30 || previa?.marco30 || 500;
  const feito = Boolean(estado && (estado.jaFeito || resgatadoAgora));
  // Modo prévia: sem sessão ou antes do primeiro resgate (nada corre ainda).
  const modoPrevia = !estado || estado.inicio === "nova";
  const diaHoje = modoPrevia ? 1 : estado.diaCiclo;
  const feitos = modoPrevia ? 0 : feito ? diaHoje : diaHoje - 1;
  const premium = Boolean(estado?.premio.plano);
  const premiumOn = useSistemas()("premium").visivel;
  const [sel, setSel] = useState<number | null>(null);
  const escolhido = sel ?? diaHoje;
  const p = ciclo[escolhido - 1];
  const nCiclo = estado && estado.sequencia > 30 ? Math.floor(estado.sequencia / 30) + 1 : 1;
  return (
    <section aria-labelledby="titulo-ciclo" >
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="titulo-ciclo" className="font-display text-xl font-bold">
          Ciclo de 30 dias {nCiclo > 1 && <span className="text-sm font-normal text-ink-soft">· ciclo {nCiclo}</span>}
        </h2>
        <span className="text-sm font-semibold text-ink-soft tabular-nums">{feitos}/30</span>
      </div>
      <div className="relative mt-3">
        <Barra valor={feitos} max={30} rotulo="Progresso do ciclo de 30 dias" />
        {MARCAS.slice(0, -1).map((d) => (
          <span key={d} aria-hidden className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-surface" style={{ left: `${(d / 30) * 100}%` }} />
        ))}
      </div>
      <div aria-hidden className="relative mt-1.5 h-4 text-[11px] font-semibold text-ink-soft tabular-nums">
        {MARCAS.map((d) => (
          <span key={d} className={`absolute whitespace-nowrap ${d === 30 ? "-translate-x-full" : "-translate-x-1/2"}`} style={{ left: `${(d / 30) * 100}%` }}>
            Dia {d}
          </span>
        ))}
      </div>
      <ol className="mt-3 grid grid-cols-6 gap-1.5 sm:grid-cols-10 sm:gap-2">
        {ciclo.map((r, i) => {
          const d = i + 1;
          const ok = d <= feitos;
          const hoje = d === diaHoje;
          const marco = premiumOn && [7, 14, 21].includes(d);
          const bonus = d === 30;
          const estadoTxt = ok ? "resgatado" : hoje && !feito ? "hoje" : "ainda não chegou";
          let cls = "bg-sunken text-ink-soft hover:text-ink";
          if (ok) cls = "bg-ok-soft text-ok";
          else if (hoje && !modoPrevia) cls = "bg-brand-soft text-brand ring-2 ring-brand dark:text-glow";
          else if (hoje) cls = "bg-sunken text-ink ring-2 ring-brand";
          else if (bonus) cls = "bg-coin-soft text-coin";
          if (ok && hoje) cls += " ring-2 ring-ok";
          return (
            <li key={d}>
              <button
                type="button"
                onClick={() => setSel(d)}
                aria-pressed={escolhido === d}
                aria-label={`Dia ${d}: +${nf.format(r.coins)} AP Coins e +${nf.format(r.xp)} XP, ${estadoTxt}`}
                className={`relative grid h-11 w-full place-items-center rounded-xl font-display text-sm font-bold tabular-nums transition-colors motion-reduce:transition-none sm:h-12 ${cls} ${escolhido === d ? "outline-2 outline-offset-2 outline-ink/30" : ""}`}
              >
                {d}
                {(marco || bonus) && <span className={`absolute top-1 right-1 size-1.5 rounded-full ${bonus ? "bg-coin" : premium ? "bg-ok" : "bg-ink-soft/40"}`} aria-hidden />}
              </button>
            </li>
          );
        })}
      </ol>
      {p && (
        <div aria-live="polite" className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-sunken/70 px-4 py-2.5 text-sm">
          <p>
            Dia {escolhido} · <b className="text-coin tabular-nums">+{nf.format(p.coins)} AP</b> · <span className="text-info tabular-nums">+{nf.format(p.xp)} XP</span>
            {escolhido === 30 && ` · +${nf.format(marco30)} bônus`}
            {premiumOn && [7, 14, 21].includes(escolhido) && " · +1 save no Premium"}
          </p>
          <span className={`shrink-0 font-semibold ${escolhido <= feitos ? "text-ok" : escolhido === diaHoje && !feito ? "text-brand dark:text-glow" : "text-ink-soft"}`}>
            {escolhido <= feitos ? "Resgatado" : escolhido === diaHoje && !feito ? "Hoje" : (() => {
              const n = escolhido - diaHoje;
              return `Em ${n} ${plural(n, "dia", "dias")}`;
            })()}
          </span>
        </div>
      )}
    </section>
  );
}
