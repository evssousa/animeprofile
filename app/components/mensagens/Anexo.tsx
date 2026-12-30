// Figurinha, anime ou GIF antigo dentro da conversa. O GIF vem de fora do site: só carrega quando a pessoa toca.
import { useState } from "react";
import { Link } from "react-router";
import { CartaNaLuz } from "~/components/CartaNaLuz";
import type { Anexo } from "~/lib/mensagens";

export function AnexoDaMensagem({ a }: { a: Anexo }) {
  const [verGif, setVerGif] = useState(false);
  if (a.tipo === "figurinha")
    return (
      <span className="block w-[148px]">
        <CartaNaLuz raridade={a.raridade} nome={a.nome} src={a.imagem} />
      </span>
    );
  if (a.tipo === "anime")
    return (
      <span className="flex w-[260px] max-w-full items-center gap-3 rounded-2xl bg-sunken p-2.5 text-left">
        {a.capa ? <img src={a.capa} alt="" loading="lazy" className="h-20 w-14 shrink-0 rounded-lg object-cover" /> : <span className="h-20 w-14 shrink-0 rounded-lg bg-paper" />}
        <span className="min-w-0">
          <b className="line-clamp-2 leading-snug">{a.titulo}</b>
          <Link to={a.url} onClick={(e) => e.stopPropagation()} className="inline-block py-1.5 text-sm font-semibold text-link underline">Ver anime</Link>
        </span>
      </span>
    );
  if (a.tipo === "gif")
    return verGif ? (
      <img src={a.url} alt="GIF" referrerPolicy="no-referrer" className="max-h-64 w-auto max-w-[240px] rounded-2xl" />
    ) : (
      <button type="button" onClick={(e) => (e.stopPropagation(), setVerGif(true))} className="min-h-11 rounded-2xl border border-line bg-surface px-5 text-sm font-semibold hover:text-link">
        Ver GIF
      </button>
    );
  return <span className="rounded-2xl border border-line px-3.5 py-2.5 text-sm text-ink-soft italic">Isto não está mais disponível</span>;
}
