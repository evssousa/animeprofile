// Biblioteca de mídias (diálogo nativo): grade com as imagens já usadas nas matérias do site, busca pelo título da matéria e
// "Carregar mais". Serve à capa e às imagens do texto no editor de Posts. Dados de <base>/midias (base-posts.ts).
import { useContext, useEffect, useRef, useState } from "react";
import { ImageOff, Loader2, Search, X } from "lucide-react";
import { BasePosts } from "./base-posts";

export type MidiaEscolhida = { url: string; legenda: string | null; materia: string };
type Item = MidiaEscolhida & { capa: boolean };

export function BibliotecaMidias({ aberto, titulo, onFechar, onEscolher }: { aberto: boolean; titulo: string; onFechar: () => void; onEscolher: (m: MidiaEscolhida) => void }) {
  const base = useContext(BasePosts);
  const ref = useRef<HTMLDialogElement>(null);
  const [q, setQ] = useState("");
  const [itens, setItens] = useState<Item[]>([]);
  const [pagina, setPagina] = useState(0);
  const [mais, setMais] = useState(false);
  const [estado, setEstado] = useState<"buscando" | "ok" | "erro">("buscando");

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (aberto && !d.open) d.showModal();
    if (!aberto && d.open) d.close();
    if (!aberto) {
      setQ("");
      setItens([]);
      setPagina(0);
    }
  }, [aberto]);

  // Busca nova (texto mudou) zera a lista; "Carregar mais" acrescenta.
  useEffect(() => {
    if (!aberto) return;
    setEstado("buscando");
    const ctl = new AbortController();
    const t = setTimeout(
      () => {
        fetch(`${base}/midias?q=${encodeURIComponent(q.trim())}&pagina=${pagina}`, { signal: ctl.signal, credentials: "same-origin" })
          .then((r) => (r.ok ? (r.json() as Promise<{ itens: Item[]; mais: boolean }>) : Promise.reject(new Error(String(r.status)))))
          .then((j) => {
            setItens((atual) => {
              const antes = pagina === 0 ? [] : atual;
              const ja = new Set(antes.map((x) => x.url));
              return [...antes, ...j.itens.filter((x) => !ja.has(x.url))];
            });
            setMais(j.mais);
            setEstado("ok");
          })
          .catch((e) => e?.name !== "AbortError" && setEstado("erro"));
      },
      pagina === 0 ? 300 : 0,
    );
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [q, pagina, aberto, base]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="titulo-biblioteca"
      onCancel={(e) => {
        e.preventDefault();
        onFechar();
      }}
      onClick={(e) => e.target === ref.current && onFechar()}
      className="m-auto w-[min(56rem,calc(100vw-2rem))] rounded-2xl border border-line bg-surface p-5 text-ink shadow-[0_20px_50px_-20px_rgba(0,0,0,.35)] backdrop:bg-black/60"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="titulo-biblioteca" className="text-[1.1rem] font-display font-bold">
            {titulo}
          </h2>
          <p className="mt-1 text-[0.82rem] text-ink-soft">Imagens já usadas nas notícias e artigos do site, das mais novas para as mais antigas.</p>
        </div>
        <button type="button" onClick={onFechar} aria-label="Fechar" className="grid size-9 shrink-0 place-items-center rounded-full text-ink-soft hover:bg-sunken">
          <X className="size-4" aria-hidden />
        </button>
      </div>
      <div className="relative mt-4">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
        <input
          autoFocus
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPagina(0);
          }}
          placeholder="Buscar pelo título da matéria (ex.: Frieren)"
          aria-label="Buscar imagens pelo título da matéria"
          maxLength={80}
          className="h-11 w-full rounded-[10px] border border-line bg-surface pr-9 pl-9 text-[0.9rem] focus:outline-none"
        />
        {estado === "buscando" && <Loader2 className="absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-ink-soft motion-reduce:animate-none" aria-hidden />}
      </div>
      <div className="mt-3 max-h-[60vh] overflow-y-auto overscroll-contain" aria-live="polite">
        {estado === "erro" && <p className="py-8 text-center text-[0.85rem] text-brand">Não deu para carregar as imagens agora. Tente de novo.</p>}
        {estado === "ok" && itens.length === 0 && (
          <p className="flex flex-col items-center gap-2 py-8 text-center text-[0.85rem] text-ink-soft">
            <ImageOff className="size-6" aria-hidden /> Nenhuma imagem {q.trim() ? `em matérias com “${q.trim()}” no título` : "ainda"}.
          </p>
        )}
        {itens.length > 0 && (
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
            {itens.map((m) => (
              <li key={m.url}>
                <button
                  type="button"
                  onClick={() => onEscolher(m)}
                  title={m.legenda ? `${m.legenda} · ${m.materia}` : m.materia}
                  className="group block w-full overflow-hidden rounded-xl border border-line text-left focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-info hover:border-brand"
                >
                  <img src={m.url} alt={m.legenda ?? ""} loading="lazy" className="aspect-video w-full bg-sunken object-cover" />
                  <span className="block truncate px-2 py-1.5 text-[0.72rem] text-ink-soft group-hover:text-ink">
                    {m.capa && <span className="font-bold text-brand dark:text-glow">Capa · </span>}
                    {m.materia}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {mais && estado !== "erro" && (
          <div className="mt-3 flex justify-center">
            <button type="button" disabled={estado === "buscando"} onClick={() => setPagina((p) => p + 1)} className="inline-flex h-10 items-center gap-2 rounded-full border border-line px-4 text-[0.85rem] font-semibold hover:bg-sunken disabled:opacity-50">
              {estado === "buscando" && <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />} Carregar mais
            </button>
          </div>
        )}
      </div>
    </dialog>
  );
}
