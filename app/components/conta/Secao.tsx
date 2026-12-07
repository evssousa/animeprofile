// Cartão de seção das telas de conta (docs/plano-editar-perfil.md): título com ícone, descrição e, opcional, um aviso à direita.
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { CARTAO } from "~/components/base";

export function Secao({ id, titulo, descricao, icone: Icone, aside, perigo = false, children }: { id?: string; titulo: string; descricao?: string; icone?: LucideIcon; aside?: ReactNode; perigo?: boolean; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={id ? `${id}-titulo` : undefined} className={`${CARTAO} scroll-mt-24 space-y-5 p-4 sm:p-6 ${perigo ? "border-brand/40" : ""}`}>
      <div className="flex items-start gap-3">
        {Icone && (
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand dark:text-glow">
            <Icone className="size-4" aria-hidden />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h2 id={id ? `${id}-titulo` : undefined} className="font-display text-lg leading-tight font-bold">{titulo}</h2>
          {descricao && <p className="mt-0.5 text-sm text-ink-soft">{descricao}</p>}
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}
