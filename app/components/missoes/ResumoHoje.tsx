// Peças do topo e da lateral da tela de missões (formato do site antigo): números do dia, faixa "Dia completo" e o cartão "Seu dia"
// (anel das diárias, AP e XP ganhos, tetos e relógios).
import { CheckCircle2, Clock, Coins, Gift, ListChecks, Sparkles, Trophy } from "lucide-react";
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
    <div className="relative size-[76px] shrink-0" role="img" aria-label={`${feitas} de ${total} diárias resgatadas`}>
      <svg viewBox="0 0 72 72" className="size-full -rotate-90" aria-hidden>
        <circle cx="36" cy="36" r={R} fill="none" strokeWidth="8" className="stroke-sunken" />
        <circle cx="36" cy="36" r={R} fill="none" strokeWidth="8" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - frac)} className="stroke-coin transition-[stroke-dashoffset] duration-500 motion-reduce:transition-none" />
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">
        <span className="font-display text-xl leading-none font-bold tabular-nums">
          {feitas}/{total}
        </span>
        <span className="mt-0.5 text-[0.62rem] font-semibold tracking-wide text-ink-soft uppercase">diárias</span>
      </div>
    </div>
  );
}

function Numero({ icone: Icone, tom, valor, rotulo }: { icone: typeof Coins; tom: string; valor: string; rotulo: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-line bg-surface px-3.5 py-3 shadow-card">
      <span className={`grid size-9 shrink-0 place-items-center rounded-lg ${tom}`} aria-hidden>
        <Icone className="size-[18px]" />
      </span>
      <span className="min-w-0">
        <span className="block font-display text-lg leading-tight font-bold tabular-nums">{valor}</span>
        <span className="block text-[11px] leading-tight text-ink-soft">{rotulo}</span>
      </span>
    </div>
  );
}

/** Quatro números do topo: concluídas, prontas, AP e XP esperando resgate. */
export function NumerosMissoes({ estado }: { estado: EstadoMissoes }) {
  const todas = [...estado.diarias, ...estado.semanais, ...estado.unicas];
  const feitas = todas.filter((m) => m.estado === "pronta" || m.estado === "resgatada").length;
  const prontas = todas.filter((m) => m.estado === "pronta");
  const ap = prontas.reduce((s, m) => s + m.coins, 0);
  const xp = prontas.reduce((s, m) => s + m.xp, 0);
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Numero icone={ListChecks} tom="bg-ok-soft text-ok" valor={`${feitas}/${todas.length}`} rotulo="Concluídas" />
      <Numero icone={Gift} tom="bg-brand-soft text-brand dark:text-glow" valor={String(prontas.length)} rotulo="Prontas para resgatar" />
      <Numero icone={Coins} tom="bg-coin-soft text-coin" valor={`+${ap.toLocaleString("pt-BR")}`} rotulo="AP a resgatar" />
      <Numero icone={Sparkles} tom="bg-info-soft text-info" valor={`+${xp.toLocaleString("pt-BR")}`} rotulo="XP a resgatar" />
    </div>
  );
}

