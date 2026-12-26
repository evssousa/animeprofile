// Abas em pílula do perfil e do Editar perfil. No celular dividem a largura; se não couberem, rolam para o lado.
import type { LucideIcon } from "lucide-react";

export type Aba<T extends string> = { chave: T; rotulo: string; icone?: LucideIcon };

export function AbasPerfil<T extends string>({ abas, ativa, onMudar, rotulo = "Seções do perfil", className = "my-6" }: { abas: Aba<T>[]; ativa: T; onMudar: (c: T) => void; rotulo?: string; className?: string }) {
  function tecla(e: React.KeyboardEvent, i: number) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const n = abas[(i + (e.key === "ArrowRight" ? 1 : -1) + abas.length) % abas.length];
    onMudar(n.chave);
    document.getElementById(`aba-${n.chave}`)?.focus();
  }
  return (
    <div role="tablist" aria-label={rotulo} className={`flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${className}`}>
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
            className={`inline-flex h-11 flex-auto items-center justify-center gap-2 rounded-full px-3 text-[0.95rem] font-semibold whitespace-nowrap transition-colors max-[359px]:px-2 max-[359px]:text-sm sm:flex-none sm:px-5.5 ${on ? "bg-gradient-brand" : "bg-sunken hover:text-link"}`}
          >
            {a.icone && <a.icone className="size-4 max-sm:hidden" aria-hidden />} {a.rotulo}
          </button>
        );
      })}
    </div>
  );
}
