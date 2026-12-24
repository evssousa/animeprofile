// Animes favoritos do perfil (todos, até MAX_FAVORITOS; os 5 primeiros são o "Top 5"). Os do botão Favoritar entram no fim. Busca no nosso catálogo pelo mesmo endereço da busca do topo.
import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Search, X } from "lucide-react";
import type { AnimeFav } from "~/server/perfil/perfil.server";
import { MAX_FAVORITOS } from "~/lib/anime";

export type { AnimeFav };
const MAX = MAX_FAVORITOS;
type Sug = { id: number; titulo: string; capa: string | null; info: string };

export function TopAnimes({ lista, onChange }: { lista: AnimeFav[]; onChange: (l: AnimeFav[]) => void }) {
  const [q, setQ] = useState("");
  const [sug, setSug] = useState<Sug[]>([]);
  const [buscando, setBuscando] = useState(false);
  useEffect(() => {
    const termo = q.trim();
    if (termo.length < 2) {
      setSug([]);
      return;
    }
    setBuscando(true);
    const ctl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/sugestoes?q=${encodeURIComponent(termo)}`, { signal: ctl.signal })
        .then((r) => r.json() as Promise<{ animes?: Sug[] }>)
        .then((j) => setSug(j.animes ?? []))
        .catch(() => {})
        .finally(() => !ctl.signal.aborted && setBuscando(false));
    }, 300);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [q]);
  const mover = (i: number, d: -1 | 1) => {
    const n = [...lista];
    [n[i], n[i + d]] = [n[i + d], n[i]];
    onChange(n);
  };
  const botao = "grid size-9 place-items-center rounded-lg text-ink-soft hover:bg-sunken hover:text-ink disabled:opacity-30";
  const novos = sug.filter((s) => !lista.some((a) => a.id === s.id));
  return (
    <div className="space-y-4">
      {lista.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line p-4 text-center text-sm text-ink-soft">Você ainda não escolheu seus animes favoritos.</p>
      ) : (
        <ol className="space-y-2">
          {lista.map((a, i) => (
            <li key={a.id} className="flex items-center gap-3 rounded-xl border border-line p-2">
              <span className={`w-6 text-center font-display font-bold ${i < 5 ? "text-brand dark:text-glow" : "text-ink-soft"}`}>{i + 1}</span>
              {a.capa ? <img src={a.capa} alt="" className="aspect-[3/4] w-10 rounded-md object-cover" /> : <span aria-hidden className="aspect-[3/4] w-10 rounded-md bg-sunken" />}
              <span className="min-w-0 flex-1 truncate font-semibold">{a.titulo}</span>
              <button type="button" className={botao} disabled={i === 0} onClick={() => mover(i, -1)} aria-label={`Subir ${a.titulo}`}><ArrowUp className="size-4" aria-hidden /></button>
              <button type="button" className={botao} disabled={i === lista.length - 1} onClick={() => mover(i, 1)} aria-label={`Descer ${a.titulo}`}><ArrowDown className="size-4" aria-hidden /></button>
              <button type="button" className={botao} onClick={() => onChange(lista.filter((x) => x.id !== a.id))} aria-label={`Tirar ${a.titulo}`}><X className="size-4" aria-hidden /></button>
            </li>
          ))}
        </ol>
      )}
      {lista.length >= MAX ? (
        <p className="text-sm text-ink-soft">Limite de {MAX}. Tire um para adicionar outro.</p>
      ) : (
        <div>
          <label htmlFor="busca-anime" className="mb-1.5 block font-semibold">Adicionar anime</label>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-ink-soft" aria-hidden />
            <input id="busca-anime" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar pelo nome" autoComplete="off" className="w-full rounded-xl border border-line bg-surface py-2.5 pr-3.5 pl-10 text-[1rem] focus:ring-2 focus:ring-link/40 focus:outline-none" />
          </div>
          {q.trim().length >= 2 && (
            <ul className="mt-2 divide-y divide-line rounded-xl border border-line" aria-live="polite">
              {novos.map((s) => (
                <li key={s.id}>
                  <button type="button" onClick={() => { onChange([...lista, { id: s.id, titulo: s.titulo, capa: s.capa }]); setQ(""); }} className="flex min-h-14 w-full items-center gap-3 p-2 text-left hover:bg-sunken">
                    {s.capa ? <img src={s.capa} alt="" className="aspect-[3/4] w-9 rounded object-cover" /> : <span aria-hidden className="aspect-[3/4] w-9 rounded bg-sunken" />}
                    <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{s.titulo}</span>{s.info && <span className="text-xs text-ink-soft">{s.info}</span>}</span>
                    <Plus className="size-4 shrink-0 text-brand dark:text-glow" aria-label="Adicionar" />
                  </button>
                </li>
              ))}
              {novos.length === 0 && <li className="p-3 text-sm text-ink-soft">{buscando ? "Buscando…" : "Nenhum anime encontrado."}</li>}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
