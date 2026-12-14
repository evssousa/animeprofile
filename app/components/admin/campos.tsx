// Peças de formulário das janelas do painel da Loja: bloco com título, campo com erro e envio de imagem.
import { useState, type ReactNode } from "react";

export const CAMPO = "h-10 w-full rounded-lg border border-line bg-surface px-3 text-[0.9rem] text-ink max-sm:text-base";

export function Bloco({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-3">
      <legend className="mb-2 text-[0.75rem] font-bold tracking-[0.08em] text-ink-soft uppercase">{titulo}</legend>
      {children}
    </fieldset>
  );
}

export function Campo({ rotulo, erro, children }: { rotulo: string; erro?: string; children: ReactNode }) {
  return (
    <label className="grid content-start gap-1 text-[0.75rem] font-semibold text-ink-soft">
      {rotulo}
      {children}
      {erro && <span className="text-[0.8rem] font-normal text-brand dark:text-glow">{erro}</span>}
    </label>
  );
}

export function EnvioImagem({ pasta, rotulo, erro, onUrl, onOcupado }: { pasta: "frames" | "emblemas"; rotulo: string; erro?: string; onUrl: (url: string) => void; onOcupado: (v: boolean) => void }) {
  const [estado, setEstado] = useState<{ ocupado: boolean; erro?: string }>({ ocupado: false });
  async function enviar(arquivo: File) {
    setEstado({ ocupado: true });
    onOcupado(true);
    const corpo = new FormData();
    corpo.set("arquivo", arquivo);
    corpo.set("pasta", pasta);
    try {
      const r = await fetch("/admin/cosmeticos/imagem", { method: "POST", body: corpo });
      const j = (await r.json()) as { url?: string; erro?: string };
      if (j.url) onUrl(j.url);
      setEstado({ ocupado: false, erro: j.url ? undefined : (j.erro ?? "Não deu para enviar.") });
    } catch {
      setEstado({ ocupado: false, erro: "Não deu para enviar. Confira a conexão." });
    }
    onOcupado(false);
  }
  return (
    <>
      <Campo rotulo={rotulo} erro={estado.erro ?? erro}>
        <input
          type="file"
          accept="image/png,image/webp,image/gif"
          disabled={estado.ocupado}
          onChange={(e) => e.target.files?.[0] && enviar(e.target.files[0])}
          className="text-[0.85rem] file:mr-3 file:h-10 file:rounded-full file:border file:border-line file:bg-surface file:px-4 file:font-bold file:text-ink"
        />
      </Campo>
      {estado.ocupado && <p role="status" className="text-[0.8rem] text-ink-soft">Enviando…</p>}
    </>
  );
}
