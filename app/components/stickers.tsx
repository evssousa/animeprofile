// Figurinhas: cartão de álbum, barra de raridades e cartão de figurinha (silhueta ou aberta, com ampliação).
import { useState } from "react";
import { Link } from "react-router";
import { Loader2, Pin, Star } from "lucide-react";
import { evoluirApi, fixarApi } from "~/lib/use-pacotes";
import { useColecao } from "~/lib/use-colecao";
import { MOSTRAR_ABERTAS, RARITIES, RARITY_LABEL, RARITY_STYLE, albumPath, type AlbumCard, type Rarity, type StickerData } from "~/lib/stickers";

const RARITY_BAR: Record<Rarity, string> = { comum: "bg-white/40", raro: "bg-[#63e6be]", epico: "bg-[#b197fc]", lendario: "bg-[#f2c14e]" };

export function Img({ src, name, className }: { src: string | null; name: string; className: string }) {
  const [bad, setBad] = useState(false);
  if (!src || bad)
    return (
      <span className={`${className} grid place-items-center bg-[linear-gradient(135deg,#2b2b2b,#0d0d0d)] text-3xl font-extrabold text-white/60`} aria-hidden>
        {name.trim()[0]?.toUpperCase() ?? "?"}
      </span>
    );
  return <img src={src} alt="" loading="lazy" decoding="async" onError={() => setBad(true)} className={`${className} object-cover`} />;
}

export function RarityBar({ byRarity, total }: { byRarity: Record<Rarity, number>; total: number }) {
  if (!total) return null;
  return (
    <span className="flex h-1.5 w-full overflow-hidden rounded-full bg-white/10" aria-hidden>
      {RARITIES.map((r) => (byRarity[r] ? <span key={r} className={RARITY_BAR[r]} style={{ width: `${(byRarity[r] / total) * 100}%` }} /> : null))}
    </span>
  );
}

export function AlbumTile({ album }: { album: AlbumCard }) {
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-[18px] border border-line bg-night text-night-ink">
      <Img src={album.coverUrl} name={album.name} className="aspect-[3/4] w-full transition-transform duration-300 group-hover:scale-[1.03]" />
      <div className="flex flex-col gap-2 bg-[linear-gradient(0deg,#0d0d0d,rgba(13,13,13,.85))] p-4">
        <h3 className="text-[1rem] leading-snug font-bold">
          <Link to={albumPath(album.slug)} className="line-clamp-2 after:absolute after:inset-0 hover:underline">
            {album.name}
          </Link>
        </h3>
        <p className="text-[0.8rem] text-white/65">{album.total} {album.total === 1 ? "figurinha" : "figurinhas"}</p>
        <RarityBar byRarity={album.byRarity} total={album.total} />
      </div>
    </article>
  );
}

/** Figurinha: em silhueta (blur + brilho baixo) enquanto não há contas; ao clicar abre o original só se MOSTRAR_ABERTAS. */
export function StickerCard({ sticker, onOpen }: { sticker: StickerData; onOpen: (s: StickerData) => void }) {
  const style = RARITY_STYLE[sticker.rarity];
  const col = useColecao();
  const tem = col.figurinhas[sticker.id] ?? 0;
  const hidden = !MOSTRAR_ABERTAS && tem === 0;
  const name = sticker.name ?? `Figurinha ${sticker.number}`;
  const inner = (
    <>
      <span className="absolute top-2 left-2 z-10 rounded-full bg-black/60 px-2 py-0.5 text-[0.7rem] font-bold text-white">#{sticker.number}</span>
      {tem > 1 && <span className="absolute top-2 right-2 z-10 rounded-full bg-brand px-2 py-0.5 text-[0.7rem] font-bold text-brand-ink">×{tem}</span>}
      <Img src={sticker.thumbUrl} name={name} className={`aspect-[3/4] w-full ${hidden ? "scale-110 blur-[6px] brightness-[.15] grayscale" : ""}`} />
      {hidden && <span className="absolute inset-0 grid place-items-center text-4xl font-extrabold text-white/50" aria-hidden>?</span>}
      {!sticker.active && !hidden && <span className="absolute inset-x-0 bottom-[3.4rem] bg-black/70 py-1 text-center text-[0.7rem] font-bold text-white">Não sai mais no sorteio</span>}
      <span className="flex flex-col gap-0.5 bg-[#0d0d0d] p-2.5 text-left">
        <span className="line-clamp-1 text-[0.85rem] font-bold text-white">{hidden ? "Figurinha oculta" : name}</span>
        <span className={`text-[0.75rem] font-bold ${style.text}`}>{RARITY_LABEL[sticker.rarity]}</span>
      </span>
    </>
  );
  const cls = `relative flex flex-col overflow-hidden rounded-[14px] border-2 bg-[#0d0d0d] ${style.border} ${style.glow}`;
  return hidden ? (
    <div className={cls} title={col.logado ? "Você ainda não tem esta figurinha" : "Entre para colecionar"}>
      {inner}
    </div>
  ) : (
    <button type="button" onClick={() => onOpen(sticker)} className={`${cls} hover:brightness-110`} aria-label={`Ampliar ${name}`}>
      {inner}
    </button>
  );
}

