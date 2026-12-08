// "Como funciona e chances do baú": regras curtas recolhidas.
import { ChevronDown } from "lucide-react";
import { CARTAO } from "~/components/base";
import { useSistemas } from "~/components/layout/UserMenu";
import { ESTILO_BAU, NOME_BAU, nf } from "./util";
import type { EstadoCheckin, PreviaCheckin } from "~/server/economia/checkin.server";

export function ComoFunciona({ estado, previa }: { estado: EstadoCheckin | null; previa: PreviaCheckin | null }) {
  const premium = useSistemas()("premium").visivel;
  const hora = estado?.viradaHora ?? previa?.viradaHora ?? 12;
  const bonus = estado?.marco.coins30 || previa?.marco30 || 500;
  const bau = estado?.bau ?? previa?.bau ?? [];
  return (
    <details className={`${CARTAO} group p-5 sm:p-6`}>
      <summary className="flex cursor-pointer list-none items-center justify-between font-semibold [&::-webkit-details-marker]:hidden">
        Como funciona e chances do baú
        <ChevronDown className="size-5 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
      </summary>
      <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-ink-soft">
        <li>Um resgate por dia; o dia vira {hora === 12 ? "ao meio-dia" : `às ${hora} h`} (Brasília).</li>
        <li>O prêmio cresce do dia 1 ao 30; depois o ciclo recomeça. No dia 30, bônus de +{nf.format(bonus)} AP Coins.</li>
        <li>Faltou? Cada save cobre um dia. Sem saves suficientes, a sequência volta ao dia 1.</li>
        {premium && <li>Premium multiplica os AP Coins do dia e dá +1 save nos dias 7, 14 e 21.</li>}
        <li>Todo resgate abre um baú surpresa:</li>
      </ul>
      <table className="mt-2 w-full text-sm">
        <tbody>
          {bau.map((b) => (
            <tr key={b.nivel} className="border-t border-line">
              <td className="py-1.5">
                <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${ESTILO_BAU[b.nivel]}`}>Baú {NOME_BAU[b.nivel]}</span>
              </td>
              <td className="py-1.5 text-ink-soft tabular-nums">{(b.bp / 100).toLocaleString("pt-BR")}%</td>
              <td className="py-1.5 text-right tabular-nums">{[b.coins > 0 && `${nf.format(b.coins)} AP`, b.xp > 0 && `${nf.format(b.xp)} XP`].filter(Boolean).join(" + ")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
