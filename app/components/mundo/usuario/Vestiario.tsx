// O que vestir no boneco (aba Avatar, usuário): rosto, cabelo, chapéus e óculos, roupa, pés e extras. Rosto e cores do corpo são
// sempre grátis; as opções do rosto aparecem desenhadas, do jeito que ficam no boneco.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Backpack, Ban, Crown, Footprints, Scissors, Shirt, Smile, X, type LucideIcon } from "lucide-react";
import type { Roupa, RoupaDaLoja } from "~/components/mundo/Provador";
import { Moeda } from "~/components/recompensas/Bau";
import { MECHAS, ROTULO_MECHAS } from "~/lib/mundo/cabelo";
import { BOCAS, CORES_OLHOS, MARCAS, MAX_MARCAS, OLHOS, ROTULO_BOCA, ROTULO_MARCA, ROTULO_OLHOS, ROTULO_SOBRANCELHA, SOBRANCELHAS, type Look, type Peca } from "~/lib/mundo/avatar";
import { PALETA_CABELO, PALETA_PELE, PELES_FANTASIA, rotuloSlot, type Slot } from "~/lib/mundo/categorias";
import { desenharRosto, N } from "~/lib/mundo/rosto-pixels";
import { Categoria, GRADE, Miniatura, Preco, seloDaVenda, Trilho } from "./pecas";
import { Bolinha, Bolinhas, CorLivre, SeletorCores, Titulo } from "./SeletorCores";

type Parte = "rosto" | "cabelo" | "cabeca" | "roupa" | "pes" | "extras";
const PARTES: { id: Parte; nome: string; icone: LucideIcon; slots: Slot[] }[] = [
  { id: "cabelo", nome: "Cabelo", icone: Scissors, slots: ["cabelo"] },
  { id: "rosto", nome: "Rosto", icone: Smile, slots: [] },
  { id: "roupa", nome: "Roupa", icone: Shirt, slots: ["cima", "baixo", "inteiro"] },
  { id: "pes", nome: "Pés", icone: Footprints, slots: ["calcado"] },
  { id: "cabeca", nome: "Cabeça", icone: Crown, slots: ["cabeca", "rosto"] },
  { id: "extras", nome: "Extras", icone: Backpack, slots: ["pescoco", "costas", "mao"] },
];
const NOME_SLOT: Partial<Record<Slot, string>> = { cima: "Parte de cima", baixo: "Parte de baixo", inteiro: "Roupa inteira", cabeca: "Chapéus e enfeites", rosto: "Óculos e máscaras", mao: "Na mão", costas: "Nas costas" };
const nomeSlot = (s: Slot) => NOME_SLOT[s] ?? rotuloSlot(s);

/** O rosto em pixels sobre a pele: a prévia de cada opção. */
function MiniRosto({ base }: { base: Look["base"] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const x = ref.current?.getContext("2d");
    if (x) desenharRosto(x, base);
  }, [base]);
  return <canvas ref={ref} width={N} height={N} aria-hidden className="size-full [image-rendering:pixelated]" style={{ background: base.pele }} />;
}

