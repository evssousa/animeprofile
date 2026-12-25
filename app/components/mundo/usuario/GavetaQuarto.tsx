// A gaveta do Decorar (usuário): Meus móveis, Loja e Quarto (cores e tamanho). Com um móvel sendo pintado, vira o seletor de cores dele.
import { useMemo, useState } from "react";
import { ChevronLeft, Palette, Search, ShoppingBag, Sofa } from "lucide-react";
import type { Movel, MovelDaLoja } from "~/components/mundo/EditorLugar";
import { Moeda } from "~/components/recompensas/Bau";
import { CATEGORIAS_MOVEL, PALETA_CHAO, PALETA_PAREDE } from "~/lib/mundo/categorias";
import { TAMANHOS_QUARTO, type Estilo, type PecaLugar } from "~/lib/mundo/lugar";
import { Categoria, epocasDe, GRADE, Miniatura, Preco, seloDaVenda, Trilho } from "./pecas";
import { Bolinha, Bolinhas, CorLivre, SeletorCores, Titulo } from "./SeletorCores";

export type AbaGaveta = "meus" | "loja" | "quarto";
const ABAS = [{ id: "meus", nome: "Meus móveis", icone: Sofa }, { id: "loja", nome: "Loja", icone: ShoppingBag }, { id: "quarto", nome: "Quarto", icone: Palette }] as const;
const NOME_TAMANHO: Record<number, string> = { 8: "Pequeno", 10: "Médio", 12: "Grande" };
const semAcento = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

type Props = {
  aba: AbaGaveta;
  onAba: (a: AbaGaveta) => void;
  meus: Movel[];
  loja: MovelDaLoja[];
  saldo: number;
  /** Cópias que ainda estão fora do quarto (Infinity = kit grátis). */
  livres: (id: number) => number;
  /** O item na mão ou sendo visto na loja. */
  ativo: number | null;
  onPegar: (id: number) => void;
  onVer: (id: number) => void;
  estilo: Estilo;
  tamanho: number;
  onEstilo: (e: Partial<Estilo>) => void;
  onTamanho: (t: number) => void;
  /** Peça do quarto com as cores abertas. */
  pintando: { peca: PecaLugar; item: Movel; onChange: (variante: number, cores?: string[]) => void; onPronto: () => void } | null;
};

