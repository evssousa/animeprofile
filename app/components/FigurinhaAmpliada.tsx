// Figurinha ampliada, em tela cheia: gira com o mouse ou o dedo, e dali dá para evoluir, vender uma repetida, fixar no perfil e passar para a anterior ou a próxima.
// No celular tudo cabe sem rolar (barra, carta, painel); no computador e no celular deitado, a carta fica de um lado e as informações do outro.
// Estilo: app.css (.ampliada).
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { ChevronLeft, ChevronRight, Coins, Loader2, Pin, Star, X } from "lucide-react";
import { RARITY_LABEL, type Rarity, type StickerData } from "~/lib/stickers";
import { useColecao } from "~/lib/use-colecao";
import { menosMovimento, useInclinar } from "~/lib/use-inclinar";
import { livresParaVenda } from "~/lib/economia/venda";
import { evoluirApi, fixarApi, venderApi } from "~/lib/use-pacotes";
import { Carta } from "./Carta";

const COR: Record<Rarity, string> = { comum: "#dfe4ea", raro: "#7df0cf", epico: "#cfa6ff", lendario: "#ffd45e" };
const nomeDe = (s: StickerData) => s.name ?? `Figurinha ${s.number}`;
const estrelas = (n: number) => `${n} ${n === 1 ? "estrela" : "estrelas"}`;

/** `salto` muda quando a figurinha evolui: ela salta para a frente. */
function NaMao({ sticker, anime, salto }: { sticker: StickerData; anime: string; salto: number }) {
  const ref = useInclinar<HTMLDivElement>();
  useEffect(() => {
    if (salto && !menosMovimento()) ref.current?.animate([{ scale: 1 }, { scale: 1.09, offset: 0.4 }, { scale: 1 }], { duration: 600, easing: "ease-out" });
  }, [salto, ref]);
  return (
    <div ref={ref} className="ampliada-carta">
      <div className="inclina">
        <Carta raridade={sticker.rarity} nome={nomeDe(sticker)} anime={anime} numero={sticker.number} src={sticker.imageUrl ?? sticker.thumbUrl} foil="vivo" />
      </div>
    </div>
  );
}

