// A janela de encaixe da foto e da capa: arrastar move, dois dedos, a roda do mouse ou a barra dão zoom, e as setas também movem.
// Aqui só se escolhe o pedaço; quem recorta é o servidor, a partir da imagem original.
import { useEffect, useRef, useState, type PointerEvent as Ponteiro } from "react";
import { ZoomIn, ZoomOut } from "lucide-react";
import { BOTAO_MARCA } from "~/components/base";
import { Janela } from "~/components/feed/CaixaPublicar";
import { corteDe, MEIO, MEIO_DA_CAPA, prender, PROPORCAO, ZOOM_MAX, type Corte, type Encaixe } from "~/lib/encaixe";

type Props = { arquivo: File; tipo: "avatar" | "capa"; onFechar: () => void; onUsar: (c: Corte) => void };

export function EncaixarImagem({ arquivo, tipo, onFechar, onUsar }: Props) {
  const [src, setSrc] = useState<string | null>(null);
  const [forma, setForma] = useState<number | null>(null);
  const [falhou, setFalhou] = useState(false);
  const [e, setE] = useState<Encaixe>(MEIO);
  const palco = useRef<HTMLDivElement>(null);
  const dedos = useRef(new Map<number, { x: number; y: number }>());
  const proporcao = PROPORCAO[tipo];

  useEffect(() => {
    const u = URL.createObjectURL(arquivo);
    setSrc(u);
    return () => URL.revokeObjectURL(u);
  }, [arquivo]);

  const mudar = (f: (a: Encaixe) => Encaixe) => forma && setE((a) => prender(f(a), forma, proporcao));
  /** Anda `dx`, `dy` pontos da tela (a imagem acompanha o dedo). */
  const andar = (dx: number, dy: number) => {
    const r = palco.current?.getBoundingClientRect();
    if (!r || !forma) return;
    mudar((a) => {
      const c = corteDe(a, forma, proporcao);
      return { ...a, cx: a.cx - (dx / r.width) * c.w, cy: a.cy - (dy / r.height) * c.h };
    });
  };
  const ampliar = (vezes: number) => mudar((a) => ({ ...a, zoom: a.zoom * vezes }));

  // A roda do mouse precisa de um ouvinte não passivo, senão a página rola junto.
  const roda = useRef(ampliar);
  roda.current = ampliar;
  useEffect(() => {
    const el = palco.current;
    if (!el) return;
    const girar = (ev: WheelEvent) => {
      ev.preventDefault();
      roda.current(Math.exp(-ev.deltaY * (ev.deltaMode ? 0.05 : 0.0015)));
    };
    el.addEventListener("wheel", girar, { passive: false });
    return () => el.removeEventListener("wheel", girar);
  }, []);

  const distancia = () => {
    const [a, b] = [...dedos.current.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };
  const desceu = (ev: Ponteiro<HTMLDivElement>) => {
    ev.currentTarget.setPointerCapture(ev.pointerId);
    dedos.current.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
  };
  const moveu = (ev: Ponteiro<HTMLDivElement>) => {
    const antes = dedos.current.get(ev.pointerId);
    if (!antes) return;
    const abertura = distancia();
    dedos.current.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    const quantos = dedos.current.size;
    if (quantos === 2 && abertura > 0) ampliar(distancia() / abertura);
    // Com dois dedos, cada um conta metade do caminho.
    if (quantos <= 2) andar((ev.clientX - antes.x) / quantos, (ev.clientY - antes.y) / quantos);
  };
  const subiu = (ev: Ponteiro<HTMLDivElement>) => void dedos.current.delete(ev.pointerId);

  const c = forma ? corteDe(e, forma, proporcao) : null;
  const lado = `${((1 - MEIO_DA_CAPA) / 2) * 100}%`;
  return (
    <Janela fixa titulo={tipo === "avatar" ? "Encaixe a sua foto" : "Encaixe a sua capa"} onFechar={onFechar}>
      <div className="min-h-0 overflow-y-auto">
        <p className="mt-1 text-sm text-ink-soft text-pretty">Arraste a imagem e use o zoom até ficar do seu jeito.</p>
        <div
          ref={palco}
          role="group"
          tabIndex={0}
          aria-label="Imagem: arraste ou use as setas para mover"
          onPointerDown={desceu}
          onPointerMove={moveu}
          onPointerUp={subiu}
          onPointerCancel={subiu}
          onKeyDown={(ev) => {
            const passo = { ArrowLeft: [12, 0], ArrowRight: [-12, 0], ArrowUp: [0, 12], ArrowDown: [0, -12] }[ev.key];
            if (!passo) return;
            ev.preventDefault();
            andar(passo[0]!, passo[1]!);
          }}
          className={`relative mx-auto mt-3 cursor-grab touch-none overflow-hidden rounded-2xl bg-sunken select-none active:cursor-grabbing ${tipo === "avatar" ? "aspect-square w-full max-w-[min(20rem,45dvh)]" : "aspect-[16/5] w-full"}`}
        >
          {src && (
            <img
              src={src}
              alt=""
              draggable={false}
              onLoad={(ev) => setForma(ev.currentTarget.naturalWidth / ev.currentTarget.naturalHeight)}
              onError={() => setFalhou(true)}
              className={`pointer-events-none absolute max-w-none ${c ? "" : "opacity-0"}`}
              style={c ? { width: `${100 / c.w}%`, height: `${100 / c.h}%`, left: `${(-c.x / c.w) * 100}%`, top: `${(-c.y / c.h) * 100}%` } : undefined}
            />
          )}
          {tipo === "avatar" ? (
            <span aria-hidden className="pointer-events-none absolute inset-0 rounded-full border-2 border-white/80 shadow-[0_0_0_999px_rgb(0_0_0/.55)]" />
          ) : (
            <>
              <span aria-hidden style={{ width: lado }} className="pointer-events-none absolute inset-y-0 left-0 border-r-2 border-dashed border-white/70 bg-black/35" />
              <span aria-hidden style={{ width: lado }} className="pointer-events-none absolute inset-y-0 right-0 border-l-2 border-dashed border-white/70 bg-black/35" />
            </>
          )}
        </div>
        {tipo === "capa" && <p className="mt-2 text-center text-sm text-ink-soft text-pretty">No computador aparece tudo. No celular, só o meio, entre as linhas.</p>}
        {falhou ? (
          <p role="alert" className="mt-3 text-center font-medium text-link">Não consegui abrir essa imagem. Use JPG, PNG ou WebP.</p>
        ) : (
          <div className="mx-auto mt-4 flex max-w-sm items-center gap-2">
            <button type="button" onClick={() => ampliar(1 / 1.2)} disabled={!c || e.zoom <= 1} aria-label="Diminuir" className="grid size-11 shrink-0 place-items-center rounded-full bg-sunken hover:text-link disabled:opacity-40"><ZoomOut className="size-5" aria-hidden /></button>
            <input type="range" min={1} max={ZOOM_MAX} step={0.01} value={e.zoom} disabled={!c} aria-label="Zoom" aria-valuetext={`${Math.round(e.zoom * 100)}%`} onChange={(ev) => { const zoom = Number(ev.target.value); mudar((a) => ({ ...a, zoom })); }} className="h-11 min-w-0 flex-1 accent-brand" />
            <button type="button" onClick={() => ampliar(1.2)} disabled={!c || e.zoom >= ZOOM_MAX} aria-label="Aumentar" className="grid size-11 shrink-0 place-items-center rounded-full bg-sunken hover:text-link disabled:opacity-40"><ZoomIn className="size-5" aria-hidden /></button>
          </div>
        )}
        <div className="mt-4 flex flex-wrap justify-end gap-2 pb-1">
          <button type="button" onClick={onFechar} className="min-h-11 rounded-full px-5 font-semibold hover:bg-sunken">Cancelar</button>
          <button type="button" disabled={!c || falhou} onClick={() => c && onUsar(c)} className={`${BOTAO_MARCA} !shadow-none`}>{tipo === "avatar" ? "Usar esta foto" : "Usar esta capa"}</button>
        </div>
      </div>
    </Janela>
  );
}
