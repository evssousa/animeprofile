import { Loader2 } from "lucide-react";

/** Interruptor liga/desliga com rótulo visível (área de toque de 44 px). `visivel` encurta o texto na tela quando o `rotulo` (lido em voz alta) repete o nome do item. `tom` escolhe a cor de "ligado": ok (verde) ou info (azul). */
export function Interruptor({ ligado, rotulo, visivel, tom = "ok", ocupado, disabled, dica, onMudar }: { ligado: boolean; rotulo: string; visivel?: string; tom?: "ok" | "info"; ocupado?: boolean; disabled?: boolean; dica?: string; onMudar: (v: boolean) => void }) {
  const travado = disabled || ocupado;
  return (
    <label title={dica} className={`inline-flex min-h-11 items-center gap-2 text-[0.85rem] font-semibold ${disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}>
      {visivel ?? rotulo}
      <button
        type="button"
        role="switch"
        aria-checked={ligado}
        aria-label={rotulo}
        disabled={travado}
        onClick={() => onMudar(!ligado)}
        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors duration-150 motion-reduce:transition-none ${ligado ? `border-transparent ${tom === "info" ? "bg-info" : "bg-ok"}` : "border-line bg-sunken hover:bg-line"}`}
      >
        <span className={`grid size-5 place-items-center rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,.3)] transition-transform duration-150 motion-reduce:transition-none ${ligado ? "translate-x-6" : "translate-x-1"}`}>
          {ocupado && <Loader2 className="size-3 animate-spin text-ink-soft motion-reduce:animate-none" aria-hidden />}
        </span>
      </button>
    </label>
  );
}
