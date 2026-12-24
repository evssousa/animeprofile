// Peças visuais do laço entre duas pessoas (docs/plano-quarto-lacos-loja.md): selo do nível, barra até o próximo e a
// chama da sequência de dias (viva, em risco ou apagada).
import { Flame, Star } from "lucide-react";
import { MARCOS_SEQUENCIA, NIVEL_MAX_SEM_AMIZADE, type LacoVisto } from "~/lib/mundo/lacos";

/** Cor de cada nível (Conhecidos → Nakama). */
const COR = ["bg-white/15 text-white/80", "bg-info-soft text-info", "bg-ok-soft text-ok", "bg-brand-soft text-brand dark:text-glow", "bg-coin-soft text-coin"] as const;
const COR_CLARA = ["bg-sunken text-ink-soft", "bg-info-soft text-info", "bg-ok-soft text-ok", "bg-brand-soft text-brand dark:text-glow", "bg-coin-soft text-coin"] as const;

export function SeloLaco({ laco, claro = false }: { laco: LacoVisto; claro?: boolean }) {
  return (
    <span className={`inline-flex h-6 items-center rounded-full px-2.5 text-[0.7rem] font-bold whitespace-nowrap ${(claro ? COR_CLARA : COR)[laco.nivel] ?? COR[0]}`}>
      {laco.nome}
      {laco.estrelas > 0 && (
        <span className="ml-1 inline-flex items-center gap-0.5" title={`${laco.estrelas} ${laco.estrelas === 1 ? "estrela" : "estrelas"}: 30 dias seguidos cada`}>
          {laco.estrelas}
          <Star className="size-3 fill-current" aria-hidden />
        </span>
      )}
    </span>
  );
}

export function ChamaSequencia({ laco, claro = false }: { laco: LacoVisto; claro?: boolean }) {
  if (laco.estado === "nenhuma") return null;
  const risco = laco.estado === "risco";
  return (
    <span title={risco ? "A sequência acaba hoje se os dois não interagirem" : "Dias seguidos em que vocês dois interagiram"} className={`inline-flex h-6 items-center gap-1 rounded-full px-2 text-[0.72rem] font-bold tabular-nums ${risco ? "bg-warn-soft text-warn motion-safe:animate-pulse" : claro ? "bg-[#ff7a2f]/15 text-[#e8591a] dark:text-[#ffb27a]" : "bg-[#ff7a2f]/20 text-[#ffb27a]"}`}>
      <Flame className="size-3.5 fill-current" aria-hidden />
      {laco.sequencia} {laco.sequencia === 1 ? "dia" : "dias"}
    </span>
  );
}

/** Texto curto do que falta (para baixo do nome ou na janela). */
export function dicaLaco(laco: LacoVisto, nome: string): string {
  if (laco.estado === "risco") {
    if (laco.faltaEu && laco.faltaOutro) return `Interajam hoje para manter os ${laco.sequencia} dias.`;
    if (laco.faltaEu) return `${nome} já veio hoje: sua vez de manter os ${laco.sequencia} dias.`;
    return `Você já foi hoje; falta ${nome} retribuir para manter os ${laco.sequencia} dias.`;
  }
  if (!laco.amigos && laco.nivel >= NIVEL_MAX_SEM_AMIZADE) {
    const destrava = laco.nivel === NIVEL_MAX_SEM_AMIZADE && laco.proximo ? `destravar ${laco.proximo}` : "voltar a subir o laço";
    return `Sigam um ao outro para ${destrava}.`;
  }
  if (laco.estado === "viva") {
    const marco = laco.amigos ? MARCOS_SEQUENCIA.find((m) => m > laco.sequencia) : undefined; // o prêmio é entre amigos
    const faltam = marco ? marco - laco.sequencia : 0;
    const premio = marco ? ` ${faltam === 1 ? "Falta 1 dia" : `Faltam ${faltam} dias`} para o prêmio dos ${marco} dias.` : "";
    const estrela = !laco.proximo && laco.estrelas < 5 ? ` Próxima estrela em ${30 * (laco.estrelas + 1) - laco.sequencia} dias.` : "";
    return `${laco.proximo ? `Faltam ${laco.falta} para ${laco.proximo}.` : "Laço no máximo."} Sequência garantida hoje.${premio}${premio ? "" : estrela}`;
  }
  if (!laco.faltaEu && laco.faltaOutro) return `Quando ${nome} retribuir hoje, começa uma sequência.`;
  return laco.proximo ? `Faltam ${laco.falta} para ${laco.proximo}. Interajam os dois no mesmo dia para começar uma sequência.` : "Laço no máximo.";
}

export function BarraLaco({ laco, nome, claro = false }: { laco: LacoVisto; nome: string; claro?: boolean }) {
  return (
    <div className={`flex flex-col gap-1.5 rounded-2xl p-3 ${claro ? "bg-sunken" : "bg-white/5"}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className={`text-[0.78rem] font-semibold ${claro ? "text-ink-soft" : "text-white/70"}`}>Laço com {nome}</span>
        <SeloLaco laco={laco} claro={claro} />
        <ChamaSequencia laco={laco} claro={claro} />
        <span className={`ml-auto text-[0.72rem] tabular-nums ${claro ? "text-ink-soft" : "text-white/60"}`}>{laco.pontos} pts</span>
      </div>
      <div className={`h-1.5 overflow-hidden rounded-full ${claro ? "bg-line" : "bg-white/10"}`} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(laco.fracao * 100)} aria-label={laco.proximo ? `Progresso até ${laco.proximo}` : "Laço no máximo"}>
        <div className="h-full rounded-full bg-gradient-brand" style={{ width: `${Math.round(laco.fracao * 100)}%` }} />
      </div>
      <p className={`text-[0.75rem] ${claro ? "text-ink-soft" : "text-white/65"}`}>{dicaLaco(laco, nome)}</p>
    </div>
  );
}
