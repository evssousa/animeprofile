// Compartilhar o perfil: folha do aparelho ou, sem ela, copia o endereço. Com `aoCartao` (o dono, com o recurso aberto), abre um menu
// com o link e o cartão em imagem.
import { useEffect, useRef, useState } from "react";
import { Check, ImageDown, Link2, Share2 } from "lucide-react";
import { ACAO_REDONDA } from "./CabecalhoPerfil";

export function BotaoCompartilhar({ titulo, aoCartao }: { titulo: string; aoCartao?: () => void }) {
  const [aviso, setAviso] = useState("");
  const [aberto, setAberto] = useState(false);
  const caixa = useRef<HTMLSpanElement>(null);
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
  async function compartilhar() {
    setAberto(false);
    const url = window.location.href;
    try {
      if (navigator.share) return await navigator.share({ title: titulo, url });
      await navigator.clipboard.writeText(url);
      setAviso("Link copiado");
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return;
      setAviso("Não deu para copiar");
    }
    setTimeout(() => setAviso(""), 2000);
  }
  const item = "flex min-h-11 w-full items-center gap-2.5 px-4 text-left text-sm font-semibold hover:bg-sunken";
  return (
    <span ref={caixa} className="relative">
      <button type="button" onClick={() => (aoCartao ? setAberto((a) => !a) : void compartilhar())} aria-label="Compartilhar perfil" {...(aoCartao ? { "aria-haspopup": "menu" as const, "aria-expanded": aberto } : {})} className={ACAO_REDONDA}>
        {aviso === "Link copiado" ? <Check className="size-[18px]" aria-hidden /> : <Share2 className="size-[18px]" aria-hidden />}
      </button>
      {aberto && (
        <span role="menu" className="absolute top-full right-0 z-30 mt-2 block w-56 overflow-hidden rounded-2xl border border-line bg-surface py-1 shadow-card">
          <button type="button" role="menuitem" className={item} onClick={() => void compartilhar()}><Link2 className="size-4" aria-hidden /> Compartilhar o link</button>
          <button type="button" role="menuitem" className={item} onClick={() => (setAberto(false), aoCartao?.())}><ImageDown className="size-4" aria-hidden /> Cartão em imagem</button>
        </span>
      )}
      <span role="status" aria-live="polite" className={aviso ? "absolute top-full right-0 z-30 mt-2 rounded-xl bg-ink px-3 py-1.5 text-[0.8rem] font-semibold whitespace-nowrap text-paper" : "sr-only"}>{aviso}</span>
    </span>
  );
}
