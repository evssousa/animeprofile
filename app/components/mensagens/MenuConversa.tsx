// Os três pontinhos da conversa: perfil, silenciar, apagar e bloquear.
import { useEffect, useRef, useState } from "react";
import { Ban, Bell, BellOff, Flag, MoreVertical, Trash2, UserRound } from "lucide-react";
import { Link } from "react-router";

type Props = { username: string | null; recebido: boolean; silenciada: boolean; bloqueada: boolean; aoSilenciar: () => void; aoApagar: () => void; aoBloquear: () => void; aoDenunciar: (() => void) | null };

export function MenuConversa({ username, recebido, silenciada, bloqueada, aoSilenciar, aoApagar, aoBloquear, aoDenunciar }: Props) {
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
  const item = "flex min-h-11 w-full items-center gap-2.5 px-4 text-left text-[0.9rem] font-semibold hover:bg-sunken";
  const fazer = (f: () => void) => () => (setAberto(false), f());
  return (
    <div ref={caixa} className="relative shrink-0">
      <button type="button" onClick={() => setAberto((a) => !a)} aria-label="Opções da conversa" aria-haspopup="menu" aria-expanded={aberto} className="grid size-11 place-items-center rounded-full hover-soft">
        <MoreVertical className="size-5" aria-hidden />
      </button>
      {aberto && (
        <div role="menu" className="absolute top-full right-0 z-30 mt-1 w-56 overflow-hidden rounded-2xl border border-line bg-surface py-1 shadow-card">
          {username && (
            <Link to={`/u/${username}`} role="menuitem" className={item}>
              <UserRound className="size-4" aria-hidden /> Ver perfil
            </Link>
          )}
          {!recebido && (
            <>
              <button type="button" role="menuitem" className={item} onClick={fazer(aoSilenciar)}>
                {silenciada ? <Bell className="size-4" aria-hidden /> : <BellOff className="size-4" aria-hidden />} {silenciada ? "Voltar a avisar" : "Silenciar avisos"}
              </button>
              <button type="button" role="menuitem" className={item} onClick={fazer(aoApagar)}>
                <Trash2 className="size-4" aria-hidden /> Apagar conversa
              </button>
            </>
          )}
          {aoDenunciar && (
            <button type="button" role="menuitem" className={`${item} text-brand dark:text-glow`} onClick={fazer(aoDenunciar)}>
              <Flag className="size-4" aria-hidden /> Denunciar usuário
            </button>
          )}
          {username && (
            <button type="button" role="menuitem" className={`${item} text-brand dark:text-glow`} onClick={fazer(aoBloquear)}>
              <Ban className="size-4" aria-hidden /> {bloqueada ? "Desbloquear" : "Bloquear"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
