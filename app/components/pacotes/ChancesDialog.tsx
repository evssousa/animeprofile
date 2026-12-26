import { X } from "lucide-react";
import { PACOTES, TIPOS_GERAIS, chancesDoPacote } from "~/lib/economia/pacotes";
import { RARITIES, RARITY_LABEL, RARITY_STYLE } from "~/lib/stickers";
import type { Oferta } from "~/lib/use-pacotes";

export function ChancesDialog({ oferta, onClose }: { oferta: Oferta; onClose: () => void }) {
  const c = oferta.chances;
  return (
    <div role="dialog" aria-modal="true" aria-label="Chances dos pacotes" className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" onClick={onClose}>
      <div className="max-h-[calc(100dvh-2rem)] w-full max-w-sm overflow-y-auto rounded-2xl bg-surface p-4 sm:p-5 text-ink" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="text-[1.1rem] font-bold">Chances dos pacotes</h2>
          <button type="button" onClick={onClose} autoFocus aria-label="Fechar" className="grid size-10 place-items-center rounded-full hover:bg-sunken">
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <table className="mt-3 w-full text-center text-[0.8rem] tabular-nums">
          <thead>
            <tr>
              <th className="py-2 text-left font-semibold text-ink-soft">Pacote</th>
              {RARITIES.map((r) => (
                <th key={r} className="px-0.5 py-2 font-bold">
                  <span className={`${RARITY_STYLE[r].text} block rounded bg-night px-1 py-0.5 text-[11px]`}>{RARITY_LABEL[r]}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {([...TIPOS_GERAIS, "album5"] as const).map((t) => {
              const p = chancesDoPacote(c, PACOTES[t].minima);
              return (
                <tr key={t}>
                  <th className="py-2 text-left leading-tight font-bold">
                    {PACOTES[t].nome} <span className="block text-[11px] font-normal text-ink-soft">{PACOTES[t].quantas} figurinhas</span>
                  </th>
                  {RARITIES.map((r) => (
                    <td key={r} className={p[r] ? "" : "text-ink-soft"}>
                      {p[r] ? `${String(p[r]).replace(".", ",")}%` : "–"}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="mt-3 text-[0.85rem] text-ink-soft">Pacote dourado: {String(c.douradoPct).replace(".", ",")}% de chance de todas as figurinhas virem lendárias (Comum+ e pacotes de álbum). O pacote do dia tem as mesmas chances do Comum+, sem o dourado.</p>
        {oferta.figurinhaDoDia && (
          <p className="mt-2 flex items-center gap-2 text-[0.85rem] text-ink-soft">
            {oferta.figurinhaDoDia.thumb && <img src={oferta.figurinhaDoDia.thumb} alt="" className="h-10 w-[30px] rounded object-cover" />}
            <span>
              Figurinha do dia: <b className="text-ink">{oferta.figurinhaDoDia.nome ?? "—"}</b>. {c.figDiaPct}% de chance quando sair uma {oferta.figurinhaDoDia.rarity === "lendario" ? "lendária" : "épica"} nos pacotes gerais.
            </span>
          </p>
        )}
      </div>
    </div>
  );
}
