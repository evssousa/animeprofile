// O "+" do campo de escrever: mandar um GIF ou um anime. Sem a chave do Klipy, o GIF não aparece.
import { useEffect, useRef, useState } from "react";
import { ImagePlay, Plus, Tv } from "lucide-react";
import { EscolherAnime } from "~/components/feed/CaixaPublicar";
import { EscolherGif } from "./EscolherGif";
import type { Junto } from "./usar-conversa";

export function Juntar({ gifChave, aoEscolher }: { gifChave: string | null; aoEscolher: (j: Junto) => void }) {
  const [aberto, setAberto] = useState(false);
  const [janela, setJanela] = useState<"gif" | "anime" | null>(null);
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

  const abrir = (j: "gif" | "anime") => (setAberto(false), setJanela(j));
  const item = "flex min-h-11 w-full items-center gap-2.5 px-4 text-left text-[0.9rem] font-semibold hover:bg-sunken";

  return (
    <div ref={caixa} className="relative shrink-0">
      <button type="button" onClick={() => setAberto((a) => !a)} aria-label={gifChave ? "Mandar GIF ou anime" : "Mandar um anime"} aria-haspopup="menu" aria-expanded={aberto} className="grid size-11 place-items-center rounded-full bg-sunken hover:text-link">
        <Plus className="size-5" aria-hidden />
      </button>
      {aberto && (
        <div role="menu" className="absolute bottom-full left-0 z-30 mb-2 w-48 overflow-hidden rounded-2xl border border-line bg-surface py-1 shadow-card">
          {gifChave && (
            <button type="button" role="menuitem" className={item} onClick={() => abrir("gif")}>
              <ImagePlay className="size-4" aria-hidden /> GIF
            </button>
          )}
          <button type="button" role="menuitem" className={item} onClick={() => abrir("anime")}>
            <Tv className="size-4" aria-hidden /> Anime
          </button>
        </div>
      )}
      {janela === "gif" && gifChave && (
        <EscolherGif chave={gifChave} onFechar={() => setJanela(null)} onEscolher={(g) => (setJanela(null), aoEscolher({ tipo: "gif", id: g.url, previa: g.previa, rotulo: g.titulo, imagem: g.previa }))} />
      )}
      {janela === "anime" && <EscolherAnime onFechar={() => setJanela(null)} onEscolher={(a) => (setJanela(null), aoEscolher({ tipo: "anime", id: String(a.id), rotulo: a.titulo, imagem: a.capa }))} />}
    </div>
  );
}
