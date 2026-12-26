// Venda de figurinhas repetidas por AP Coins: o quadro de /figurinhas (o ciclo e quanto valem), a janela para escolher o que vender
// e o botão do resumo do pacote. Os preços vêm da configuração da economia; quem confere e paga é o servidor.
import { useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Check, Coins, Loader2, X } from "lucide-react";
import { Moeda } from "~/components/recompensas/Bau";
import { BOTAO_MARCA } from "~/components/base";
import { PACOTES } from "~/lib/economia/pacotes";
import type { PorRaridade } from "~/lib/economia/venda";
import { RARITIES, type Rarity } from "~/lib/stickers";
import { useColecao, type Venda } from "~/lib/use-colecao";
import { venderApi } from "~/lib/use-pacotes";
import type { Sorteada } from "~/server/stickers/pacotes.server";
import { MiniPacote } from "./PelePacote";

const nf = new Intl.NumberFormat("pt-BR");
const PLURAL: Record<Rarity, string> = { comum: "Comuns", raro: "Raras", epico: "Épicas", lendario: "Lendárias" };
const PONTO: Record<Rarity, string> = { comum: "bg-[#9aa7b4]", raro: "bg-[#1fb892]", epico: "bg-[#a565f0]", lendario: "bg-[#f0b429]" };
const repetidas = (n: number) => `${nf.format(n)} ${n === 1 ? "repetida" : "repetidas"}`;

const Raridade = ({ r }: { r: Rarity }) => (
  <span className="inline-flex items-center gap-2 font-semibold">
    <span className={`size-2.5 shrink-0 rounded-full ${PONTO[r]}`} aria-hidden /> {PLURAL[r]}
  </span>
);

/** No resumo do pacote: vende de uma vez as repetidas que acabaram de sair. */
export function VenderDoPacote({ repetidas: lista, venda, onVendeu }: { repetidas: Sorteada[]; venda: PorRaridade; onVendeu?: () => void }) {
  const [fase, setFase] = useState<"livre" | "ocupado" | "vendido">("livre");
  const [erro, setErro] = useState<string | null>(null);
  const total = lista.reduce((s, f) => s + venda[f.rarity], 0);
  if (!total) return null;
  async function vender() {
    const itens = new Map<string, number>();
    for (const f of lista) itens.set(f.id, (itens.get(f.id) ?? 0) + 1);
    setFase("ocupado");
    setErro(null);
    const r = await venderApi({ pedido: crypto.randomUUID(), apVisto: total, itens: [...itens].map(([id, qtd]) => ({ id, qtd })) });
    setFase(r.ok ? "vendido" : "livre");
    if (r.ok) onVendeu?.();
    else setErro(r.erro);
  }
  return (
    <div className="mt-3">
      {fase === "vendido" ? (
        <p role="status" className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-coin-soft px-3 font-bold text-coin">
          <Check className="size-5 shrink-0" aria-hidden /> +{nf.format(total)} AP Coins no seu saldo
        </p>
      ) : (
        <button type="button" onClick={vender} disabled={fase === "ocupado"} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-coin-soft px-3 text-sm font-bold text-coin transition hover:brightness-95 disabled:opacity-60">
          {fase === "ocupado" ? <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden /> : <Coins className="size-4 shrink-0" aria-hidden />}
          Vender {lista.length === 1 ? "a repetida" : `as ${lista.length} repetidas`} por {nf.format(total)} AP
        </button>
      )}
      <p className="mt-1.5 text-center text-xs text-ink-soft">{erro ?? (fase === "vendido" ? "As cópias que você já tinha continuam no álbum." : "Ou guarde: os fragmentos evoluem a figurinha.")}</p>
    </div>
  );
}

