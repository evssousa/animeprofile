// Cartão do topo da tela de missões: anel das diárias, AP e XP do dia, relógio, "Resgatar todas" e o bônus "Dia completo".
import { CheckCircle2, Clock, Gift } from "lucide-react";
import { BotaoMarca, CARTAO, Eyebrow } from "~/components/base";
import { BarraMeta } from "~/components/economia/checkin/BarraMeta";
import { useContagem } from "~/components/economia/checkin/useContagem";
import type { EstadoMissoes } from "~/server/missoes/estado.server";
import { PilulasPremio } from "./MissaoCartao";

const R = 30;
const C = 2 * Math.PI * R;

function Anel({ feitas, total }: { feitas: number; total: number }) {
  const frac = total > 0 ? feitas / total : 0;
  return (
    <div className="relative size-[72px] shrink-0" role="img" aria-label={`${feitas} de ${total} diárias resgatadas`}>
      <svg viewBox="0 0 72 72" className="size-full -rotate-90" aria-hidden>
        <circle cx="36" cy="36" r={R} fill="none" strokeWidth="8" className="stroke-sunken" />
        <circle cx="36" cy="36" r={R} fill="none" strokeWidth="8" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - frac)} className="stroke-coin transition-[stroke-dashoffset] duration-500 motion-reduce:transition-none" />
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">
        <span className="font-display text-xl leading-none font-bold tabular-nums">
          {feitas}/{total}
        </span>
        <span className="mt-0.5 text-[0.68rem] font-semibold tracking-wide text-ink-soft uppercase">diárias</span>
      </div>
    </div>
  );
}

export function ResumoHoje({
  estado,
  restante,
  animar,
  ocupado,
  onResgatarTodas,
  onBonus,
}: {
  estado: EstadoMissoes;
  restante: string | null;
  animar: boolean;
  ocupado: "todas" | "bonus" | null;
  onResgatarTodas: () => void;
  onBonus: () => void;
}) {
  const { hoje, bonus, prontas } = estado;
  const ap = useContagem(hoje.ap, animar);
  const xp = useContagem(hoje.xp, animar);
  return (
    <section aria-label="Resumo de hoje" className={`${CARTAO} p-5 sm:p-6`}>
      <div className="flex flex-col gap-5 sm:grid sm:grid-cols-[auto_1fr_auto] sm:items-center sm:gap-6">
        <div className="flex items-center gap-4">
          <Anel feitas={bonus.feitas} total={bonus.total} />
          <div className="sm:hidden">
            <Eyebrow>Hoje</Eyebrow>
            <p className="mt-1 text-[0.95rem]">
              Você ganhou <b className="text-coin">{ap} AP</b> e <b className="text-info">{xp} XP</b> em missões
            </p>
          </div>
        </div>
        <div className="min-w-0">
          <div className="max-sm:hidden">
            <Eyebrow>Hoje</Eyebrow>
            <p className="mt-1 text-[0.95rem]">
              Você ganhou <b className="text-coin">{ap} AP</b> e <b className="text-info">{xp} XP</b> em missões
            </p>
          </div>
          <div className="mt-3">
            <BarraMeta valor={hoje.ap} max={hoje.tetoAp} tom="coin" rotulo="AP de missões hoje" />
          </div>
          <p className="mt-1.5 text-[0.75rem] text-ink-soft">Teto do dia: {hoje.tetoAp} AP</p>
        </div>
        <div className="sm:text-right">
          {restante && (
            <span className="inline-flex h-9 items-center gap-1.5 rounded-full bg-sunken px-3 text-[0.8rem] font-semibold tabular-nums">
              <Clock className="size-4" aria-hidden /> Novas diárias em {restante}
            </span>
          )}
          {prontas >= 1 ? (
            <div className="mt-3">
              <BotaoMarca onClick={onResgatarTodas} carregando={ocupado === "todas"} className="w-full sm:w-auto">
                {prontas === 1 ? "Resgatar" : `Resgatar todas (${prontas})`}
              </BotaoMarca>
            </div>
          ) : bonus.disponivel ? (
            <div className="mt-3">
              <BotaoMarca onClick={onBonus} carregando={ocupado === "bonus"} className="w-full sm:w-auto">
                Resgatar bônus +{bonus.coins} AP
              </BotaoMarca>
            </div>
          ) : null}
        </div>
      </div>
      <div className="mt-5 flex items-center gap-3 border-t border-line pt-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-coin-soft text-coin" aria-hidden>
          <Gift className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display font-semibold">Dia completo</p>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-[0.8rem] text-ink-soft">
            <span>Resgate todas as diárias e ganhe</span>
            <PilulasPremio coins={bonus.coins} xp={bonus.xp} />
          </div>
        </div>
        {bonus.resgatado ? (
          <span className="inline-flex items-center gap-1 text-[0.8rem] font-semibold text-ok">
            <CheckCircle2 className="size-4" aria-hidden /> Recebido
          </span>
        ) : bonus.disponivel ? (
          <button
            type="button"
            onClick={onBonus}
            disabled={ocupado === "bonus"}
            className="inline-flex h-9 items-center rounded-full bg-gradient-brand px-4 text-[0.82rem] font-bold text-brand-ink shadow-glow disabled:opacity-60"
          >
            Resgatar
          </button>
        ) : (
          <span className="text-[0.85rem] text-ink-soft tabular-nums">
            {bonus.feitas} de {bonus.total}
          </span>
        )}
      </div>
    </section>
  );
}

