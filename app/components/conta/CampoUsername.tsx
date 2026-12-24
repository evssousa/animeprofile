// Campo do @ com o aviso "Disponível / Em uso" enquanto a pessoa digita (espera 400 ms; GET /configuracoes/username).
import { useEffect, useId, useState } from "react";
import { AtSign, Check, Loader2, X } from "lucide-react";

type Estado = { fase: "parado" } | { fase: "conferindo" } | { fase: "ok" } | { fase: "ruim"; motivo: string };

export function CampoUsername({ valor, original, onChange, travado, hint, erro }: { valor: string; original: string; onChange: (v: string) => void; travado: boolean; hint: string; erro?: string }) {
  const id = useId();
  const [estado, setEstado] = useState<Estado>({ fase: "parado" });
  const limpo = valor.trim().replace(/^@/, "").toLowerCase();
  useEffect(() => {
    if (travado || !limpo || limpo === original.toLowerCase()) {
      setEstado({ fase: "parado" });
      return;
    }
    setEstado({ fase: "conferindo" });
    const ctl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/configuracoes/username?u=${encodeURIComponent(limpo)}`, { signal: ctl.signal })
        .then((r) => r.json() as Promise<{ ok: boolean; motivo?: string }>)
        .then((j) => setEstado(j.ok ? { fase: "ok" } : { fase: "ruim", motivo: j.motivo ?? "Indisponível." }))
        .catch(() => {
          if (!ctl.signal.aborted) setEstado({ fase: "parado" });
        });
    }, 400);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [limpo, original, travado]);
  const msg = erro ?? (estado.fase === "ruim" ? estado.motivo : null);
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">@usuário</label>
      <div className="relative">
        <AtSign className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-ink-soft" aria-hidden />
        <input
          id={id}
          name="username"
          value={valor}
          onChange={(e) => onChange(e.target.value)}
          maxLength={20}
          disabled={travado}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-invalid={msg ? true : undefined}
          aria-describedby={`${id}-info`}
          className="w-full rounded-xl border border-line bg-surface py-2.5 pr-28 pl-10 text-[1rem] focus:ring-2 focus:ring-link/40 focus:outline-none disabled:opacity-60 aria-[invalid=true]:border-brand"
        />
        <span role="status" className="absolute top-1/2 right-3 flex -translate-y-1/2 items-center gap-1 text-[0.8rem] font-semibold">
          {estado.fase === "conferindo" && <Loader2 className="size-4 animate-spin text-ink-soft motion-reduce:animate-none" aria-label="Conferindo" />}
          {estado.fase === "ok" && <span className="inline-flex items-center gap-1 text-ok"><Check className="size-4" aria-hidden /> Disponível</span>}
          {estado.fase === "ruim" && <span className="inline-flex items-center gap-1 text-brand dark:text-glow"><X className="size-4" aria-hidden /> Indisponível</span>}
        </span>
      </div>
      <p id={`${id}-info`} className={`mt-1.5 text-[0.9rem] ${msg ? "font-medium text-brand dark:text-glow" : "text-ink-soft"}`}>{msg ?? hint}</p>
    </div>
  );
}
