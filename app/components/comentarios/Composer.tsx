// Campo de comentar (e de responder). Só texto simples; Ctrl/Cmd + Enter publica. O avatar é o da conta logada.
import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { Avatar } from "~/components/sidebar";
import { REGRAS_COMENTARIO } from "~/lib/comentarios-regras";

export const BOTAO_PRINCIPAL = "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-brand px-5 font-bold text-brand-ink hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50";

export function Composer({
  nome,
  avatar,
  onEnviar,
  placeholder = "Comente sobre a matéria…",
  rotuloBotao = "Publicar",
  inicial = "",
  compacto = false,
  autoFoco = false,
  onCancelar,
}: {
  nome: string;
  avatar: string | null;
  /** Devolve a mensagem de erro, ou null se deu certo. */
  onEnviar: (texto: string) => Promise<string | null>;
  placeholder?: string;
  rotuloBotao?: string;
  inicial?: string;
  compacto?: boolean;
  autoFoco?: boolean;
  onCancelar?: () => void;
}) {
  const [texto, setTexto] = useState(inicial);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const campo = useRef<HTMLTextAreaElement>(null);
  const n = [...texto.trim()].length;

  useEffect(() => {
    if (!autoFoco) return;
    const el = campo.current;
    el?.focus();
    el?.setSelectionRange(el.value.length, el.value.length);
  }, [autoFoco]);

  function crescer() {
    const el = campo.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 240)}px`;
  }

  async function enviar() {
    if (enviando || n < REGRAS_COMENTARIO.min) return;
    setEnviando(true);
    setErro(null);
    const e = await onEnviar(texto.trim());
    setEnviando(false);
    if (e) return setErro(e);
    setTexto("");
    if (campo.current) campo.current.style.height = "auto";
    onCancelar?.();
  }

  return (
    <div className={`flex gap-3 ${compacto ? "min-h-[4.5rem]" : ""}`}>
      <Avatar src={avatar} name={nome} size="size-10" />
      <div className="min-w-0 flex-1">
        <div className="rounded-2xl border border-line bg-surface px-4 py-3 shadow-card focus-within:border-brand/50">
          <textarea
            ref={campo}
            value={texto}
            rows={compacto ? 2 : 3}
            maxLength={REGRAS_COMENTARIO.max + 200}
            aria-label={placeholder}
            placeholder={placeholder}
            onChange={(e) => {
              setTexto(e.target.value);
              crescer();
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                void enviar();
              }
            }}
            className="max-h-60 min-h-12 w-full resize-none bg-transparent text-[0.95rem] leading-relaxed outline-none placeholder:text-ink-soft"
          />
          <div className="mt-2 flex items-center justify-between gap-3">
            <span className={`text-[0.75rem] tabular-nums ${n > 900 ? "text-brand dark:text-glow" : "text-ink-soft"}`}>
              {n}/{REGRAS_COMENTARIO.max}
              <span className="ml-3 hidden sm:inline">Seja gentil. Links aparecem como texto.</span>
            </span>
            <span className="flex items-center gap-2">
              {onCancelar && (
                <button type="button" onClick={onCancelar} className="h-10 rounded-full px-4 text-[0.9rem] font-semibold text-ink-soft hover:bg-sunken">
                  Cancelar
                </button>
              )}
              <button type="button" onClick={() => void enviar()} disabled={enviando || n < REGRAS_COMENTARIO.min} className={`${BOTAO_PRINCIPAL} ${compacto ? "h-10" : ""}`}>
                {enviando && <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />}
                {enviando ? "Publicando…" : rotuloBotao}
              </button>
            </span>
          </div>
        </div>
        {erro && (
          <p role="alert" className="mt-2 text-[0.85rem] text-brand dark:text-glow">
            {erro}
          </p>
        )}
      </div>
    </div>
  );
}
