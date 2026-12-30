// Diálogo de compra (<dialog> nativo): o item, o preço, o saldo depois, "Usar agora" e os erros dentro da janela.
import { useEffect, useRef, useState } from "react";
import { BotaoMarca } from "~/components/base";
import { Cena } from "~/components/recompensas/Bau";
import { SO_POSSE } from "~/lib/loja/regras";
import { Amostra, type Pessoa } from "./Amostra";
import { ROTULO_TIPO, nf, type LinhaItem, type Resposta } from "./tipos";

export function ConfirmarCompra({ linha, pessoa, saldo, desconto, enviando, resposta, aoConfirmar, aoFechar }: {
  linha: LinhaItem | null; pessoa: Pessoa; saldo: number; desconto: number; enviando: boolean; resposta?: Resposta;
  aoConfirmar: (precoVisto: number, usar: boolean) => void; aoFechar: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [usar, setUsar] = useState(true);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (linha && !d.open) {
      setUsar(true);
      d.showModal();
    }
    if (!linha && d.open) d.close();
  }, [linha]);
  const preco = resposta?.codigo === "preco_mudou" && resposta.preco != null ? resposta.preco : (linha?.preco ?? 0);
  const some = resposta?.codigo === "nao_vende" || resposta?.codigo === "nao_existe";
  const item = linha?.item;
  return (
    <dialog ref={ref} onClose={aoFechar} onCancel={(e) => enviando && e.preventDefault()} onClick={(e) => e.target === ref.current && !enviando && aoFechar()} aria-labelledby="comprar-titulo" className="m-auto w-[calc(100%-1.5rem)] max-w-[400px] overflow-hidden rounded-[28px] bg-surface p-0 text-ink shadow-2xl backdrop:bg-black/65">
      {item && (
        <>
          <Cena className="relative grid h-44 place-items-center !rounded-none deitado:hidden">
            {item.tipo === "moldura" ? (
              <span className="scale-150"><Amostra item={item} pessoa={pessoa} /></span>
            ) : item.tipo === "visita" ? (
              <Amostra item={item} pessoa={pessoa} tocando />
            ) : item.tipo === "cartao" ? (
              <span className="w-28"><Amostra item={item} pessoa={pessoa} /></span>
            ) : (
              <span className={`grid place-items-center rounded-[20px] bg-surface px-7 py-4 text-ink ${item.tipo === "comentario" ? "w-[300px] max-w-[90%]" : "max-w-[85%] min-w-32"}`}><Amostra item={item} pessoa={pessoa} /></span>
            )}
          </Cena>
          <div className="p-5.5">
            <h2 id="comprar-titulo" className="font-display text-[1.4rem] leading-tight font-bold">
              Comprar {item.nome}?
            </h2>
            <p className="text-sm text-ink-soft">{ROTULO_TIPO[item.tipo]}</p>
            <dl className="mt-3 divide-y divide-line text-[0.95rem]">
              <div className="flex justify-between py-2.5">
                <dt className="text-ink-soft">Preço</dt>
                <dd className="font-bold text-coin tabular-nums">
                  {preco < item.preco && <s className="mr-2 font-normal text-ink-soft">{nf.format(item.preco)}</s>}
                  {nf.format(preco)} AP
                </dd>
              </div>
              {desconto > 0 && (
                <div className="flex justify-between py-2.5">
                  <dt className="text-ink-soft">Desconto do Premium</dt>
                  <dd className="tabular-nums">{desconto}%</dd>
                </div>
              )}
              <div className="flex justify-between py-2.5">
                <dt className="text-ink-soft">Seu saldo depois</dt>
                <dd className="font-semibold tabular-nums">{nf.format(Math.max(0, saldo - preco))} AP</dd>
              </div>
            </dl>
            {!SO_POSSE.includes(item.tipo) && (
              <label className="mt-1 flex min-h-11 items-center justify-between gap-2 text-sm font-semibold">
                Usar agora <input type="checkbox" checked={usar} onChange={(e) => setUsar(e.target.checked)} className="size-5 accent-[var(--brand)]" />
              </label>
            )}
            {resposta?.erro && (
              <p role="alert" className="mt-3 rounded-xl bg-brand/10 px-3 py-2 text-sm">
                {resposta.erro}
              </p>
            )}
            <div className="mt-3.5 flex gap-2.5">
              <button type="button" onClick={aoFechar} disabled={enviando} className="min-h-12 rounded-full bg-sunken px-5 text-sm font-semibold hover:text-link">
                Cancelar
              </button>
              {!some && (
                <BotaoMarca type="button" className="min-h-12 flex-1" carregando={enviando} onClick={() => aoConfirmar(preco, usar)}>
                  {enviando ? "Comprando…" : "Comprar"}
                </BotaoMarca>
              )}
            </div>
          </div>
        </>
      )}
    </dialog>
  );
}
