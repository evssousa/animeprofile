// Sequência, recorde e saves em uma linha, e quanto falta para o próximo nível.
import { CARTAO } from "~/components/base";
import type { EstadoCheckin, PremioNivel } from "~/server/economia/checkin.server";
import { BarraMeta } from "./BarraMeta";
import { nf, plural } from "./util";

function textoPremio(p: PremioNivel | null) {
  if (!p) return "";
  const l = [p.coins > 0 && `${nf.format(p.coins)} AP`, p.rubis > 0 && `${nf.format(p.rubis)} Rubis`, p.saves > 0 && `${p.saves} ${plural(p.saves, "save", "saves")}`, p.moldura && "moldura nova", p.corNome && "cor de nome nova", p.emblema && "emblema novo"].filter(Boolean);
  return l.length ? `Prêmio: ${l.join(", ")}` : "";
}

export function SeusNumeros({ estado }: { estado: EstadoCheckin }) {
  const { nivel } = estado.metas;
  const premio = textoPremio(nivel.premio);
  return (
    <section aria-label="Seus números" className={`${CARTAO} rounded-3xl p-4 sm:p-6`}>
      <dl className="grid grid-cols-3 divide-x divide-line text-center">
        {[
          ["Sequência", nf.format(estado.sequencia)],
          ["Recorde", nf.format(estado.recorde)],
          ["Saves", `${estado.saves.tem}/${estado.saves.max}`],
        ].map(([rotulo, valor]) => (
          <div key={rotulo} className="flex flex-col-reverse" title={rotulo === "Saves" ? "Um save cobre um dia que você faltou." : undefined}>
            <dt className="text-[13px] text-ink-soft">{rotulo}</dt>
            <dd className="font-display text-2xl leading-tight font-bold">{valor}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-4 border-t border-line pt-4">
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3">
          <p className="font-semibold">Nível {nivel.proximo}</p>
          <p className="text-[13px] text-ink-soft tabular-nums">Faltam {nf.format(nivel.xpFalta)} XP</p>
        </div>
        <BarraMeta valor={nivel.xpNoNivel} extra={estado.jaFeito ? 0 : estado.premio.xp} max={nivel.xpDoNivel} tom="info" rotulo={`XP para o nível ${nivel.proximo}`} />
        {premio && <p className="mt-2 text-[13px] text-ink-soft">{premio}</p>}
      </div>
    </section>
  );
}
