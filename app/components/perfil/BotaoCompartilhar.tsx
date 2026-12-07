// Compartilhar o perfil: folha de compartilhamento do aparelho ou, sem ela, copia o endereço.
import { useState } from "react";
import { Check, Share2 } from "lucide-react";

export function BotaoCompartilhar({ titulo }: { titulo: string }) {
  const [aviso, setAviso] = useState("");
  async function compartilhar() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: titulo, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setAviso("Link copiado");
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return;
      setAviso("Não deu para copiar");
    }
    setTimeout(() => setAviso(""), 2000);
  }
  return (
    <span className="inline-flex items-center gap-2">
      <button type="button" onClick={compartilhar} aria-label="Compartilhar perfil" className="inline-flex size-11 items-center justify-center gap-2 rounded-full border border-line bg-surface text-[0.9rem] font-bold hover:bg-sunken sm:w-auto sm:px-4">
        {aviso === "Link copiado" ? <Check className="size-4" aria-hidden /> : <Share2 className="size-4" aria-hidden />}
        <span className="max-sm:hidden">Compartilhar</span>
      </button>
      <span role="status" aria-live="polite" className="text-[0.8rem] text-ink-soft">
        {aviso}
      </span>
    </span>
  );
}