export function StickerDialog({ sticker, onClose }: { sticker: StickerData | null; onClose: () => void }) {
  const col = useColecao();
  const [msg, setMsg] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  if (!sticker) return null;
  const tem = col.figurinhas[sticker.id] ?? 0;
  const det = col.detalhes[sticker.id] ?? { estrelas: 0, fragmentos: 0 };
  const custo = det.estrelas >= 5 ? null : col.evolucao[det.estrelas];
  async function evoluir() {
    if (!sticker || ocupado) return;
    setOcupado(true);
    setMsg(null);
    const r = await evoluirApi(sticker.id, crypto.randomUUID());
    setOcupado(false);
    setMsg(r.ok ? `Evoluiu para ${r.estrelas} ${r.estrelas === 1 ? "estrela" : "estrelas"}!` : r.erro);
  }
  const fixada = col.favoritas.includes(sticker.id);
  async function alternarFixa() {
    if (!sticker || ocupado) return;
    setOcupado(true);
    setMsg(null);
    const r = await fixarApi(sticker.id, !fixada);
    setOcupado(false);
    setMsg(r.ok ? (fixada ? "Tirada da vitrine." : "Fixada na vitrine do seu perfil!") : r.erro);
  }
  return (
    <div role="dialog" aria-modal="true" aria-label={sticker.name ?? "Figurinha"} className="fixed inset-0 z-50 grid place-items-center bg-black/80 p-4" onClick={onClose}>
      <div className="max-h-full max-w-md overflow-auto rounded-2xl bg-night p-3 text-night-ink" onClick={(e) => e.stopPropagation()}>
        {sticker.imageUrl && <img src={sticker.imageUrl} alt={sticker.name ?? ""} className="max-h-[65vh] w-full rounded-xl object-contain" />}
        <div className="flex items-center justify-between gap-3 p-3">
          <span>
            <span className="block font-bold">{sticker.name}</span>
            <span className={`text-[0.85rem] font-bold ${RARITY_STYLE[sticker.rarity].text}`}>{RARITY_LABEL[sticker.rarity]}</span>
          </span>
          <button type="button" onClick={onClose} className="rounded-[9px] bg-white/12 px-4 py-2 font-semibold hover:bg-white/20" autoFocus>
            Fechar
          </button>
        </div>
        {tem > 0 && (
          <div className="border-t border-white/10 p-3 text-[0.9rem]">
            <p className="flex items-center gap-2">
              <span className="font-bold">Você tem ×{tem}</span>
              <span className="flex" aria-label={`${det.estrelas} de 5 estrelas`}>
                {Array.from({ length: 5 }, (_, i) => (
                  <Star key={i} className={`size-4 ${i < det.estrelas ? "fill-[#f2c14e] text-[#f2c14e]" : "text-white/25"}`} aria-hidden />
                ))}
              </span>
            </p>
            {custo !== null ? (
              <>
                <p className="mt-2 text-white/70">
                  Fragmentos {det.fragmentos}/{custo}
                </p>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/15">
                  <div className="h-full rounded-full bg-[#f2c14e]" style={{ width: `${Math.min(100, (det.fragmentos / custo) * 100)}%` }} />
                </div>
                <button type="button" onClick={evoluir} disabled={det.fragmentos < custo || ocupado} className="mt-3 h-11 w-full rounded-full bg-brand font-bold text-brand-ink disabled:bg-white/12 disabled:text-white/50">
                  {det.fragmentos < custo ? `Faltam ${custo - det.fragmentos} fragmentos` : `Evoluir para ${det.estrelas + 1} ${det.estrelas + 1 === 1 ? "estrela" : "estrelas"}`}
                </button>
              </>
            ) : (
              <p className="mt-2 text-white/70">Esta figurinha já está no máximo.</p>
            )}
            <button type="button" onClick={alternarFixa} disabled={ocupado} aria-pressed={fixada} className={`mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border border-white/25 font-bold disabled:opacity-60 ${fixada ? "bg-white/10" : ""}`}>
              {ocupado ? <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden /> : <Pin className="size-4" aria-hidden />}
              {fixada ? "Fixada no perfil" : "Fixar no perfil"}
            </button>
            {msg && (
              <p role="status" className="mt-2 text-white/80">
                {msg}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
