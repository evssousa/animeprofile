// Barra de salvar do perfil: só aparece com mudança (presa embaixo da tela) ou logo depois de salvar.
import { Check } from "lucide-react";
import { BotaoMarca } from "~/components/base";

export function BarraSalvar({ mudou, salvando, salvo, erro, onDescartar }: { mudou: boolean; salvando: boolean; salvo: boolean; erro?: string | null; onDescartar: () => void }) {
  if (!mudou && !salvo) return null;
  return (
    <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 mt-5 flex items-center gap-2 rounded-full bg-ink py-2 pr-2 pl-5 text-paper shadow-card lg:bottom-5 lg:ml-auto lg:w-fit lg:gap-4">
      <p role="status" className="min-w-0 flex-1 text-[0.95rem] leading-tight font-semibold">
        {erro ?? (mudou ? "Falta salvar" : <span className="inline-flex min-h-11 items-center gap-2 pr-3 text-sm"><Check className="size-4 shrink-0" aria-hidden /> Salvo. Todos veem em até 3 minutos.</span>)}
      </p>
      {mudou && (
        <>
          <button type="button" onClick={onDescartar} className="h-11 rounded-full px-3 text-sm font-semibold hover:underline">Descartar</button>
          <BotaoMarca type="submit" carregando={salvando}>Salvar</BotaoMarca>
        </>
      )}
    </div>
  );
}
