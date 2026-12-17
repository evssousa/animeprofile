// Etiqueta curta da relação: Amigos, Te segue ou Seguindo (nada para quem não tem ligação).
import type { Relacao } from "~/lib/social/relacoes";

const CHIPS: Partial<Record<Relacao, [string, string]>> = {
  amigos: ["Amigos", "bg-ok-soft text-ok"],
  te_segue: ["Te segue", "bg-brand-soft text-brand dark:text-glow"],
  seguindo: ["Seguindo", "border border-line bg-surface text-ink"],
};

export function ChipRelacao({ relacao, className = "" }: { relacao: Relacao; className?: string }) {
  const c = CHIPS[relacao];
  return c ? <span className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-[0.72rem] font-semibold ${c[1]} ${className}`}>{c[0]}</span> : null;
}
