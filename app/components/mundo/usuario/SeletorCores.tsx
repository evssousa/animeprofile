// Cores de um item (móvel ou roupa): as combinações prontas e, quando o item aceita, cada cor trocada à vontade.
import { useState, type ReactNode } from "react";
import { Pipette } from "lucide-react";
import { coresUsadas, type Modelo } from "~/lib/mundo/modelo";

export const PALETA_LIVRE = ["#2b2b2b", "#7a7f8c", "#c9c9d1", "#ffffff", "#f6e7cf", "#d9a066", "#a8774c", "#5a3b2a", "#c2352b", "#ff8c42", "#ffd34f", "#7ac74f", "#2e8b57", "#4fb3e8", "#2f5fd0", "#6a4fc4", "#b388eb", "#f4a6c1", "#e75480"];

export function Bolinha({ cor, ativa, rotulo, onClick, grande = false }: { cor: string; ativa: boolean; rotulo: string; onClick: () => void; grande?: boolean }) {
  return (
    <button
      type="button"
      title={rotulo}
      aria-label={rotulo}
      aria-pressed={ativa}
      onClick={onClick}
      className={`shrink-0 rounded-full shadow-[inset_0_0_0_1px_rgb(128_110_100/.35)] ${grande ? "size-11" : "size-[38px]"} ${ativa ? "outline-3 outline-offset-2 outline-brand" : ""}`}
      style={{ background: cor }}
    />
  );
}

/** Escolher qualquer cor (abre o seletor do aparelho). */
export function CorLivre({ valor, rotulo, onChange }: { valor: string; rotulo: string; onChange: (c: string) => void }) {
  return (
    <label title={rotulo} className="relative grid size-[38px] shrink-0 cursor-pointer place-items-center rounded-full bg-[conic-gradient(#f55,#fc3,#5c5,#3cf,#66f,#f5c,#f55)] focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-brand">
      <span className="grid size-6 place-items-center rounded-full bg-white text-[#2a1f1c]"><Pipette className="size-3.5" aria-hidden /></span>
      <input type="color" value={valor} onChange={(e) => onChange(e.target.value)} aria-label={rotulo} className="absolute inset-0 size-full cursor-pointer opacity-0" />
    </label>
  );
}

export function Titulo({ children }: { children: ReactNode }) {
  return <h3 className="mb-2.5 text-[0.95rem] font-semibold">{children}</h3>;
}
export const Bolinhas = ({ children }: { children: ReactNode }) => <div className="flex flex-wrap gap-2.5">{children}</div>;

const DEGRADE = (v: Modelo["variantes"][number]) => (v.cor2 ? `linear-gradient(135deg, ${v.cor1} 50%, ${v.cor2} 50%)` : v.cor1);

export function SeletorCores({ modelo, variante, cores, livre, onChange }: { modelo: Modelo; variante: number; cores?: string[]; livre: boolean; onChange: (variante: number, cores?: string[]) => void }) {
  const usadas = coresUsadas(modelo);
  const [escolhida, setQual] = useState(0);
  const qual = usadas.includes(escolhida) ? escolhida : (usadas[0] ?? 0);
  const v = modelo.variantes[variante] ?? modelo.variantes[0];
  const atuais = [cores?.[0] ?? v.cor1, cores?.[1] ?? v.cor2 ?? v.cor1, cores?.[2] ?? v.cor3 ?? v.cor2 ?? v.cor1];
  const pintar = (c: string) => onChange(variante, atuais.map((x, i) => (i === qual ? c.toLowerCase() : x)));
  const podeLivre = livre && usadas.length > 0;
  if (modelo.variantes.length < 2 && !podeLivre) return <p className="text-sm text-ink-soft">Este item tem uma cor só.</p>;
  return (
    <div className="flex flex-col gap-5">
      {modelo.variantes.length > 1 && (
        <div>
          <Titulo>Combinações prontas</Titulo>
          <Bolinhas>
            {modelo.variantes.map((x, i) => <Bolinha key={i} grande cor={DEGRADE(x)} ativa={variante === i && !cores} rotulo={x.nome} onClick={() => onChange(i)} />)}
          </Bolinhas>
        </div>
      )}
      {podeLivre && (
        <div>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <h3 className="mr-1 text-[0.95rem] font-semibold">Do seu jeito</h3>
            {usadas.map((i, n) => (
              <button key={i} type="button" aria-pressed={qual === i} onClick={() => setQual(i)} className={`inline-flex h-9 items-center gap-2 rounded-full pr-3.5 pl-2 text-sm font-semibold ${qual === i ? "bg-ink text-paper" : "bg-sunken"}`}>
                <span className="size-5 rounded-full shadow-[inset_0_0_0_1px_rgb(128_110_100/.5)]" style={{ background: atuais[i] }} />
                Cor {n + 1}
              </button>
            ))}
          </div>
          <Bolinhas>
            {PALETA_LIVRE.map((c) => <Bolinha key={c} cor={c} ativa={Boolean(cores) && atuais[qual].toLowerCase() === c} rotulo={`Cor ${c}`} onClick={() => pintar(c)} />)}
            <CorLivre valor={atuais[qual]} rotulo="Outra cor" onChange={pintar} />
          </Bolinhas>
        </div>
      )}
    </div>
  );
}
