// Cartão de uma missão no formato do site antigo: ícone com a cor do período, período, título, descrição, barra de progresso,
// prêmio e um botão largo com a ação do estado (ir, resgatar, resgatada, bloqueada). docs/plano-missoes.md.
import { CheckCircle2, ChevronRight, Coins, Gift, Loader2, Lock, Sparkles } from "lucide-react";
import { Link } from "react-router";
import { CARTAO } from "~/components/base";
import type { MissaoVista } from "~/server/missoes/estado.server";
import { iconeDaMissao } from "./icones";
import { contador } from "./textos";

export type AcaoMissao = { carregando: boolean; erro?: string; flutuante?: string; cortado?: boolean; onResgatar: () => void };

export function PilulasPremio({ coins, xp }: { coins: number; xp: number }) {
  const base = "inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[0.78rem] font-bold tabular-nums";
  return (
    <>
      {coins > 0 && (
        <span className={`${base} bg-coin-soft text-coin`}>
          <Coins className="size-3.5" aria-hidden /> +{coins} AP
        </span>
      )}
      {xp > 0 && (
        <span className={`${base} bg-info-soft text-info`}>
          <Sparkles className="size-3.5" aria-hidden /> +{xp} XP
        </span>
      )}
    </>
  );
}

/** Cor de cada período, como a raridade das missões no site antigo (diária, semanal, única). */
const PERIODO = {
  diaria: { rotulo: "Diária", icone: "bg-info-soft text-info", texto: "text-info", borda: "" },
  semanal: { rotulo: "Semanal", icone: "bg-brand-soft text-brand dark:text-glow", texto: "text-brand dark:text-glow", borda: "border-brand/30" },
  unica: { rotulo: "Única", icone: "bg-coin-soft text-coin", texto: "text-coin", borda: "border-coin/30" },
} as const;

const ACAO_BASE = "inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-[0.85rem] font-semibold";

export function MissaoCartao({ m, acao }: { m: MissaoVista; acao?: AcaoMissao }) {
  const Icone = iconeDaMissao(m.icone);
  const per = PERIODO[m.periodo as keyof typeof PERIODO] ?? PERIODO.diaria;
  const pct = m.meta > 0 ? Math.min(100, (m.progresso / m.meta) * 100) : 0;
  const cheia = m.estado === "pronta" || m.estado === "resgatada";
  const corBarra = m.estado === "resgatada" ? "bg-ok" : m.estado === "pronta" ? "bg-coin" : "bg-gradient-brand";
  const premio = m.pago ?? { coins: m.coins, xp: m.xp };
  const estilo =
    m.estado === "pronta" ? "border-coin/60 ring-2 ring-coin/30 shadow-glow" : m.estado === "resgatada" ? "opacity-70" : m.estado === "bloqueada" ? "bg-sunken/40" : `${per.borda} hover:-translate-y-0.5 motion-reduce:hover:translate-y-0`;
  return (
    <li className={`${CARTAO} relative flex flex-col p-5 transition ${estilo}`}>
      {m.estado === "pronta" && (
        <span className="absolute -top-2.5 left-4 inline-flex items-center gap-1 rounded-md bg-gradient-brand px-2 py-0.5 text-[0.65rem] font-bold tracking-wider text-brand-ink uppercase shadow-glow motion-safe:animate-pulse">
          <Gift className="size-3" aria-hidden /> Pronta
        </span>
      )}
      <div className="flex items-start gap-4">
        <span
          className={`grid size-12 shrink-0 place-items-center rounded-xl ${m.estado === "resgatada" ? "bg-ok-soft text-ok" : m.estado === "pronta" ? "bg-coin-soft text-coin motion-safe:animate-[ap-pop_200ms_ease-out]" : per.icone}`}
          aria-hidden
        >
          {m.estado === "resgatada" ? <CheckCircle2 className="size-6" /> : m.estado === "bloqueada" ? <Lock className="size-6" /> : <Icone className="size-6" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className={`text-[0.65rem] font-bold tracking-wider uppercase ${per.texto}`}>{per.rotulo}</p>
          <h3 className="mt-0.5 font-display text-[1.02rem] leading-snug font-bold">{m.titulo}</h3>
          {m.descricao && <p className="mt-1 line-clamp-2 text-[0.82rem] text-ink-soft">{m.descricao}</p>}
        </div>
      </div>

      <div className="mt-auto pt-4">
        <div className="mb-1.5 flex items-center justify-between text-[0.75rem]">
          <span className="text-ink-soft">Progresso</span>
          <span className="font-bold tabular-nums">{contador(m)}</span>
        </div>
        <div role="progressbar" aria-label={`Progresso de ${m.titulo}`} aria-valuemin={0} aria-valuemax={m.meta} aria-valuenow={m.progresso} className="relative h-2 overflow-hidden rounded-full bg-sunken">
          <div className={`h-full ${corBarra} transition-[width] duration-500 motion-reduce:transition-none`} style={{ width: `${cheia ? 100 : pct}%` }} />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <PilulasPremio coins={premio.coins} xp={premio.xp} />
        </div>
        <div className="relative mt-4 empty:hidden">
          {acao?.flutuante && (
            <span aria-hidden className="pointer-events-none absolute -top-3 right-4 text-[0.85rem] font-bold whitespace-nowrap text-coin motion-safe:animate-[ap-sobe_700ms_ease-out_forwards]">
              {acao.flutuante}
            </span>
          )}
          <Acao m={m} acao={acao} />
        </div>
        {acao?.cortado && m.estado === "resgatada" && <p className="mt-2 text-[0.78rem] text-warn">Pago até o teto de hoje.</p>}
        {acao?.erro && (
          <p role="alert" className="mt-2 text-[0.8rem] text-brand dark:text-glow">
            {acao.erro}
          </p>
        )}
      </div>
    </li>
  );
}

function Acao({ m, acao }: { m: MissaoVista; acao?: AcaoMissao }) {
  if (m.estado === "resgatada")
    return (
      <span className={`${ACAO_BASE} bg-ok-soft text-ok`}>
        <CheckCircle2 className="size-4" aria-hidden /> {m.legado ? "Resgatada no site antigo" : "Resgatada"}
      </span>
    );
  if (m.estado === "bloqueada")
    return (
      <span className={`${ACAO_BASE} bg-sunken text-center text-[0.78rem] font-medium text-ink-soft`}>
        <Lock className="size-4 shrink-0" aria-hidden /> {m.bloqueio}
      </span>
    );
  if (!acao) return null; // sem sessão: só mostra
  if (m.estado === "pronta") {
    return (
      <button
        type="button"
        onClick={acao.onResgatar}
        disabled={acao.carregando}
        aria-busy={acao.carregando || undefined}
        aria-label={`Resgatar ${m.titulo}: ${m.coins} AP e ${m.xp} XP`}
        className={`${ACAO_BASE} bg-gradient-brand font-bold text-brand-ink shadow-glow transition hover:opacity-90 disabled:opacity-60`}
      >
        {acao.carregando ? <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden /> : <Gift className="size-4" aria-hidden />}
        {acao.carregando ? "Resgatando…" : "Resgatar recompensa"}
      </button>
    );
  }
  if (!m.rota) return null;
  return (
    <Link to={m.rota} className={`${ACAO_BASE} border border-line transition hover:border-brand/40 hover:bg-brand-soft`}>
      Ir para missão <ChevronRight className="size-4" aria-hidden />
    </Link>
  );
}
