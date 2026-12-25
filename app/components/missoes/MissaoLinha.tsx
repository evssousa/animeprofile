// Uma missão em uma linha: ícone com a cor do tipo, título, passos e prêmio. Tocar leva ao lugar da tarefa; pronta vira dourada com "Pegar +N".
import { Check, Loader2, Lock } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { Link } from "react-router";
import { BOTAO_OURO, Moeda } from "~/components/recompensas/Bau";
import type { MissaoVista } from "~/server/missoes/estado.server";
import { corDaMissao, iconeDaMissao } from "./icones";
import { contador } from "./textos";

export type AcaoMissao = { carregando: boolean; erro?: string; onResgatar: () => void };

const LINHA = "flex min-h-19 w-full items-center gap-3 rounded-[20px] border px-3 py-3 text-left min-[360px]:gap-3.5 min-[360px]:px-3.5";

function Passos({ m }: { m: MissaoVista }) {
  const pct = m.meta > 0 ? Math.min(100, (m.progresso / m.meta) * 100) : 0;
  return (
    <div role="progressbar" aria-label={`Progresso de ${m.titulo}`} aria-valuemin={0} aria-valuemax={m.meta} aria-valuenow={m.progresso} className="mt-2 flex items-center gap-1">
      {m.meta <= 5 ? (
        Array.from({ length: m.meta }, (_, i) => <span key={i} className={`h-1.5 max-w-11 flex-1 rounded-full ${i < m.progresso ? "bg-(--cor)" : "bg-sunken"}`} />)
      ) : (
        <span className="h-1.5 max-w-36 flex-1 overflow-hidden rounded-full bg-sunken">
          <span className="block h-full rounded-full bg-(--cor)" style={{ width: `${pct}%` }} />
        </span>
      )}
      <span className="ml-1.5 shrink-0 text-xs font-semibold text-ink-soft tabular-nums">{contador(m)}</span>
    </div>
  );
}

function Premio({ coins, xp }: { coins: number; xp: number }) {
  return (
    <span className="flex shrink-0 flex-col items-end gap-1 font-display text-lg leading-none font-bold tabular-nums">
      {coins > 0 && (
        <span className="flex items-center gap-1.5 text-coin">
          +{coins} <Moeda /> <span className="sr-only">AP Coins</span>
        </span>
      )}
      {xp > 0 && <span className={`font-sans font-semibold text-info ${coins > 0 ? "text-xs" : "text-sm"}`}>+{xp} XP</span>}
    </span>
  );
}

export function MissaoLinha({ m, acao }: { m: MissaoVista; acao?: AcaoMissao }) {
  const Icone = iconeDaMissao(m.icone);
  const pronta = m.estado === "pronta";
  const feita = m.estado === "resgatada";
  const travada = m.estado === "bloqueada";
  const premio = m.pago ?? { coins: m.coins, xp: m.xp };
  const cor = { "--cor": corDaMissao(m.icone) } as CSSProperties;
  const miolo: ReactNode = (
    <>
      <span className={`missao-fig size-12 shrink-0 place-items-center rounded-[15px] ${feita || travada ? "[--cor:#6b6565]!" : ""}`} aria-hidden>
        {feita ? <Check className="size-6" strokeWidth={3} /> : travada ? <Lock className="size-5" /> : <Icone className="size-6" />}
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="text-[0.95rem] leading-tight font-semibold">{m.titulo}</h3>
        {pronta ? (
          <p className="mt-1 text-[13px] font-semibold text-coin">Pronta!{m.coins > 0 && m.xp > 0 ? ` Vem com ${m.xp} XP` : ""}</p>
        ) : travada ? (
          <p className="mt-1 text-[13px] text-ink-soft">{m.bloqueio}</p>
        ) : feita ? (
          m.legado && <p className="mt-1 text-[13px] text-ink-soft">Resgatada no site antigo</p>
        ) : (
          <>
            {m.descricao && <p className={`mt-0.5 text-[13px] leading-snug text-ink-soft sm:block ${m.rota ? "hidden" : ""}`}>{m.descricao}</p>}
            <Passos m={m} />
          </>
        )}
        {acao?.erro && (
          <p role="alert" className="mt-1.5 text-[13px] text-link">
            {acao.erro}
          </p>
        )}
      </div>
      {pronta && acao ? (
        <button type="button" onClick={acao.onResgatar} disabled={acao.carregando} aria-busy={acao.carregando || undefined} aria-label={`Resgatar ${m.titulo}: ${m.coins} AP e ${m.xp} XP`} className={`${BOTAO_OURO} h-11 min-w-23 shrink-0 rounded-[14px] px-3 whitespace-nowrap`}>
          {acao.carregando ? <Loader2 className="size-5 animate-spin motion-reduce:animate-none" aria-hidden /> : m.coins > 0 ? `Pegar +${m.coins}` : `+${m.xp} XP`}
        </button>
      ) : (
        <Premio coins={premio.coins} xp={premio.xp} />
      )}
    </>
  );
  if (pronta)
    return (
      <li className={`${LINHA} border-2 border-coin bg-coin-soft`} style={cor}>
        {miolo}
      </li>
    );
  if (m.estado === "andamento" && acao && m.rota)
    return (
      <li style={cor}>
        <Link to={m.rota} className={`${LINHA} border-line bg-surface transition-colors hover:border-(--cor)`}>
          {miolo}
        </Link>
      </li>
    );
  return (
    <li className={`${LINHA} border-line bg-surface ${feita ? "opacity-75" : ""}`} style={cor}>
      {miolo}
    </li>
  );
}