function JanelaVender({ venda, onFechar }: { venda: Venda; onFechar: () => void }) {
  // Lendárias começam desmarcadas: são as que mais fazem falta para evoluir.
  const [marcadas, setMarcadas] = useState<Rarity[]>(RARITIES.filter((r) => r !== "lendario" && venda.livres[r] > 0));
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [vendido, setVendido] = useState<{ qtd: number; ap: number; saldo: number } | null>(null);
  const qtd = marcadas.reduce((s, r) => s + venda.livres[r], 0);
  const ap = marcadas.reduce((s, r) => s + venda.livres[r] * venda.precos[r], 0);
  async function vender() {
    setOcupado(true);
    setErro(null);
    const r = await venderApi({ pedido: crypto.randomUUID(), apVisto: ap, raridades: marcadas });
    setOcupado(false);
    if (r.ok) setVendido(r);
    else setErro(r.erro);
  }
  return createPortal(
    <div role="dialog" aria-modal="true" aria-labelledby="vender-t" className="fixed inset-0 z-50 grid grid-cols-1 place-items-center bg-black/70 p-4" onClick={onFechar} onKeyDown={(e) => e.key === "Escape" && onFechar()}>
      <div className="max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-3xl bg-surface p-5 text-ink sm:p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <h2 id="vender-t" className="font-display text-2xl font-bold">{vendido ? "Vendido!" : "Vender repetidas"}</h2>
          <button type="button" onClick={onFechar} autoFocus aria-label="Fechar" className="-mt-1 -mr-1 grid size-10 shrink-0 place-items-center rounded-full hover:bg-sunken">
            <X className="size-5" aria-hidden />
          </button>
        </div>
        {vendido ? (
          <div role="status" className="mt-4 flex flex-col items-center gap-3 text-center">
            <Moeda className="size-16" />
            <p className="font-display text-3xl font-bold text-coin">+{nf.format(vendido.ap)} AP Coins</p>
            <p className="text-ink-soft">
              Você vendeu {repetidas(vendido.qtd)} e agora tem <b className="text-ink">{nf.format(vendido.saldo)} AP</b>.
            </p>
            <button type="button" onClick={onFechar} className={`${BOTAO_MARCA} mt-2 w-full`}>Voltar aos pacotes</button>
          </div>
        ) : (
          <>
            <p className="mt-1 text-sm text-ink-soft">Escolha as raridades. A última cópia de cada figurinha fica sempre com você.</p>
            <ul className="mt-4 flex flex-col gap-2">
              {RARITIES.map((r) => {
                const n = venda.livres[r];
                const on = marcadas.includes(r);
                return (
                  <li key={r}>
                    <label className={`flex min-h-16 items-center gap-3 rounded-2xl px-4 py-2.5 ${n ? "cursor-pointer" : "opacity-55"} ${on ? "bg-brand-soft" : "bg-sunken"}`}>
                      <input type="checkbox" checked={on} disabled={!n || ocupado} onChange={() => setMarcadas(on ? marcadas.filter((x) => x !== r) : [...marcadas, r])} className="size-5 shrink-0 accent-brand" />
                      <span className="min-w-0 flex-1">
                        <Raridade r={r} />
                        <span className="block text-[0.82rem] text-ink-soft">{n ? `${repetidas(n)}, ${nf.format(venda.precos[r])} AP cada` : "Nenhuma repetida livre"}</span>
                      </span>
                      {n > 0 && <span className="font-bold whitespace-nowrap text-coin tabular-nums">{nf.format(n * venda.precos[r])} AP</span>}
                    </label>
                  </li>
                );
              })}
            </ul>
            <p className="mt-3 text-[0.85rem] text-ink-soft">Cada venda gasta também 1 fragmento da figurinha. Se quiser evoluir uma delas, faça isso antes.</p>
            {erro && <p role="alert" className="mt-3 rounded-xl bg-brand-soft px-3 py-2 text-sm">{erro}</p>}
            <button type="button" onClick={vender} disabled={!ap || ocupado} className={`${BOTAO_MARCA} mt-4 w-full`}>
              {ocupado && <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden />}
              {ap ? `Vender ${nf.format(qtd)} por ${nf.format(ap)} AP` : "Escolha pelo menos uma raridade"}
            </button>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}

const Passo = ({ fig, titulo, children }: { fig: ReactNode; titulo: string; children: ReactNode }) => (
  <li className="flex items-center gap-4">
    <span className="grid w-14 shrink-0 place-items-center" aria-hidden>{fig}</span>
    <div className="min-w-0">
      <h3 className="font-sans font-bold">{titulo}</h3>
      <p className="text-sm text-ink-soft">{children}</p>
    </div>
  </li>
);

/** Quadro de /figurinhas: o ciclo em três passos e, para quem está logado, quanto as repetidas valem. `precos` vem da página (igual para todos). */
export function CicloFigurinhas({ precos, pacote }: { precos: PorRaridade; /** Preço do Comum+. */ pacote: number }) {
  const { logado, venda } = useColecao();
  const [aberta, setAberta] = useState(false);
  const livres = venda ? RARITIES.reduce((s, r) => s + venda.livres[r], 0) : 0;
  const valem = venda ? RARITIES.reduce((s, r) => s + venda.livres[r] * venda.precos[r], 0) : 0;
  return (
    <section aria-labelledby="ciclo-t" className="grid grid-cols-1 gap-6 rounded-3xl bg-surface p-5 shadow-card sm:p-7 lg:grid-cols-2 lg:gap-12">
      <div>
        <h2 id="ciclo-t" className="font-display text-2xl font-bold">Abra, venda e abra de novo</h2>
        <p className="mt-1 text-ink-soft">Dá para colecionar todos os dias sem parar.</p>
        <ol className="mt-5 flex flex-col gap-5">
          <Passo titulo={`${PACOTES.diario.quantas} figurinhas grátis por dia`} fig={<span className="-my-2 -rotate-6"><MiniPacote tipo="diario" largura={48} /></span>}>O pacote do dia volta ao meio-dia, junto com o check-in.</Passo>
          <Passo titulo="Saiu repetida? Venda" fig={<Moeda className="size-12" />}>Ela vira AP Coins na hora. Ou guarde para evoluir a sua.</Passo>
          <Passo titulo="Troque por mais pacotes" fig={<span className="-my-2 rotate-6"><MiniPacote tipo="geral5_comum" largura={48} /></span>}>O Comum+ traz {PACOTES.geral5_comum.quantas} figurinhas por {nf.format(pacote)} AP.</Passo>
        </ol>
      </div>
      <div className="flex flex-col rounded-2xl bg-sunken p-5">
        <p className="text-sm font-semibold text-ink-soft">{livres ? `Você tem ${repetidas(livres)}` : "Quanto vale cada repetida"}</p>
        {livres > 0 && <p className="font-display text-3xl font-bold">{livres === 1 ? "Vale" : "Valem"} <span className="text-coin">{nf.format(valem)} AP</span></p>}
        <ul className="mt-3 flex-1 divide-y divide-line">
          {RARITIES.map((r) => (
            <li key={r} className="flex items-center justify-between gap-3 py-2.5">
              <span className="min-w-0">
                <Raridade r={r} />
                {livres > 0 && <span className="ml-2 text-sm text-ink-soft tabular-nums">{nf.format(venda!.livres[r])}</span>}
              </span>
              <span className="text-sm whitespace-nowrap tabular-nums"><b>{nf.format((venda?.precos ?? precos)[r])} AP</b> cada</span>
            </li>
          ))}
        </ul>
        {livres > 0 ? (
          <button type="button" onClick={() => setAberta(true)} className={`${BOTAO_MARCA} mt-4 w-full`}>
            <Coins className="size-4" aria-hidden /> Escolher o que vender
          </button>
        ) : (
          <p className="mt-3 text-sm text-ink-soft">{logado ? "Você não tem repetidas livres agora. Quando sair uma, ela aparece aqui." : "A última cópia nunca é vendida: seu álbum fica inteiro."}</p>
        )}
      </div>
      {aberta && venda && <JanelaVender venda={venda} onFechar={() => setAberta(false)} />}
    </section>
  );
}
