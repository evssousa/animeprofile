// As interações como botões coloridos (azul, vermelho, amarelo e verde). Travada pelo nível do laço: cadeado e o que falta.
import { Check, Lock, MoreHorizontal } from "lucide-react";
import { INTERACOES, RAPIDAS, type TipoInteracao } from "~/lib/mundo/interacoes";
import { iconeInteracao } from "./apoio";

const COR: Record<string, string> = { oi: "#3f74e0", abraco: "#d8453a", toca_aqui: "#c97e08", cutucar: "#22935a", danca: "#3f74e0", coracao: "#d8453a", reverencia: "#c97e08", batalha: "#22935a" };
const CURTO: Record<string, string> = { danca: "Dançar", batalha: "Batalha" };
const BLOCO = "relative grid size-[58px] place-items-center rounded-[20px] text-white shadow-[inset_0_-4px_0_rgb(0_0_0/.2),inset_0_1px_0_rgb(255_255_255/.3)] transition-transform group-hover:scale-105 motion-reduce:transition-none max-[359px]:size-[50px]";

type Props = { ativa?: TipoInteracao | null; rapido?: boolean; travada?: (t: TipoInteracao) => boolean; trava?: (t: TipoInteracao) => string; enviadas?: Set<string>; onEscolher: (t: TipoInteracao) => void; onMais?: () => void };

export function GradeInteracoes({ ativa = null, rapido = false, travada, trava, enviadas, onEscolher, onMais }: Props) {
  const lista = rapido ? INTERACOES.filter((i) => (RAPIDAS as string[]).includes(i.id)) : INTERACOES;
  return (
    <ul aria-label="Interações" className={`grid gap-x-1.5 gap-y-3.5 ${rapido ? "grid-cols-5" : "grid-cols-4"}`}>
      {lista.map((i) => {
        const Icone = iconeInteracao(i.icone);
        const presa = travada?.(i.id) ?? false;
        return (
          <li key={i.id}>
            <button type="button" onClick={() => onEscolher(i.id)} aria-pressed={ativa === i.id} title={presa ? "Trancada: toque para ver a prévia" : i.rotulo} className="group grid w-full justify-items-center gap-1.5 text-center">
              <span className={`${BLOCO} ${rapido ? "!size-12 !rounded-2xl" : ""} ${ativa === i.id ? "outline-3 outline-offset-3 outline-current/60" : ""} ${presa ? "opacity-45 grayscale" : ""}`} style={{ background: COR[i.id] }}>
                <Icone className={rapido ? "size-5" : "size-[25px]"} aria-hidden />
                {presa && <Lock className="absolute -top-1 -right-1 size-5 rounded-full bg-black p-1 text-white" aria-label="trancada" />}
                {enviadas?.has(i.id) && <Check className="absolute -top-1 -right-1 size-5 rounded-full bg-[#1f9d57] p-1 text-white" strokeWidth={3.5} aria-label="enviada" />}
              </span>
              <span className="text-xs leading-tight font-semibold">{CURTO[i.id] ?? i.rotulo}</span>
              {presa && trava && <span className="-mt-1 text-[11px] leading-tight text-ink-soft">{trava(i.id)}</span>}
            </button>
          </li>
        );
      })}
      {rapido && onMais && (
        <li>
          <button type="button" onClick={onMais} className="group grid w-full justify-items-center gap-1.5 text-center">
            <span className="grid size-12 place-items-center rounded-2xl bg-sunken"><MoreHorizontal className="size-5" aria-hidden /></span>
            <span className="text-xs leading-tight font-semibold">Mais</span>
          </button>
        </li>
      )}
    </ul>
  );
}
