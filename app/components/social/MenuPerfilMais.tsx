// "…" do perfil de outra pessoa: remover seguidor, bloquear e desbloquear.
import { useEffect, useRef, useState } from "react";
import { Ban, MoreHorizontal, UserMinus } from "lucide-react";
import type { VinculoVisto } from "./use-relacao";

export function MenuPerfilMais({ v, username }: { v: VinculoVisto; username: string }) {
  const [aberto, setAberto] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: PointerEvent) => !caixa.current?.contains(e.target as Node) && setAberto(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    document.addEventListener("pointerdown", fora);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", fora);
      document.removeEventListener("keydown", esc);
    };
  }, [aberto]);
  if (!v.carregado || !v.logado || v.relacao === "eu" || v.bloqueio === "outro") return null;
  const item = "flex min-h-11 w-full items-center gap-2.5 px-4 text-left text-[0.88rem] font-semibold hover:bg-sunken";
  return (
    <div ref={caixa} className="relative">
      <button type="button" onClick={() => setAberto((a) => !a)} aria-label="Mais opções" aria-haspopup="menu" aria-expanded={aberto} className="grid size-11 place-items-center rounded-full border border-line bg-surface hover:bg-sunken">
        <MoreHorizontal className="size-5" aria-hidden />
      </button>
      {aberto && (
        <div role="menu" className="absolute right-0 bottom-full z-30 mb-2 w-52 overflow-hidden rounded-2xl border border-line bg-surface py-1 shadow-card">
          {v.estado?.meSegue && (
            <button type="button" role="menuitem" className={item} onClick={() => (setAberto(false), void v.agir("remover"))}>
              <UserMinus className="size-4" aria-hidden /> Remover seguidor
            </button>
          )}
          <button
            type="button"
            role="menuitem"
            className={`${item} text-brand dark:text-glow`}
            onClick={() => {
              setAberto(false);
              if (v.bloqueio === "eu") return void v.agir("desbloquear");
              if (window.confirm(`Bloquear @${username}? Vocês deixam de se seguir e não podem mais interagir.`)) void v.agir("bloquear");
            }}
          >
            <Ban className="size-4" aria-hidden /> {v.bloqueio === "eu" ? "Desbloquear" : "Bloquear"}
          </button>
        </div>
      )}
    </div>
  );
}