/** Faixa "Dia completo": bônus por resgatar todas as diárias do dia. */
export function DiaCompleto({ estado, ocupado, onBonus }: { estado: EstadoMissoes; ocupado: boolean; onBonus: () => void }) {
  const { bonus } = estado;
  if (bonus.total === 0) return null;
  const destaque = !bonus.resgatado;
  return (
    <section
      aria-label="Dia completo"
      className={`flex flex-col gap-4 rounded-2xl border p-4 sm:flex-row sm:items-center sm:p-5 ${destaque ? "border-coin/40 bg-gradient-to-r from-coin/12 via-surface to-surface" : "border-line bg-surface"}`}
    >
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <span className={`grid size-12 shrink-0 place-items-center rounded-xl ${destaque ? "bg-coin-soft text-coin" : "bg-ok-soft text-ok"}`} aria-hidden>
          <Trophy className="size-6" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg font-bold">Dia completo</p>
          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[0.85rem] text-ink-soft">
            {bonus.resgatado ? <span>Bônus de hoje recebido. Amanhã tem mais.</span> : <span>Resgate todas as diárias de hoje e ganhe</span>}
            {!bonus.resgatado && <PilulasPremio coins={bonus.coins} xp={bonus.xp} />}
          </div>
          <div className="mt-3 flex gap-1.5" aria-hidden>
            {Array.from({ length: bonus.total }, (_, i) => (
              <span key={i} className={`h-1.5 flex-1 rounded-full ${i < bonus.feitas ? "bg-coin" : "bg-sunken"}`} />
            ))}
          </div>
        </div>
      </div>
      <div className="shrink-0 sm:text-right">
        {bonus.resgatado ? (
          <span className="inline-flex items-center gap-1.5 text-[0.85rem] font-semibold text-ok">
            <CheckCircle2 className="size-4" aria-hidden /> Recebido
          </span>
        ) : bonus.disponivel ? (
          <BotaoMarca onClick={onBonus} carregando={ocupado} className="w-full sm:w-auto">
            <Gift className="size-4" aria-hidden /> Resgatar bônus +{bonus.coins} AP
          </BotaoMarca>
        ) : (
          <span className="font-display text-xl font-bold tabular-nums">
            {bonus.feitas} de {bonus.total}
          </span>
        )}
      </div>
    </section>
  );
}

function Relogio({ children }: { children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-2 rounded-xl bg-sunken px-3 py-2 text-[0.8rem] font-semibold tabular-nums">
      <Clock className="size-4 shrink-0 text-ink-soft" aria-hidden /> {children}
    </span>
  );
}

/** Cartão da lateral: anel das diárias, o que entrou hoje, tetos do dia e da semana e quando as missões viram. */
export function SeuDia({ estado, animar, regDia, regSemana }: { estado: EstadoMissoes; animar: boolean; regDia: string | null; regSemana: string | null }) {
  const { hoje, semana, bonus } = estado;
  const ap = useContagem(hoje.ap, animar);
  const xp = useContagem(hoje.xp, animar);
  return (
    <section aria-label="Resumo de hoje" className={`${CARTAO} p-5`}>
      <Eyebrow>Seu dia</Eyebrow>
      <div className="mt-3 flex items-center gap-4">
        <Anel feitas={bonus.feitas} total={bonus.total} />
        <p className="text-[0.92rem] leading-snug">
          Você ganhou <b className="text-coin">{ap} AP</b> e <b className="text-info">{xp} XP</b> em missões hoje
        </p>
      </div>
      <div className="mt-5 space-y-3">
        <div>
          <div className="mb-1.5 flex justify-between text-[0.75rem] text-ink-soft">
            <span>Teto do dia: {hoje.tetoAp} AP</span>
            <span className="tabular-nums">{Math.min(hoje.ap, hoje.tetoAp)}/{hoje.tetoAp}</span>
          </div>
          <BarraMeta valor={hoje.ap} max={hoje.tetoAp} tom="coin" rotulo="AP de missões hoje" />
        </div>
        <div>
          <div className="mb-1.5 flex justify-between text-[0.75rem] text-ink-soft">
            <span>Teto da semana: {semana.tetoAp} AP</span>
            <span className="tabular-nums">{Math.min(semana.ap, semana.tetoAp)}/{semana.tetoAp}</span>
          </div>
          <BarraMeta valor={semana.ap} max={semana.tetoAp} tom="brand" rotulo="AP de missões na semana" />
        </div>
      </div>
      {(regDia || regSemana) && (
        <div className="mt-5 grid gap-2">
          {regDia && <Relogio>Novas diárias em {regDia}</Relogio>}
          {regSemana && <Relogio>Novas semanais em {regSemana}</Relogio>}
        </div>
      )}
    </section>
  );
}