export function GavetaQuarto(p: Props) {
  const [cat, setCat] = useState("");
  const [busca, setBusca] = useState<string | null>(null);
  const naLoja = p.aba === "loja";
  const fonte: (Movel | MovelDaLoja)[] = naLoja ? p.loja : p.meus;
  const usadas = useMemo(() => new Set(fonte.map((m) => m.category)), [fonte]);
  const epocas = useMemo(() => (naLoja ? epocasDe(p.loja) : []), [naLoja, p.loja]);
  const catAtual = epocas.some((e) => `epoca:${e.id}` === cat) ? cat : cat === "pequenos" ? (fonte.some((m) => m.small) ? cat : "") : usadas.has(cat) ? cat : "";
  const termo = semAcento((busca ?? "").trim());
  const lista = fonte.filter((m) => (!catAtual || (catAtual.startsWith("epoca:") ? (m as MovelDaLoja).epoca?.id === catAtual.slice(6) : catAtual === "pequenos" ? m.small : m.category === catAtual)) && (!termo || semAcento(m.name).includes(termo)));

  if (p.pintando) {
    const { peca, item, onChange, onPronto } = p.pintando;
    return (
      <section aria-label={`Cores de ${item.name}`} className="min-w-0">
        <button type="button" onClick={onPronto} className="-ml-1 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-ink-soft hover:text-ink"><ChevronLeft className="size-4" aria-hidden />Voltar aos móveis</button>
        <h2 className="mt-1 mb-4 font-display text-xl font-bold">Cores: {item.name}</h2>
        <SeletorCores modelo={item.model} variante={peca.variant} cores={peca.colors} livre={item.freeColors} onChange={onChange} />
      </section>
    );
  }
  return (
    <section aria-label="Gaveta" className="min-w-0">
      <div role="tablist" aria-label="Gaveta" className="flex gap-1 rounded-full bg-sunken p-1">
        {ABAS.map(({ id, nome, icone: Icone }) => (
          <button key={id} type="button" role="tab" aria-selected={p.aba === id} onClick={() => p.onAba(id)} className={`inline-flex h-10 flex-auto items-center justify-center gap-1.5 rounded-full px-2 text-sm font-semibold whitespace-nowrap ${p.aba === id ? "bg-ink text-paper" : "hover:text-link"}`}>
            <Icone className="size-4 max-[359px]:hidden" aria-hidden />{nome}
          </button>
        ))}
      </div>
      {p.aba === "quarto" ? (
        <div className="mt-5 flex flex-col gap-5">
          {([["chao", "Chão", PALETA_CHAO], ["parede", "Paredes", PALETA_PAREDE]] as const).map(([campo, nome, paleta]) => (
            <div key={campo}>
              <Titulo>{nome}</Titulo>
              <Bolinhas>
                {paleta.map((c) => <Bolinha key={c} cor={c} ativa={p.estilo[campo] === c} rotulo={`${nome}: ${c}`} onClick={() => p.onEstilo({ [campo]: c })} />)}
                <CorLivre valor={p.estilo[campo]} rotulo={`Outra cor: ${nome.toLowerCase()}`} onChange={(c) => p.onEstilo({ [campo]: c })} />
              </Bolinhas>
            </div>
          ))}
          <div>
            <Titulo>Tamanho</Titulo>
            <div className="flex flex-wrap gap-2">
              {TAMANHOS_QUARTO.map((t) => (
                <button key={t} type="button" aria-pressed={p.tamanho === t} onClick={() => p.tamanho !== t && p.onTamanho(t)} className={`h-11 rounded-full px-4 text-sm font-semibold ${p.tamanho === t ? "bg-ink text-paper" : "bg-sunken hover:text-link"}`}>{NOME_TAMANHO[t] ?? `${t} × ${t}`}</button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-3 flex items-center gap-1">
            <Trilho rotulo="Categorias" className="min-w-0 flex-1 !mr-0">
              <Categoria ativa={!catAtual} onClick={() => setCat("")}>Tudo</Categoria>
              {epocas.map((e) => <Categoria key={e.id} destaque ativa={catAtual === `epoca:${e.id}`} onClick={() => setCat(`epoca:${e.id}`)}>{e.nome}</Categoria>)}
              {fonte.some((m) => m.small) && <Categoria ativa={catAtual === "pequenos"} onClick={() => setCat("pequenos")}>Pequenos</Categoria>}
              {CATEGORIAS_MOVEL.filter((c) => usadas.has(c.id)).map((c) => <Categoria key={c.id} ativa={catAtual === c.id} onClick={() => setCat(c.id)}>{c.rotulo}</Categoria>)}
            </Trilho>
            <button type="button" aria-label="Buscar móvel" aria-expanded={busca !== null} onClick={() => setBusca(busca === null ? "" : null)} className={`grid size-10 shrink-0 place-items-center rounded-full ${busca !== null ? "bg-ink text-paper" : "bg-sunken"}`}><Search className="size-4" aria-hidden /></button>
          </div>
          {busca !== null && <input autoFocus type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar móvel" aria-label="Buscar móvel" className="mt-2.5 h-11 w-full rounded-full bg-sunken px-4.5 text-[0.95rem] outline-none focus:ring-2 focus:ring-brand/50" />}
          {naLoja && <p className="mt-3 flex items-center gap-1.5 text-sm text-ink-soft">Você tem <b className="inline-flex items-center gap-1 text-ink tabular-nums"><Moeda className="size-4" />{p.saldo} AP</b></p>}
          <ul className={`${GRADE} mt-3`}>
            {lista.map((m) => {
              if (naLoja) {
                const l = m as MovelDaLoja;
                return <Miniatura key={m.id} url={m.thumbUrl} nome={`${m.name}, ${l.preco} AP Coins`} ativo={p.ativo === m.id} selo={seloDaVenda(l)} onClick={() => p.onVer(m.id)}><Preco valor={l.preco} /></Miniatura>;
              }
              const n = p.livres(m.id);
              const fora = n <= 0 && p.ativo !== m.id;
              return <Miniatura key={m.id} url={m.thumbUrl} nome={m.name} ativo={p.ativo === m.id} apagado={fora} onClick={() => !fora && p.onPegar(m.id)}>{Number.isFinite(n) ? (n > 0 ? `${n} ${n === 1 ? "livre" : "livres"}` : "No quarto") : m.name}</Miniatura>;
            })}
          </ul>
          {!lista.length && <p className="mt-2 text-sm text-ink-soft">{fonte.length ? "Nada com esse nome." : naLoja ? "Nenhum móvel à venda agora." : "Seus móveis aparecem aqui."}</p>}
        </>
      )}
    </section>
  );
}
