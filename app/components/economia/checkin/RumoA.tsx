// "Rumo a": para onde o resgate leva (pacote de figurinha, próximo nível, bônus do ciclo).
import { Link } from "react-router";
import { CalendarCheck, ChevronRight, Crown, Flame, Sparkles, Target, TrendingUp, Trophy } from "lucide-react";
import { CARTAO, TituloComIcone } from "~/components/base";
import { useSistemas } from "~/components/layout/UserMenu";
import type { EstadoCheckin, PremioNivel } from "~/server/economia/checkin.server";
import { BarraMeta } from "./BarraMeta";
import { nf, plural } from "./util";

function textoPremio(p: PremioNivel | null) {
  if (!p) return "";
  const l = [p.coins > 0 && `+${nf.format(p.coins)} AP Coins`, p.rubis > 0 && `+${nf.format(p.rubis)} Rubis`, p.saves > 0 && `+${p.saves} ${plural(p.saves, "save", "saves")}`, p.moldura && "moldura nova", p.corNome && "cor de nome nova", p.emblema && "emblema novo"].filter(Boolean);
  return l.length ? ` · prêmio: ${l.join(", ")}` : "";
}

export function RumoA({ estado }: { estado: EstadoCheckin }) {
  const figurinhas = useSistemas()("figurinhas").visivel;
  const { metas, premio, jaFeito, apCoins } = estado;
  const hoje = jaFeito ? 0 : premio.coins;
  const xpHoje = jaFeito ? 0 : premio.xp;
  const pacote = metas.pacote;
  const m = metas.marco;
  const valorMarco = Math.max(0, m.dia - m.faltam - (jaFeito ? 0 : 1));
  const tituloMarco = m.ano ? "365 dias seguidos" : m.save ? `Save do dia ${m.dia}` : `Bônus do dia ${m.dia}`;
  const subMarco = `${m.faltam === 0 ? "É hoje!" : `Faltam ${m.faltam} ${plural(m.faltam, "dia", "dias")}`}${m.coins > 0 ? ` · +${nf.format(m.coins)} AP Coins` : m.save ? " · +1 save" : ""}`;
  return (
    <section aria-labelledby="titulo-rumo" className={`${CARTAO} p-5 sm:p-6`}>
      <TituloComIcone id="titulo-rumo" icone={Target}>
        Rumo a
      </TituloComIcone>
      <ul className="mt-4 grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(260px,1fr))]">
        {figurinhas && (
          <li className="relative flex items-center gap-3 rounded-2xl bg-sunken/70 p-4 hover:bg-sunken">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-coin-soft text-coin">
              <Sparkles className="size-5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              {pacote.gratis ? (
                <>
                  <p className="font-semibold">Seu primeiro pacote é grátis</p>
                  <p className="text-xs text-ink-soft">10 figurinhas para começar o álbum</p>
                </>
              ) : apCoins >= pacote.alvo ? (
                <>
                  <p className="font-semibold">Você já pode abrir um pacote</p>
                  <p className="text-xs text-ink-soft">
                    Você tem {nf.format(apCoins)} AP · o pacote custa {nf.format(pacote.alvo)}
                  </p>
                  <div className="mt-2">
                    <BarraMeta valor={pacote.alvo} max={pacote.alvo} tom="coin" rotulo="AP Coins para um pacote" />
                  </div>
                </>
              ) : (
                <>
                  <p className="font-semibold">Pacote de figurinha</p>
                  <p className="text-xs text-ink-soft">
                    {nf.format(apCoins)} de {nf.format(pacote.alvo)} AP · faltam {nf.format(pacote.alvo - apCoins)}
                    {hoje > 0 ? ` · hoje +${nf.format(hoje)}` : ""}
                  </p>
                  <div className="mt-2">
                    <BarraMeta valor={apCoins} extra={hoje} max={pacote.alvo} tom="coin" rotulo="AP Coins para um pacote" />
                  </div>
                </>
              )}
            </div>
            {(pacote.gratis || apCoins >= pacote.alvo) && (
              <Link to="/figurinhas" className="inline-flex items-center self-center text-sm font-semibold text-brand after:absolute after:inset-0 dark:text-glow">
                Abrir <ChevronRight className="size-4" aria-hidden />
              </Link>
            )}
          </li>
        )}
        <li className="flex items-center gap-3 rounded-2xl bg-sunken/70 p-4">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-info-soft text-info">
            <TrendingUp className="size-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold">Nível {metas.nivel.proximo}</p>
            <p className="text-xs text-ink-soft">
              Faltam {nf.format(metas.nivel.xpFalta)} XP{textoPremio(metas.nivel.premio)}
            </p>
            <div className="mt-2">
              <BarraMeta valor={metas.nivel.xpNoNivel} extra={xpHoje} max={metas.nivel.xpDoNivel} tom="info" rotulo={`XP para o nível ${metas.nivel.proximo}`} />
            </div>
          </div>
        </li>
        <li className="flex items-center gap-3 rounded-2xl bg-sunken/70 p-4">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand dark:text-glow">
            <Crown className="size-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{tituloMarco}</p>
            <p className="text-xs text-ink-soft">{subMarco}</p>
            <div className="mt-2">
              <BarraMeta valor={valorMarco} extra={jaFeito ? 0 : 1} max={m.dia} tom="brand" rotulo={tituloMarco} />
            </div>
          </div>
        </li>
      </ul>
      <div className="mt-6 border-t border-line pt-5">
        <h3 className="text-[11px] font-bold tracking-[0.18em] text-ink-soft uppercase">Seus números</h3>
        <dl className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            [Flame, "text-orange-500 dark:text-orange-400", "Sequência", `${nf.format(estado.sequencia)} ${plural(estado.sequencia, "dia", "dias")}`],
            [Trophy, "text-coin", "Recorde", `${nf.format(estado.recorde)} ${plural(estado.recorde, "dia", "dias")}`],
            [CalendarCheck, "text-ok", "Check-ins feitos", nf.format(estado.totalCheckins)],
            [Sparkles, "text-info", "XP total", nf.format(estado.xp)],
          ].map(([Icone, cor, rotulo, valor]) => {
            const I = Icone as typeof Flame;
            return (
              <div key={rotulo as string} className="rounded-2xl bg-sunken/70 p-4">
                <dt className={`flex items-center gap-1.5 text-[11px] font-bold tracking-wide uppercase ${cor as string}`}>
                  <I className="size-3.5" aria-hidden /> {rotulo as string}
                </dt>
                <dd className="mt-1 font-display text-2xl font-bold tabular-nums">{valor as string}</dd>
              </div>
            );
          })}
        </dl>
      </div>
    </section>
  );
}
