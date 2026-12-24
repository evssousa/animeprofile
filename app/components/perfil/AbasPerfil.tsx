// Abas do perfil (como no site antigo): sublinhado na ativa, rolagem lateral no celular.
import type { LucideIcon } from "lucide-react";

export type Aba<T extends string> = { chave: T; rotulo: string; icone: LucideIcon };

export function AbasPerfil<T extends string>({ abas, ativa, onMudar, rotulo = "Seções do perfil" }: { abas: Aba<T>[]; ativa: T; onMudar: (c: T) => void; rotulo?: string }) {
  function tecla(e: React.KeyboardEvent, i: number) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const n = abas[(i + (e.key === "ArrowRight" ? 1 : -1) + abas.length) % abas.length];
    onMudar(n.chave);
    document.getElementById(`aba-${n.chave}`)?.focus();
  }
  return (
    <div role="tablist" aria-label={rotulo} className="mt-6 mb-6 flex items-center gap-1 overflow-x-auto border-b border-line pb-px [scrollbar-width:none]">
      {abas.map((a, i) => {
        const on = a.chave === ativa;
        return (
          <button
            key={a.chave}
            id={`aba-${a.chave}`}
            role="tab"
            type="button"
            aria-selected={on}
            aria-controls={`painel-${a.chave}`}
            tabIndex={on ? 0 : -1}
            onClick={() => onMudar(a.chave)}
            onKeyDown={(e) => tecla(e, i)}
            className={`relative inline-flex h-12 items-center gap-2 px-4 text-[0.9rem] font-medium whitespace-nowrap ${on ? "text-ink" : "text-ink-soft hover:text-ink"}`}
          >
            <a.icone className="size-4" aria-hidden /> {a.rotulo}
            {on && <span aria-hidden className="absolute inset-x-3 -bottom-px h-[3px] rounded-full bg-gradient-brand" />}
          </button>
        );
      })}
    </div>
  );
}
