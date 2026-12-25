// O topo das missões: a trilha das diárias até o baú do "Dia completo" (bônus por pegar todas). O baú abre quando o bônus é resgatado.
import { Check, Loader2 } from "lucide-react";
import type { CSSProperties } from "react";
import { BotoesConta } from "~/components/conta/BotoesConta";
import { useSistemas } from "~/components/layout/UserMenu";
import { Bau, BOTAO_OURO, Cena } from "~/components/recompensas/Bau";
import type { EstadoMissoes } from "~/server/missoes/estado.server";

const BOTAO = `${BOTAO_OURO} h-13 rounded-[18px] px-6 text-lg`;

export function DiaCompleto({ dados, comSessao, ocupado, onBonus, regDia }: { dados: EstadoMissoes; comSessao: boolean; ocupado: boolean; onBonus: () => void; regDia: string | null }) {
  const loginAberto = useSistemas()("perfil").visivel;
  const { bonus } = dados;
  const { feitas, total } = bonus;
  const faltam = total - feitas;
  const titulo = !comSessao
    ? "Entre para fazer missões"
    : total === 0
      ? "Suas missões"
      : bonus.resgatado
        ? "Dia completo!"
        : bonus.disponivel
          ? "O baú é seu!"
          : `Complete as ${total} de hoje e abra o baú`;
  const texto = !comSessao
    ? "Leia, comente e colecione para ganhar AP e trocar por pacotes de figurinhas."
    : total === 0
      ? "Novas missões chegam em breve."
      : bonus.resgatado
        ? `Você ganhou o bônus de ${bonus.coins} AP.${regDia ? ` Novas missões em ${regDia}.` : ""}`
        : bonus.disponivel
          ? "Você pegou todas as missões de hoje."
          : `${faltam === 1 ? "Falta 1" : `Faltam ${faltam}`} para ganhar mais ${bonus.coins} AP e ${bonus.xp} XP.`;
  return (
    <Cena aberta={bonus.resgatado} aria-label="Dia completo" className="p-5 sm:px-8 sm:py-7">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h2 className="max-w-[17ch] font-display text-[1.4rem] leading-[1.1] font-extrabold text-balance min-[360px]:text-[1.65rem] sm:text-3xl">{titulo}</h2>
          <p className="mt-2 max-w-[46ch] text-[0.95rem] leading-snug text-[#ffdcd2] text-pretty">{texto}</p>
        </div>
        <Bau key={String(bonus.resgatado)} aberto={bonus.resgatado} className="-my-1 w-24 shrink-0 min-[360px]:w-31 sm:mr-4 sm:w-52" />
      </div>
      {!comSessao && loginAberto && (
        <div className="mt-4 [&_a]:text-white">
          <BotoesConta redirect="/missoes" className={`${BOTAO} text-[#3a1d00]!`} />
        </div>
      )}
      {comSessao && bonus.disponivel && (
        <button type="button" onClick={onBonus} disabled={ocupado} aria-busy={ocupado || undefined} className={`${BOTAO} mt-4 w-full sm:w-auto sm:px-10`}>
          {ocupado && <Loader2 className="size-5 animate-spin motion-reduce:animate-none" aria-hidden />} Abrir o baú: +{bonus.coins} AP
        </button>
      )}
      {comSessao && total > 1 && (
        <div role="img" aria-label={`${feitas} de ${total} missões de hoje feitas`} className="trilha mt-5" style={{ "--c": `${(Math.max(0, feitas - 1) / (total - 1)) * 100}%` } as CSSProperties}>
          {Array.from({ length: total }, (_, i) => (
            <span key={i} className={`trilha-passo ${i < feitas ? "trilha-passo--feito" : ""}`}>
              {i < feitas ? <Check className="size-4.5" strokeWidth={3.4} /> : i + 1}
            </span>
          ))}
        </div>
      )}
    </Cena>
  );
}
