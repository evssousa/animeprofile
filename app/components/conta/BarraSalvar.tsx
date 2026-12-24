// Barra de salvar do formulário do perfil: discreta sem mudança, grudada embaixo com mudança.
import { Check } from "lucide-react";
import { BotaoMarca } from "~/components/base";

export function BarraSalvar({ mudou, salvando, salvo, erro, onDescartar }: { mudou: boolean; salvando: boolean; salvo: boolean; erro?: string | null; onDescartar: () => void }) {
  return (
    <div
      className={`flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border p-2.5 pl-4 ${mudou ? "sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 border-brand/40 bg-surface/95 shadow-card backdrop-blur lg:bottom-4" : "border-line bg-surface"}`}
    >
      <p role="status" className={`min-w-0 flex-1 text-sm ${mudou ? "font-semibold" : "text-ink-soft"}`}>
        {erro ? <span className="font-semibold text-brand dark:text-glow">{erro}</span> : mudou ? "Alterações não salvas" : salvo ? (
          <span className="inline-flex items-center gap-1.5 text-ok"><Check className="size-4" aria-hidden /> Salvo. Pode levar até 3 minutos para aparecer para todos.</span>
        ) : "Tudo salvo."}
      </p>
      {mudou && (
        <button type="button" onClick={onDescartar} className="h-11 rounded-full px-3 text-sm font-semibold text-ink-soft hover:text-ink">
          Descartar
        </button>
      )}
      <BotaoMarca type="submit" carregando={salvando} disabled={!mudou}>
        Salvar
      </BotaoMarca>
    </div>
  );
}
