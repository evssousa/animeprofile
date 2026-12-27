// Animes favoritos do perfil (até MAX_FAVORITOS; os 5 primeiros são o Top 5), em capas. Toque numa capa e depois no lugar dela para trocar a ordem.
import { useEffect, useRef, useState } from "react";
import { Plus, Search, X } from "lucide-react";
import type { AnimeFav } from "~/server/perfil/perfil.server";
import { MAX_FAVORITOS } from "~/lib/anime";

export type { AnimeFav };
type Sug = { id: number; titulo: string; capa: string | null; info: string };

/** Tira o anime de onde está e põe na posição `para` (os outros andam). */
export function levarPara<T>(lista: T[], de: number, para: number): T[] {
  const n = [...lista];
  const [x] = n.splice(de, 1);
  n.splice(para, 0, x);
  return n;
}

export function TopAnimes({ lista, onChange }: { lista: AnimeFav[]; onChange: (l: AnimeFav[]) => void }) {
  const [q, setQ] = useState("");
  const [sug, setSug] = useState<Sug[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [sel, setSel] = useState<number | null>(null);
  const campo = useRef<HTMLInputElement>(null);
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
  const de = lista.findIndex((a) => a.id === sel);
  const escolhido = de >= 0 ? lista[de] : null;
  const tocar = (i: number) => {
    if (!escolhido) return setSel(lista[i].id);
    if (i !== de) onChange(levarPara(lista, de, i));
    setSel(null);
  };
  const novos = sug.filter((s) => !lista.some((a) => a.id === s.id));
  const capa = (a: AnimeFav, i: number, forma: string) => {
    const on = a.id === sel;
    return (
      <li key={a.id} className={`relative ${forma}`}>
        <button type="button" onClick={() => tocar(i)} aria-pressed={on} aria-label={escolhido && !on ? `Levar ${escolhido.titulo} para o ${i + 1}º lugar` : `${i + 1}º: ${a.titulo}`} title={a.titulo} className={`relative block aspect-2/3 w-full overflow-hidden rounded-xl bg-sunken transition-opacity ${i < 5 ? "lg:rounded-2xl" : ""} ${on ? "ring-3 ring-link ring-offset-2 ring-offset-surface" : escolhido ? "opacity-60 hover:opacity-100" : "hover:opacity-90"}`}>
          {a.capa ? <img src={a.capa} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" /> : <span className="absolute inset-0 grid place-items-center p-1.5 text-center text-xs font-semibold">{a.titulo}</span>}
          {i < 5 && <span aria-hidden className="absolute inset-x-0 bottom-0 bg-linear-to-t from-[#0a0506]/85 to-transparent px-2 pt-6 pb-1.5 text-left font-display text-[1.6rem] leading-none font-extrabold text-white lg:text-[2.1rem]">{i + 1}</span>}
        </button>
        {on && (
          <button type="button" onClick={() => { onChange(lista.filter((x) => x.id !== a.id)); setSel(null); }} aria-label={`Tirar ${a.titulo}`} title="Tirar da lista" className="absolute -top-2 -right-2 z-10 grid size-9 place-items-center rounded-full bg-ink text-paper shadow-card">
            <X className="size-4" aria-hidden />
          </button>
        )}
      </li>
    );
  };
  return (
    <div className="space-y-5">
      {lista.length >= MAX_FAVORITOS ? (
        <p className="text-sm text-ink-soft">Você chegou ao limite de {MAX_FAVORITOS}. Tire um para adicionar outro.</p>
      ) : (
        <div>
          <label htmlFor="busca-anime" className="sr-only">Adicionar anime</label>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-ink-soft" aria-hidden />
            <input ref={campo} id="busca-anime" type="search" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && e.preventDefault()} placeholder="Adicionar um anime" autoComplete="off" className="h-12 w-full rounded-full bg-sunken pr-4 pl-11 text-[1rem] focus:ring-2 focus:ring-link/40 focus:outline-none" />
          </div>
          {q.trim().length >= 2 && (
            <ul className="mt-2 grid grid-cols-1 gap-1 sm:grid-cols-2" aria-live="polite">
              {novos.map((s) => (
                <li key={s.id}>
                  <button type="button" onClick={() => { onChange([...lista, { id: s.id, titulo: s.titulo, capa: s.capa }]); setQ(""); }} className="flex min-h-14 w-full items-center gap-3 rounded-2xl p-2 text-left hover:bg-sunken">
                    {s.capa ? <img src={s.capa} alt="" className="aspect-2/3 w-10 rounded-lg object-cover" /> : <span aria-hidden className="aspect-2/3 w-10 rounded-lg bg-sunken" />}
                    <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{s.titulo}</span>{s.info && <span className="block truncate text-sm text-ink-soft">{s.info}</span>}</span>
                    <Plus className="size-5 shrink-0 text-link" aria-label="Adicionar" />
                  </button>
                </li>
              ))}
              {novos.length === 0 && <li className="p-3 text-sm text-ink-soft">{buscando ? "Buscando…" : "Nenhum anime encontrado."}</li>}
            </ul>
          )}
        </div>
      )}
      <div>
        <h3 className="font-display text-lg font-bold">Top 5</h3>
        <p role="status" className="mt-0.5 mb-3 text-sm text-ink-soft">{escolhido ? `Agora toque no lugar onde ${escolhido.titulo} deve ficar.` : lista.length > 1 ? "Toque numa capa para mudar de lugar ou tirar." : "O primeiro aparece em grande no seu perfil."}</p>
        <ol className="grid grid-cols-4 gap-2.5 sm:grid-cols-5 lg:gap-3.5">
          {Array.from({ length: 5 }, (_, i) => {
            const forma = i === 0 ? "max-sm:col-span-2 max-sm:row-span-2" : "";
            return lista[i] ? capa(lista[i], i, forma) : (
              <li key={`v${i}`} className={forma}>
                <button type="button" onClick={() => campo.current?.focus()} aria-label={`Escolher o ${i + 1}º do Top 5`} className="grid aspect-2/3 w-full place-items-center rounded-xl bg-sunken text-ink-soft hover:text-link lg:rounded-2xl"><Plus className="size-5" aria-hidden /></button>
              </li>
            );
          })}
        </ol>
      </div>
      {lista.length > 5 && (
        <div>
          <h3 className="mb-3 font-display text-lg font-bold">Outros favoritos <span className="text-base font-semibold text-ink-soft tabular-nums">{lista.length - 5}</span></h3>
          <ol start={6} className="grid grid-cols-4 gap-2.5 sm:grid-cols-6 xl:grid-cols-8 lg:gap-3">{lista.slice(5).map((a, i) => capa(a, i + 5, ""))}</ol>
        </div>
      )}
    </div>
  );
}
