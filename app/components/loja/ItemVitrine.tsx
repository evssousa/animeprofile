// Um item da vitrine da Loja: só a amostra, o nome e o preço (ou "Em uso" / "Seu"). Tocar prova; comprar fica no espelho e na bandeja.
import { Check } from "lucide-react";
import { SIMBOLO } from "~/components/Carta";
import { Moeda } from "~/components/recompensas/Bau";
import type { TipoLoja } from "~/lib/loja/regras";
import { Amostra, type Pessoa } from "./Amostra";
import { nf, type LinhaItem } from "./tipos";

/** Raridade: a luz atrás da moldura e o mesmo símbolo das figurinhas. */
const RARIDADE = {
  raro: { nome: "Rara", cor: "text-[#5b9bf5]", luz: "bg-[radial-gradient(circle,rgb(59_130_246/0.3),transparent_72%)]" },
  epico: { nome: "Épica", cor: "text-[#b57bf7]", luz: "bg-[radial-gradient(circle,rgb(168_85_247/0.36),transparent_72%)]" },
  lendario: { nome: "Lendária", cor: "text-[#f0a92b]", luz: "bg-[radial-gradient(circle,rgb(245_166_35/0.38),transparent_72%)]" },
} as const;
export const nomeRaridade = (r: keyof typeof RARIDADE) => RARIDADE[r].nome;

const GRADES: Partial<Record<TipoLoja, string>> = {
  moldura: "grid-cols-3 sm:grid-cols-5 lg:grid-cols-4 2xl:grid-cols-5",
  emblema: "grid-cols-3 min-[360px]:grid-cols-4 sm:grid-cols-6 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-8",
  comentario: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2",
  cartao: "grid-cols-3 sm:grid-cols-4",
};
/** Colunas da vitrine de cada tipo. */
export const gradeDe = (t: TipoLoja) => `grid gap-x-2.5 gap-y-4.5 lg:gap-x-3.5 lg:gap-y-6 ${GRADES[t] ?? "grid-cols-2 sm:grid-cols-4 lg:grid-cols-3 2xl:grid-cols-4"}`;

const CAIXA: Partial<Record<TipoLoja, string>> = {
  moldura: "aspect-square bg-sunken", emblema: "aspect-square bg-sunken", titulo: "h-[78px] bg-sunken", cor: "h-[84px] bg-sunken",
  comentario: "min-h-24 border border-line bg-surface px-7 py-4", visita: "h-[130px] bg-[linear-gradient(160deg,#3a2740,#17121f)]", cartao: "",
};

function Situacao({ linha }: { linha: LinhaItem }) {
  const { item, estado, preco } = linha;
  if (estado === "em_uso" || estado === "tem") {
    return (
      <span className="inline-flex items-center gap-1 text-[0.8rem] font-semibold text-ok">
        <Check className="size-3.5" strokeWidth={3} aria-hidden /> {estado === "em_uso" ? "Em uso" : "Seu"}
      </span>
    );
  }
  if (item.nivel != null) return <span className="text-[0.8rem] font-semibold text-ink-soft">Nível {item.nivel}</span>;
  if (estado === "fora") return <span className="text-[0.8rem] text-ink-soft">Fora da venda</span>;
  const cheio = item.promo && preco < item.preco;
  return (
    <span className={`inline-flex flex-wrap items-center justify-center gap-x-1.5 font-display text-[0.95rem] font-bold tabular-nums ${estado === "falta" ? "text-ink-soft" : "text-coin"}`}>
      {cheio && <s className="text-xs font-medium text-ink-soft">{nf.format(item.preco)}</s>}
      <span className="inline-flex items-center gap-1">
        <Moeda className={`size-3.5 ${estado === "falta" ? "opacity-60 grayscale" : ""}`} />
        {nf.format(preco)}<span className="sr-only"> AP{estado === "falta" ? ", não cabe no saldo" : ""}</span>
      </span>
    </span>
  );
}

export function ItemVitrine({ linha, pessoa, provando, aoProvar }: { linha: LinhaItem; pessoa: Pessoa; provando: boolean; aoProvar: () => void }) {
  const { item } = linha;
  const r = item.raridade ? RARIDADE[item.raridade] : null;
  const deitado = item.tipo === "comentario";
  return (
    <li>
      <button type="button" onClick={aoProvar} aria-pressed={provando} className="group block w-full rounded-[20px]">
        <span className={`relative grid place-items-center overflow-hidden rounded-[20px] ${CAIXA[item.tipo] ?? "h-24 bg-sunken"}`}>
          {r && <span aria-hidden className={`absolute inset-0 ${r.luz}`} />}
          <Amostra item={item} pessoa={pessoa} tocando={provando} />
          {r && (
            <svg viewBox="0 0 24 24" fillRule="evenodd" role="img" aria-label={r.nome} className={`absolute right-2 bottom-2 z-20 size-4 fill-current ${r.cor}`}>
              <path d={SIMBOLO[item.raridade!]} />
            </svg>
          )}
          <span aria-hidden className={`pointer-events-none absolute inset-0 z-20 rounded-[inherit] ${provando ? "border-[3px] border-brand" : "group-hover:border-2 group-hover:border-line"}`} />
        </span>
        <span className={`mt-2 flex gap-x-2 px-0.5 ${deitado ? "items-baseline justify-between text-left" : "flex-col items-center gap-y-0.5 text-center"}`}>
          <span className={`text-sm leading-tight font-semibold text-balance max-[359px]:text-[0.8rem] ${item.tipo === "titulo" ? "sr-only" : ""}`}>{item.nome}</span>
          <Situacao linha={linha} />
        </span>
      </button>
    </li>
  );
}
