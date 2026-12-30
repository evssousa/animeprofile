// O "+" do campo de escrever: mandar uma figurinha da coleção ou um anime.
import { useEffect, useRef, useState } from "react";
import { Plus, Sparkles, Tv } from "lucide-react";
import { EscolherAnime, EscolherFigurinha } from "~/components/feed/CaixaPublicar";
import type { MinhaFigurinha } from "~/server/feed/feed.server";
import type { Junto } from "./usar-conversa";

export function Juntar({ aoEscolher }: { aoEscolher: (j: Junto) => void }) {
  const [aberto, setAberto] = useState(false);
  const [janela, setJanela] = useState<"figurinha" | "anime" | null>(null);
  const [figurinhas, setFigurinhas] = useState<MinhaFigurinha[] | null>(null);
  const [erro, setErro] = useState(false);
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

  const abrirFigurinhas = async () => {
    setAberto(false);
    setErro(false);
    const j = await fetch("/api/mensagens?pecas=1", { credentials: "same-origin" }).then((r) => r.json()).catch(() => null);
    if (!j?.ok) return setErro(true);
    setFigurinhas(j.figurinhas);
    setJanela("figurinha");
  };
  const item = "flex min-h-11 w-full items-center gap-2.5 px-4 text-left text-[0.9rem] font-semibold hover:bg-sunken";

  return (
    <div ref={caixa} className="relative shrink-0">
      <button type="button" onClick={() => setAberto((a) => !a)} aria-label="Mandar figurinha ou anime" aria-haspopup="menu" aria-expanded={aberto} className="grid size-11 place-items-center rounded-full bg-sunken hover:text-link">
        <Plus className="size-5" aria-hidden />
      </button>
      {aberto && (
        <div role="menu" className="absolute bottom-full left-0 z-30 mb-2 w-48 overflow-hidden rounded-2xl border border-line bg-surface py-1 shadow-card">
          <button type="button" role="menuitem" className={item} onClick={() => void abrirFigurinhas()}>
            <Sparkles className="size-4" aria-hidden /> Figurinha
          </button>
          <button type="button" role="menuitem" className={item} onClick={() => (setAberto(false), setJanela("anime"))}>
            <Tv className="size-4" aria-hidden /> Anime
          </button>
        </div>
      )}
      {erro && <p role="alert" className="absolute bottom-full left-0 mb-2 w-max rounded-xl border border-line bg-surface px-3 py-2 text-sm font-semibold text-link shadow-card">Sem conexão. Tente de novo.</p>}
      {janela === "figurinha" && figurinhas && (
        <EscolherFigurinha lista={figurinhas} onFechar={() => setJanela(null)} onEscolher={(f) => (setJanela(null), aoEscolher({ tipo: "figurinha", id: f.id, rotulo: f.nome, imagem: f.imagem }))} />
      )}
      {janela === "anime" && <EscolherAnime onFechar={() => setJanela(null)} onEscolher={(a) => (setJanela(null), aoEscolher({ tipo: "anime", id: String(a.id), rotulo: a.titulo, imagem: a.capa }))} />}
    </div>
  );
}
