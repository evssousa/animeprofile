// Diálogo de compra (<dialog> nativo): preço, saldo depois, "Usar agora" e erros dentro da janela.
import { useEffect, useRef, useState } from "react";
import { BOTAO_SECUNDARIO, BotaoMarca, CARTAO } from "~/components/base";
import type { LinhaItem, Resposta } from "./tipos";
import { nf } from "./tipos";

export function ConfirmarCompra({ linha, saldo, desconto, enviando, resposta, aoConfirmar, aoFechar }: {
  linha: LinhaItem | null; saldo: number; desconto: number; enviando: boolean; resposta?: Resposta;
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
    <dialog ref={ref} onClose={aoFechar} onCancel={(e) => enviando && e.preventDefault()} onClick={(e) => e.target === ref.current && !enviando && aoFechar()} aria-labelledby="comprar-titulo" className={`${CARTAO} m-auto w-[calc(100%-2rem)] max-w-sm p-6 text-ink backdrop:bg-black/60`}>
      {item && (
        <>
          <h2 id="comprar-titulo" className="font-display text-xl font-bold">
            Comprar {item.nome}?
          </h2>
          <dl className="mt-4 space-y-1 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink-soft">Preço</dt>
              <dd className="font-bold text-coin tabular-nums">
                {desconto > 0 && <span className="mr-2 font-normal text-ink-soft line-through">{nf.format(item.preco)}</span>}
                {nf.format(preco)} AP Coins
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-soft">Seu saldo depois</dt>
              <dd className="tabular-nums">{nf.format(Math.max(0, saldo - preco))} AP Coins</dd>
            </div>
          </dl>
          <label className="mt-4 flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" checked={usar} onChange={(e) => setUsar(e.target.checked)} className="size-4 accent-[var(--brand)]" /> Usar agora
          </label>
          {resposta?.erro && (
            <p role="alert" className="mt-3 rounded-xl border border-brand/40 bg-brand/10 px-3 py-2 text-sm">
              {resposta.erro}
            </p>
          )}
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" onClick={aoFechar} disabled={enviando} className={BOTAO_SECUNDARIO}>
              Cancelar
            </button>
            {!some && (
              <BotaoMarca type="button" carregando={enviando} onClick={() => aoConfirmar(preco, usar)}>
                {enviando ? "Comprando…" : "Comprar"}
              </BotaoMarca>
            )}
          </div>
        </>
      )}
    </dialog>
  );
}