/** `lista`: as figurinhas que a pessoa tem, na ordem da tela, para passar de uma a outra. */
export function FigurinhaAmpliada({ sticker, lista, anime, onTrocar, onClose }: { sticker: StickerData; lista: StickerData[]; anime: string; onTrocar: (s: StickerData) => void; onClose: () => void }) {
  const col = useColecao();
  const janela = useRef<HTMLDialogElement>(null);
  const [msg, setMsg] = useState<{ id: string; texto: string } | null>(null);
  const [ocupado, setOcupado] = useState<"evoluir" | "fixar" | "vender" | null>(null);
  const [confirma, setConfirma] = useState<string | null>(null); // id da figurinha em que o "Vender" já foi tocado uma vez
  const [salto, setSalto] = useState(0);
  const tem = col.figurinhas[sticker.id] ?? 0;
  const det = col.detalhes[sticker.id] ?? { estrelas: 0, fragmentos: 0 };
  const custo = det.estrelas >= 5 ? null : col.evolucao[det.estrelas];
  const fixada = col.favoritas.includes(sticker.id);
  const i = lista.findIndex((s) => s.id === sticker.id);
  const passar = (d: 1 | -1) => {
    if (lista.length < 2 || i < 0) return;
    setSalto(0);
    onTrocar(lista[(i + d + lista.length) % lista.length]);
  };

  // Janela nativa: prende o foco, fecha com Esc e devolve o foco à figurinha da lista.
  useLayoutEffect(() => {
    const el = janela.current;
    const origem = document.activeElement as HTMLElement | null;
    el?.showModal();
    el?.querySelector<HTMLElement>("[data-fechar]")?.focus(); // autoFocus do React agiria antes da linha de cima e perderia a origem
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = antes;
      el?.close();
      // Depois que o React tira a janela da página; antes disso o foco se perde.
      requestAnimationFrame(() => origem?.focus({ preventScroll: true }));
    };
  }, []);

  async function evoluir() {
    if (ocupado) return;
    setOcupado("evoluir");
    setMsg(null);
    const r = await evoluirApi(sticker.id, crypto.randomUUID());
    setOcupado(null);
    if (r.ok) setSalto((n) => n + 1);
    setMsg({ id: sticker.id, texto: r.ok ? `Evoluiu para ${estrelas(r.estrelas)}!` : r.erro });
  }
  async function alternarFixa() {
    if (ocupado) return;
    setOcupado("fixar");
    setMsg(null);
    const r = await fixarApi(sticker.id, !fixada);
    setOcupado(null);
    setMsg({ id: sticker.id, texto: r.ok ? (fixada ? "Saiu do seu perfil." : "Fixada no seu perfil!") : r.erro });
  }

  const livres = livresParaVenda(tem, det.fragmentos);
  const preco = col.venda?.precos[sticker.rarity] ?? 0;
  const confirmando = confirma === sticker.id;
  async function vender() {
    if (ocupado) return;
    if (!confirmando) return setConfirma(sticker.id);
    setConfirma(null);
    setOcupado("vender");
    setMsg(null);
    const r = await venderApi({ pedido: crypto.randomUUID(), apVisto: preco, itens: [{ id: sticker.id, qtd: 1 }] });
    setOcupado(null);
    setMsg({ id: sticker.id, texto: r.ok ? `Vendida: +${r.ap} AP Coins.` : r.erro });
  }

  const falta = custo === null ? 0 : Math.max(0, custo - det.fragmentos);
  return (
    <dialog
      ref={janela}
      role="dialog"
      aria-label={nomeDe(sticker)}
      className="ampliada"
      style={{ "--cor": COR[sticker.rarity] } as CSSProperties}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") passar(1);
        else if (e.key === "ArrowLeft") passar(-1);
      }}
    >
      <div className="ampliada-barra">
        {lista.length > 1 && i >= 0 && (
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => passar(-1)} aria-label="Figurinha anterior" className="ampliada-botao">
              <ChevronLeft className="size-5" aria-hidden />
            </button>
            <span className="min-w-14 text-center text-[0.8rem] font-semibold text-white/80 tabular-nums">
              {i + 1} de {lista.length}
            </span>
            <button type="button" onClick={() => passar(1)} aria-label="Próxima figurinha" className="ampliada-botao">
              <ChevronRight className="size-5" aria-hidden />
            </button>
          </div>
        )}
        <button type="button" onClick={onClose} data-fechar aria-label="Fechar" className="ampliada-botao ml-auto">
          <X className="size-5" aria-hidden />
        </button>
      </div>

      <div className="ampliada-palco" onClick={(e) => e.target === e.currentTarget && onClose()}>
        <NaMao key={sticker.id} sticker={sticker} anime={anime} salto={salto} />
      </div>

      <div className="ampliada-painel">
        <div className="ampliada-titulo">
          <h2 className="font-display text-3xl leading-tight font-bold">{nomeDe(sticker)}</h2>
          <p className="mt-1 text-white/70">
            {anime} · nº {sticker.number}
          </p>
        </div>
        <p className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <span className="text-xs font-extrabold tracking-widest text-(--cor) uppercase">{RARITY_LABEL[sticker.rarity]}</span>
          {tem > 0 && <span className="text-[0.85rem] text-white/75">{tem === 1 ? "Você tem 1" : `Você tem ${tem} cópias`}</span>}
        </p>
        {tem > 0 && (
          <>
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="flex gap-0.5" role="img" aria-label={`${det.estrelas} de 5 estrelas`}>
                  {Array.from({ length: 5 }, (_, k) => (
                    <Star key={k} className={`size-5 ${k < det.estrelas ? "fill-[#f2c14e] text-[#f2c14e]" : "text-white/30"}`} aria-hidden />
                  ))}
                </span>
                <span className="text-[0.85rem] text-white/75 tabular-nums">{custo === null ? "Nível máximo" : `${det.fragmentos} de ${custo} fragmentos`}</span>
              </div>
              {custo !== null && (
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/15">
                  <div className="h-full rounded-full bg-[#f2c14e] transition-[width] duration-500" style={{ width: `${Math.min(100, (det.fragmentos / custo) * 100)}%` }} />
                </div>
              )}
            </div>
            <div className="ampliada-acoes">
              {custo !== null && (
                <button type="button" onClick={evoluir} disabled={falta > 0 || !!ocupado} className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-brand px-3 text-[0.95rem] leading-tight font-bold text-brand-ink disabled:bg-white/12 disabled:text-white/65">
                  {ocupado === "evoluir" ? <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden /> : <Star className="size-4 shrink-0 fill-current" aria-hidden />}
                  {falta > 0 ? `${falta === 1 ? "Falta" : "Faltam"} ${falta}` : "Evoluir"}
                </button>
              )}
              {livres > 0 && preco > 0 && (
                <button type="button" onClick={vender} disabled={!!ocupado} className={`inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full px-3 text-[0.95rem] leading-tight font-bold whitespace-nowrap ${confirmando ? "bg-[#f2c14e] text-[#2b1c00]" : "border border-[#f2c14e]/60 text-[#ffd97a] hover:bg-white/10"}`}>
                  {ocupado === "vender" ? <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden /> : <Coins className="size-4 shrink-0" aria-hidden />}
                  {confirmando ? "Confirmar" : `Vender ${preco} AP`}
                </button>
              )}
              <button type="button" onClick={alternarFixa} disabled={!!ocupado} aria-pressed={fixada} className={`inline-flex min-h-12 flex-auto items-center justify-center gap-2 rounded-full border border-white/25 px-3 whitespace-nowrap text-[0.95rem] leading-tight font-bold hover:bg-white/10 ${fixada ? "bg-white/15" : ""}`}>
                {ocupado === "fixar" ? <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden /> : <Pin className={`size-4 shrink-0 ${fixada ? "fill-current" : ""}`} aria-hidden />}
                {fixada ? "Fixada" : livres > 0 && preco > 0 ? "Fixar" : "Fixar no perfil"}
              </button>
            </div>
            <p role="status" className="min-h-5 text-center text-[0.85rem] text-white/75">
              {msg?.id === sticker.id ? msg.texto : confirmando ? `Vende 1 cópia e gasta 1 fragmento. ${livres === 1 ? "Só esta está livre" : `Você tem ${livres} livres`}.` : falta > 0 ? "Repetidas viram fragmentos: use para evoluir ou venda." : ""}
            </p>
          </>
        )}
      </div>
    </dialog>
  );
}