function Opcoes<T extends string>({ titulo, lista, rotulos, atual, base, campo, onEscolher }: { titulo: string; lista: readonly T[]; rotulos: Record<T, string>; atual: T; base: Look["base"]; campo: keyof Look["base"]; onEscolher: (v: T) => void }) {
  return (
    <div>
      <Titulo>{titulo}</Titulo>
      <ul className="grid grid-cols-5 gap-2">
        {lista.map((o) => (
          <li key={o}>
            <button type="button" title={rotulos[o]} aria-label={`${titulo}: ${rotulos[o]}`} aria-pressed={atual === o} onClick={() => onEscolher(o)} className={`block aspect-square w-full overflow-hidden rounded-2xl ${atual === o ? "outline-3 outline-offset-2 outline-brand" : ""}`}>
              <MiniRosto base={{ ...base, [campo]: o }} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Cores({ titulo, paleta, valor, onMudar }: { titulo: string; paleta: readonly string[]; valor: string; onMudar: (c: string) => void }) {
  return (
    <div>
      <Titulo>{titulo}</Titulo>
      <Bolinhas>
        {paleta.map((c) => <Bolinha key={c} cor={c} ativa={valor === c} rotulo={`${titulo}: ${c}`} onClick={() => onMudar(c)} />)}
        <CorLivre valor={valor} rotulo={`${titulo}: outra cor`} onChange={onMudar} />
      </Bolinhas>
    </div>
  );
}

/** Interruptor de uma linha (mostra ou esconde o que vem embaixo). */
function Liga({ id, titulo, ligado, onMudar }: { id: string; titulo: string; ligado: boolean; onMudar: () => void }) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-3">
      <h3 id={id} className="text-[0.95rem] font-semibold">{titulo}</h3>
      <button type="button" role="switch" aria-checked={ligado} aria-labelledby={id} onClick={onMudar} className={`relative h-7 w-[46px] shrink-0 rounded-full transition-colors ${ligado ? "bg-[#1f9d57]" : "bg-sunken"}`}>
        <span className={`absolute top-1 left-1 size-5 rounded-full transition-transform ${ligado ? "translate-x-[18px] bg-white" : "bg-ink-soft"}`} />
      </button>
    </div>
  );
}

/** Marcas do rosto: até 3 juntas; tocar de novo tira. */
function Marcas({ base, onMudar }: { base: Look["base"]; onMudar: (m: Look["base"]["marcas"]) => void }) {
  const tem = base.marcas ?? [];
  return (
    <div>
      <Titulo>Marcas, até {MAX_MARCAS}</Titulo>
      <ul className="grid grid-cols-5 gap-2">
        {MARCAS.map((m) => {
          const ativa = tem.includes(m);
          const cheio = !ativa && tem.length >= MAX_MARCAS;
          return (
            <li key={m}>
              <button type="button" title={ROTULO_MARCA[m]} aria-label={`Marca: ${ROTULO_MARCA[m]}`} aria-pressed={ativa} disabled={cheio} onClick={() => { const n = ativa ? tem.filter((x) => x !== m) : [...tem, m]; onMudar(n.length ? n : undefined); }} className={`block aspect-square w-full overflow-hidden rounded-2xl disabled:opacity-40 ${ativa ? "outline-3 outline-offset-2 outline-brand" : ""}`}>
                <MiniRosto base={{ ...base, marcas: [m] }} />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Cor do cabelo e a segunda cor (pontas, mechas, franja...), em qualquer corte. */
function CorDoCabelo({ look, onLook }: { look: Look; onLook: (l: Look) => void }) {
  const b = look.base;
  const muda = (p: Partial<Look["base"]>) => onLook({ ...look, base: { ...b, ...p } });
  return (
    <>
      <Cores titulo="Cor" paleta={PALETA_CABELO} valor={b.corCabelo} onMudar={(c) => muda({ corCabelo: c })} />
      <div className="min-w-0">
        <Titulo>Segunda cor</Titulo>
        <Trilho rotulo="Segunda cor do cabelo">
          <Categoria ativa={!b.mechas} onClick={() => muda({ mechas: undefined, corCabelo2: undefined })}>Sem</Categoria>
          {MECHAS.map((m) => <Categoria key={m} ativa={b.mechas === m} onClick={() => muda({ mechas: m, corCabelo2: b.corCabelo2 ?? (b.corCabelo === "#f4a6c1" ? "#4fb3e8" : "#f4a6c1") })}>{ROTULO_MECHAS[m]}</Categoria>)}
        </Trilho>
      </div>
      {b.mechas && <Cores titulo="Cor da segunda parte" paleta={PALETA_CABELO} valor={b.corCabelo2 ?? b.corCabelo} onMudar={(c) => muda({ corCabelo2: c })} />}
    </>
  );
}

function Rosto({ look, onLook }: { look: Look; onLook: (l: Look) => void }) {
  const b = look.base;
  const muda = (p: Partial<Look["base"]>) => onLook({ ...look, base: { ...b, ...p } });
  return (
    <div className="flex flex-col gap-5">
      <Cores titulo="Pele" paleta={PALETA_PELE} valor={b.pele} onMudar={(c) => muda({ pele: c })} />
      <div>
        <Titulo>Pele de fantasia</Titulo>
        <Bolinhas>{PELES_FANTASIA.map((c) => <Bolinha key={c} cor={c} ativa={b.pele === c} rotulo={`Pele de fantasia: ${c}`} onClick={() => muda({ pele: c })} />)}</Bolinhas>
      </div>
      <Opcoes titulo="Olhos" lista={OLHOS} rotulos={ROTULO_OLHOS} atual={b.olhos} base={b} campo="olhos" onEscolher={(olhos) => muda({ olhos })} />
      <Cores titulo="Cor dos olhos" paleta={CORES_OLHOS} valor={b.corOlhos} onMudar={(c) => muda({ corOlhos: c })} />
      <Liga id="r-olho2" titulo="Um olho de cada cor" ligado={Boolean(b.corOlhos2)} onMudar={() => muda({ corOlhos2: b.corOlhos2 ? undefined : b.corOlhos === "#ffb020" ? "#4fb3e8" : "#ffb020" })} />
      {b.corOlhos2 && <Cores titulo="Cor do outro olho" paleta={CORES_OLHOS} valor={b.corOlhos2} onMudar={(c) => muda({ corOlhos2: c })} />}
      <Opcoes titulo="Sobrancelhas" lista={SOBRANCELHAS} rotulos={ROTULO_SOBRANCELHA} atual={b.sobrancelha} base={b} campo="sobrancelha" onEscolher={(sobrancelha) => muda({ sobrancelha })} />
      <Opcoes titulo="Boca" lista={BOCAS} rotulos={ROTULO_BOCA} atual={b.boca} base={b} campo="boca" onEscolher={(boca) => muda({ boca })} />
      <Liga id="r-bochecha" titulo="Bochechas rosadas" ligado={b.bochecha} onMudar={() => muda({ bochecha: !b.bochecha })} />
      <Marcas base={b} onMudar={(marcas) => muda({ marcas })} />
    </div>
  );
}

export function Vestiario({ look, roupas, loja = [], saldo, provando = [], onLook, onVestir, topo }: { look: Look; roupas: Roupa[]; /** À venda: dá para provar no boneco antes de comprar. */ loja?: RoupaDaLoja[]; saldo?: number; provando?: RoupaDaLoja[]; onLook: (l: Look) => void; onVestir: (slot: Slot, p: Peca | null) => void; topo?: ReactNode }) {
  const [parte, setParte] = useState<Parte>("cabelo");
  const [slotDe, setSlotDe] = useState<Partial<Record<Parte, Slot>>>({});
  const { slots } = PARTES.find((p) => p.id === parte)!;
  const slot = slotDe[parte] ?? slots.find((s) => look.slots[s]) ?? slots[0];
  const lista = slot ? roupas.filter((r) => r.slot === slot) : [];
  const aVenda = slot ? loja.filter((r) => r.slot === slot) : [];
  const vestida = slot ? look.slots[slot] : undefined;
  const item = vestida ? [...roupas, ...loja].find((r) => r.id === vestida.item) : undefined;
  return (
    <section aria-label="Vestir o boneco" className="min-w-0">
      <div role="tablist" aria-label="Partes" className="grid grid-cols-6 gap-1">
        {PARTES.map(({ id, nome, icone: Icone }) => (
          <button key={id} type="button" role="tab" aria-selected={parte === id} onClick={() => setParte(id)} className={`grid justify-items-center gap-1.5 text-[0.8rem] font-semibold max-[359px]:text-[0.7rem] ${parte === id ? "text-ink" : "text-ink-soft hover:text-ink"}`}>
            <span className={`grid size-12 place-items-center rounded-[17px] max-[359px]:size-11 ${parte === id ? "bg-gradient-brand" : "bg-sunken"}`}><Icone className="size-5" aria-hidden /></span>
            {nome}
          </button>
        ))}
      </div>
      <div className="mt-5 flex flex-col gap-5">
        {topo}
        {provando.length > 0 && (
          <div>
            <Titulo>Provando</Titulo>
            <ul className="flex flex-col gap-2">
              {provando.map((r) => (
                <li key={r.id} className="flex items-center gap-3">
                  <span className="palco-creme grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl">{r.thumbUrl && <img src={r.thumbUrl} alt="" className="size-full object-contain p-1" />}</span>
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">{r.name}</span>
                  <Preco valor={r.preco} />
                  <button type="button" aria-label={`Tirar ${r.name}`} onClick={() => onVestir(r.slot as Slot, null)} className="grid size-9 shrink-0 place-items-center rounded-full bg-sunken hover:text-link"><X className="size-4" aria-hidden /></button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {parte === "rosto" || !slot ? (
          <Rosto look={look} onLook={onLook} />
        ) : (
          <>
            {parte === "cabelo" && <CorDoCabelo look={look} onLook={onLook} />}
            {slots.length > 1 && (
              <Trilho rotulo="Tipo">
                {slots.map((s) => <Categoria key={s} ativa={slot === s} onClick={() => setSlotDe({ ...slotDe, [parte]: s })}>{nomeSlot(s)}</Categoria>)}
              </Trilho>
            )}
            {vestida && item && (parte !== "cabelo" || item.freeColors) && <SeletorCores key={item.id} modelo={item.model} variante={vestida.variante} cores={vestida.cores} livre={item.freeColors} onChange={(variante, cores) => onVestir(slot, { item: item.id, variante, ...(cores ? { cores } : {}) })} />}
            <ul className={GRADE}>
              <li className="min-w-0">
                <button type="button" aria-pressed={!vestida} onClick={() => onVestir(slot, null)} className="block w-full text-center">
                  <span className={`grid aspect-square place-items-center rounded-[17px] bg-sunken ${!vestida ? "outline-3 outline-brand" : ""}`}><Ban className="size-6 text-ink-soft" aria-hidden /></span>
                  <span className="mt-1.5 block text-xs text-ink-soft">{slot === "cabelo" ? "Simples" : "Nada"}</span>
                </button>
              </li>
              {lista.map((r) => <Miniatura key={r.id} url={r.thumbUrl} nome={r.name} ativo={vestida?.item === r.id} onClick={() => onVestir(slot, { item: r.id, variante: 0 })}>{r.name}</Miniatura>)}
            </ul>
            {aVenda.length > 0 && (
              <div>
                <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3">
                  <h3 className="text-[0.95rem] font-semibold">Na loja</h3>
                  {saldo !== undefined && <p className="flex items-center gap-1.5 text-sm text-ink-soft">Você tem <b className="inline-flex items-center gap-1 text-ink tabular-nums"><Moeda className="size-4" />{saldo} AP</b></p>}
                </div>
                <ul className={GRADE}>
                  {aVenda.map((r) => <Miniatura key={r.id} url={r.thumbUrl} nome={`${r.name}, ${r.preco} AP Coins`} ativo={vestida?.item === r.id} selo={seloDaVenda(r)} onClick={() => onVestir(slot, vestida?.item === r.id ? null : { item: r.id, variante: 0 })}><Preco valor={r.preco} /></Miniatura>)}
                </ul>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
