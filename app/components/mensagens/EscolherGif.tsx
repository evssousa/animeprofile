// A janela de GIFs das Mensagens. "Search KLIPY" no campo é exigência do Klipy.
import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { Janela } from "~/components/feed/CaixaPublicar";
import { enderecoGifs, lerGifs, type Gif } from "~/lib/gifs";

/** Um número sorteado neste aparelho, para o Klipy: nada da conta vai junto. */
function quemBusca() {
  try {
    const guardado = localStorage.getItem("gif_id");
    if (guardado) return guardado;
    const novo = crypto.randomUUID();
    localStorage.setItem("gif_id", novo);
    return novo;
  } catch {
    return "anonimo";
  }
}

export function EscolherGif({ chave, onEscolher, onFechar }: { chave: string; onEscolher: (g: Gif) => void; onFechar: () => void }) {
  const [q, setQ] = useState("");
  const [pagina, setPagina] = useState(1);
  const [itens, setItens] = useState<Gif[]>([]);
  const [temMais, setTemMais] = useState(false);
  const [situacao, setSituacao] = useState<"buscando" | "pronto" | "erro">("buscando");
  useEffect(() => {
    const ctl = new AbortController();
    setSituacao("buscando");
    const t = setTimeout(
      () => {
        fetch(enderecoGifs(chave, q, pagina, quemBusca()), { signal: ctl.signal, referrerPolicy: "origin" })
          .then((r) => r.json())
          .then((j) => {
            const lido = lerGifs(j);
            if (!lido) return setSituacao("erro");
            setItens((antes) => (pagina === 1 ? lido.itens : [...antes, ...lido.itens]));
            setTemMais(lido.temMais);
            setSituacao("pronto");
          })
          .catch(() => ctl.signal.aborted || setSituacao("erro"));
      },
      q ? 400 : 0,
    );
    return () => (clearTimeout(t), ctl.abort());
  }, [chave, q, pagina]);

  return (
    <Janela titulo="Mandar um GIF" onFechar={onFechar}>
      <label className="relative mt-3 block">
        <span className="sr-only">Procurar GIF</span>
        <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
        <input value={q} onChange={(e) => (setQ(e.target.value), setPagina(1))} maxLength={60} placeholder="Search KLIPY" className="h-12 w-full rounded-full border border-line bg-paper pr-4 pl-11 text-base focus:border-ink-soft focus:outline-none" />
      </label>
      <div className="mt-3 min-h-60 overflow-y-auto">
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {itens.map((g) => (
            <li key={g.id}>
              <button type="button" onClick={() => onEscolher(g)} aria-label={`Mandar o GIF: ${g.titulo}`} className="block w-full overflow-hidden rounded-xl bg-sunken">
                <img src={g.previa} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
        <p role="status" className="py-3 text-center text-sm text-ink-soft">
          {situacao === "buscando" ? "Procurando…" : situacao === "erro" ? "Não deu para buscar GIFs agora. Tente de novo em instantes." : itens.length ? "" : "Nada encontrado. Tente outra palavra."}
        </p>
        {temMais && situacao === "pronto" && (
          <div className="flex justify-center pb-2">
            <button type="button" onClick={() => setPagina((p) => p + 1)} className="min-h-11 rounded-full bg-sunken px-5 text-sm font-semibold hover:text-link">Ver mais</button>
          </div>
        )}
      </div>
      <p className="pt-2 text-center text-xs text-ink-soft">Powered by KLIPY</p>
    </Janela>
  );
}
