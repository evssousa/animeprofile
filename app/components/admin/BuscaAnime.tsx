// Busca de anime no catálogo (e no AniList, se achar pouco), com lista navegável pelo teclado. Usa /admin/posts/anime.
// Serve aos pedidos à IA (Artigos com IA e Quizzes) e ao editor de quiz.
import { useEffect, useId, useState } from "react";
import { Loader2, Search } from "lucide-react";

const campo = "mt-1 w-full rounded-[10px] border border-line bg-surface px-3 text-[0.9rem] focus:outline-none";

export type Achado = { id: number; titulo: string; info: string };

export function BuscaAnime({ onEscolher }: { onEscolher: (a: Achado) => void }) {
  const [q, setQ] = useState("");
  const [itens, setItens] = useState<Achado[]>([]);
  const [ativo, setAtivo] = useState(0);
  const [carregando, setCarregando] = useState(false);
  const lista = useId();
  useEffect(() => {
    const termo = q.trim();
    if (termo.length < 2) return setItens([]);
    const ctl = new AbortController();
    const t = setTimeout(() => {
      setCarregando(true);
      fetch(`/admin/posts/anime?q=${encodeURIComponent(termo)}`, { signal: ctl.signal, credentials: "same-origin" })
        .then((r) => (r.ok ? r.json() : { itens: [] }))
        .then((b: { itens: Achado[] }) => {
          setItens(b.itens.slice(0, 8));
          setAtivo(0);
        })
        .catch(() => {})
        .finally(() => setCarregando(false));
    }, 300);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [q]);
  const escolher = (a: Achado) => {
    onEscolher(a);
    setQ("");
    setItens([]);
  };
  return (
    <div className="relative">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 mt-0.5 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (!itens.length) return;
            if (e.key === "ArrowDown") (e.preventDefault(), setAtivo((a) => (a + 1) % itens.length));
            else if (e.key === "ArrowUp") (e.preventDefault(), setAtivo((a) => (a - 1 + itens.length) % itens.length));
            else if (e.key === "Enter") (e.preventDefault(), escolher(itens[ativo]));
            else if (e.key === "Escape") setItens([]);
          }}
          role="combobox"
          aria-expanded={itens.length > 0}
          aria-controls={lista}
          aria-activedescendant={itens.length ? `${lista}-${ativo}` : undefined}
          aria-label="Buscar anime no catálogo"
          placeholder="Buscar no catálogo (nome ou id)"
          className={`${campo} h-11 pl-9`}
        />
        {carregando && <Loader2 className="absolute top-1/2 right-3 mt-0.5 size-4 -translate-y-1/2 animate-spin text-ink-soft motion-reduce:animate-none" aria-hidden />}
      </div>
      {itens.length > 0 && (
        <ul id={lista} role="listbox" className="absolute z-10 mt-1 max-h-72 w-full overflow-auto rounded-xl border border-line bg-surface p-1 shadow-lg">
          {itens.map((a, i) => (
            <li
              key={a.id}
              id={`${lista}-${i}`}
              role="option"
              aria-selected={i === ativo}
              onMouseDown={(e) => (e.preventDefault(), escolher(a))}
              onMouseEnter={() => setAtivo(i)}
              className={`cursor-pointer rounded-lg px-3 py-2 text-[0.88rem] ${i === ativo ? "bg-sunken" : ""}`}
            >
              <span className="font-semibold">{a.titulo}</span>
              {a.info && <span className="text-ink-soft"> · {a.info}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

