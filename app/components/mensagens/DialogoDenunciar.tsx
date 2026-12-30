// Janela "Denunciar" (a pessoa): o que vai junto, o motivo, uma nota opcional e "Bloquear também" (marcada).
import { useState } from "react";
import { BOTAO_MARCA } from "~/components/base";
import { Janela } from "~/components/feed/CaixaPublicar";
import { MOTIVOS_MENSAGEM, ROTULO_MOTIVO_MENSAGEM, type MotivoMensagem } from "~/lib/mensagens";

type Props = { nome: string; podeBloquear: boolean; onFechar: () => void; onEnviar: (d: { motivo: MotivoMensagem; nota: string; bloquear: boolean }) => Promise<string | null> };

export function DialogoDenunciar({ nome, podeBloquear, onFechar, onEnviar }: Props) {
  const [motivo, setMotivo] = useState<MotivoMensagem | "">("");
  const [nota, setNota] = useState("");
  const [bloquear, setBloquear] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const enviar = async () => {
    if (!motivo) return setErro("Escolha um motivo.");
    setEnviando(true);
    const e = await onEnviar({ motivo, nota, bloquear: podeBloquear && bloquear });
    setEnviando(false);
    if (e) setErro(e);
    else onFechar();
  };
  return (
    <Janela titulo={`Denunciar ${nome}`} onFechar={onFechar}>
      <div className="min-h-0 overflow-y-auto">
        <p className="mt-2 text-sm text-ink-soft text-pretty">Vai junto uma cópia das últimas 20 mensagens desta conversa. A equipe lê só essa cópia.</p>
        <fieldset className="mt-3">
          <legend className="sr-only">Motivo</legend>
          {MOTIVOS_MENSAGEM.map((m) => (
            <label key={m} className="flex min-h-11 items-center gap-3">
              <input type="radio" name="motivo-mensagem" checked={motivo === m} onChange={() => (setMotivo(m), setErro(null))} className="size-5 accent-brand" /> {ROTULO_MOTIVO_MENSAGEM[m]}
            </label>
          ))}
        </fieldset>
        <label className="mt-2 block text-sm font-bold">
          Quer explicar? (opcional)
          <textarea value={nota} onChange={(e) => setNota(e.target.value)} maxLength={300} rows={2} className="mt-1 w-full rounded-xl border border-line bg-paper p-3 text-base font-normal focus:border-ink-soft focus:outline-none" />
        </label>
        {podeBloquear && (
          <label className="mt-2 flex min-h-11 items-center gap-3 font-semibold">
            <input type="checkbox" checked={bloquear} onChange={(e) => setBloquear(e.target.checked)} className="size-5 accent-brand" /> Bloquear {nome} também
          </label>
        )}
        {erro && <p role="alert" className="mt-2 text-sm font-semibold text-link">{erro}</p>}
        <div className="mt-4 flex justify-end">
          <button type="button" disabled={enviando} onClick={() => void enviar()} className={BOTAO_MARCA}>{enviando ? "Enviando…" : "Denunciar"}</button>
        </div>
      </div>
    </Janela>
  );
}
