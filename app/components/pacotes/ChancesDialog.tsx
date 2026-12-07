import { X } from "lucide-react";
import { RARITIES, RARITY_LABEL, RARITY_STYLE } from "~/lib/stickers";
import type { Oferta } from "~/lib/use-pacotes";

export function ChancesDialog({ oferta, onClose }: { oferta: Oferta; onClose: () => void }) {
  const c = oferta.chances;
  return (
    <div role="dialog" aria-modal="true" aria-label="Chances dos pacotes" className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" onClick={onClose}>
      <div className="w-full max-w-sm rounded-2xl bg-surface p-5 text-ink" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="text-[1.1rem] font-bold">Chances dos pacotes</h2>
          <button type="button" onClick={onClose} autoFocus aria-label="Fechar" className="grid size-10 place-items-center rounded-full hover:bg-sunken">
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <ul className="mt-3 divide-y divide-line text-[0.95rem]">
          {RARITIES.map((r) => (
            <li key={r} className="flex justify-between py-2">
              <span className={`font-bold ${r === "comum" ? "" : ""}`} style={{ color: undefined }}>
                <span className={`${RARITY_STYLE[r].text} rounded bg-night px-2 py-0.5 text-[0.8rem]`}>{RARITY_LABEL[r]}</span>
              </span>
              <span className="tabular-nums">{c[r]}%</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[0.85rem] text-ink-soft">Pacote dourado: {String(c.douradoPct).replace(".", ",")}% de chance de todas as figurinhas virem lendárias (pacotes com AP Coins).</p>
        {oferta.figurinhaDoDia && (
          <p className="mt-2 flex items-center gap-2 text-[0.85rem] text-ink-soft">
            {oferta.figurinhaDoDia.thumb && <img src={oferta.figurinhaDoDia.thumb} alt="" className="h-10 w-[30px] rounded object-cover" />}
            <span>
              Figurinha do dia: <b className="text-ink">{oferta.figurinhaDoDia.nome ?? "—"}</b>. {c.figDiaPct}% de chance quando sair uma {oferta.figurinhaDoDia.rarity === "lendario" ? "lendária" : "épica"} no pacote geral.
            </span>
          </p>
        )}
      </div>
    </div>
  );
}
