// Janela "Reportar comentário": motivo + nota opcional. Um único <dialog> por comentário que está sendo reportado (aberto só sob demanda).
import { useEffect, useRef, useState } from "react";
import { MOTIVOS_COMENTARIO, ROTULO_MOTIVO, type MotivoComentario } from "~/lib/comentarios-regras";

export function DialogoReportar({ aberto, onFechar, onEnviar, titulo = "Reportar comentário" }: { titulo?: string; aberto: boolean; onFechar: () => void; onEnviar: (motivo: MotivoComentario, nota: string) => Promise<string | null> }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [motivo, setMotivo] = useState<MotivoComentario | "">("");
  const [nota, setNota] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (aberto && !d.open) {
      setMotivo("");
      setNota("");
      setErro(null);
      d.showModal();
    }
    if (!aberto && d.open) d.close();
  }, [aberto]);

  async function enviar() {
    if (!motivo) return setErro("Escolha um motivo.");
    setEnviando(true);
    const e = await onEnviar(motivo, nota);
    setEnviando(false);
    if (e) setErro(e);
  }

  return (
    <dialog ref={ref} onClose={onFechar} aria-labelledby="rep-titulo" className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-2xl border border-line bg-surface p-5 text-ink backdrop:bg-black/60">
      <h2 id="rep-titulo" className="text-[1.1rem] font-extrabold">{titulo}</h2>
      <fieldset className="mt-3 flex flex-col gap-2">
        <legend className="sr-only">Motivo</legend>
        {MOTIVOS_COMENTARIO.map((m) => (
          <label key={m} className="flex min-h-11 items-center gap-2 text-[0.92rem]">
            <input type="radio" name="motivo-comentario" value={m} checked={motivo === m} onChange={() => setMotivo(m)} className="size-4" /> {ROTULO_MOTIVO[m]}
          </label>
        ))}
      </fieldset>
      <label className="mt-3 block text-[0.85rem] font-bold">
        Quer explicar? (opcional)
        <textarea value={nota} onChange={(e) => setNota(e.target.value)} maxLength={300} rows={3} className="mt-1 w-full rounded-[10px] border border-line bg-surface p-3 text-base font-normal focus:border-ink-soft focus:outline-none sm:text-[0.9rem]" />
      </label>
      {erro && (
        <p role="alert" className="mt-2 text-[0.85rem] text-brand dark:text-glow">
          {erro}
        </p>
      )}
      <div className="mt-4 flex justify-end gap-2">
        <button type="button" onClick={onFechar} className="h-11 rounded-full border border-line px-4 font-bold hover:bg-sunken">
          Cancelar
        </button>
        <button type="button" disabled={enviando} onClick={() => void enviar()} className="h-11 rounded-full bg-brand px-4 font-bold text-brand-ink hover:brightness-110 disabled:opacity-60">
          {enviando ? "Enviando…" : "Enviar"}
        </button>
      </div>
    </dialog>
  );
}
