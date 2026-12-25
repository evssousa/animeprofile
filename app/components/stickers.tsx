// Figurinhas: cartão de álbum, barra de raridades e cartão de figurinha (silhueta ou aberta, com ampliação).
import { useState } from "react";
import { Link } from "react-router";
import { Crown, Loader2, Pin, Sparkles, Star, X } from "lucide-react";
import { evoluirApi, fixarApi } from "~/lib/use-pacotes";
import { useColecao } from "~/lib/use-colecao";
import { useInclinar } from "~/lib/use-inclinar";
import { Carta3d, FoilLista, tem3d } from "./Carta3d";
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

export function RarityBar({ byRarity, total, claro = false }: { byRarity: Record<Rarity, number>; total: number; claro?: boolean }) {
  if (!total) return null;
  return (
    <span className={`flex h-1.5 w-full overflow-hidden rounded-full ${claro ? "bg-sunken" : "bg-white/10"}`} aria-hidden>
      {RARITIES.map((r) => (byRarity[r] ? <span key={r} className={RARITY_BAR[r]} style={{ width: `${(byRarity[r] / total) * 100}%` }} /> : null))}
    </span>
  );
}

/** Cartão de álbum no formato do antigo: capa quadrada, barra de progresso e "Faltam N". Visitante vê só o total. */
export function AlbumTile({ album, featured = false }: { album: AlbumCard; featured?: boolean }) {
  const col = useColecao();
  const owned = col.logado ? Math.min(col.albuns[album.id] ?? 0, album.total) : 0;
  const pct = album.total ? Math.round((owned / album.total) * 100) : 0;
  const missing = album.total - owned;
  const complete = col.logado && album.total > 0 && missing === 0;
  const almost = col.logado && !complete && missing > 0 && missing <= 3;
  return (
    <article className={`group relative flex flex-col overflow-hidden rounded-2xl border bg-surface transition hover:border-brand/40 hover:shadow-glow ${complete ? "border-coin/50" : almost ? "border-brand/40" : "border-line"}`}>
      <div className="relative aspect-square overflow-hidden bg-sunken">
        <Img src={album.coverUrl} name={album.name} className="absolute inset-0 size-full transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none" />
        {complete ? (
          <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded bg-coin px-1.5 py-0.5 text-[11px] font-bold tracking-wider text-white uppercase dark:text-black">
            <Crown className="size-2.5" aria-hidden /> 100%
          </span>
        ) : almost ? (
          <span className="absolute top-2 right-2 rounded bg-brand px-1.5 py-0.5 text-[11px] font-bold tracking-wider text-brand-ink uppercase">Quase lá!</span>
        ) : featured ? (
          <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded bg-gradient-brand px-1.5 py-0.5 text-[11px] font-bold tracking-wider uppercase">
            <Sparkles className="size-2.5" aria-hidden /> Destaque
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3">
        <h3 className="font-display text-sm leading-tight font-bold">
          <Link to={albumPath(album.slug)} className="line-clamp-1 after:absolute after:inset-0">
            {album.name}
          </Link>
        </h3>
        {col.logado ? (
          <>
            <div className="h-1 overflow-hidden rounded-full bg-sunken">
              <div className="h-full bg-gradient-brand" style={{ width: `${pct}%` }} />
            </div>
            <div className="flex items-center justify-between text-[11px] text-ink-soft">
              <span>{complete ? `${owned}/${album.total}` : `Faltam ${missing}`}</span>
              <span className="font-semibold">{pct}%</span>
            </div>
          </>
        ) : (
          <>
            <RarityBar byRarity={album.byRarity} total={album.total} claro />
            <p className="text-[11px] text-ink-soft">
              {album.total} {album.total === 1 ? "figurinha" : "figurinhas"}
            </p>
          </>
        )}
      </div>
    </article>
  );
}

export const moldura = (r: Rarity, oculta = false) => `sticker-frame sticker-frame--${r} ${oculta || r === "comum" ? "" : `sticker-foil--${r}`}`;

/** Frente da figurinha (selo da raridade, número, estrelas, arte e nome), a mesma no álbum e na vitrine do perfil. Vai dentro de um elemento com `moldura()`. */
export function FaceFigurinha({ raridade: r, numero, nome, thumb, estrelas = 0, fixada = false, oculta = false, repetidas = 0, fora = false, compacta = false, semArte = false }: {
  raridade: Rarity; numero: number; nome: string; thumb: string | null; estrelas?: number; fixada?: boolean; oculta?: boolean; repetidas?: number; fora?: boolean;
  /** Cartão estreito: as estrelas vão deitadas acima do nome, para não cobrir a arte. */
  compacta?: boolean;
  /** Só os selos e o nome: a arte vem da moldura 3D. */
  semArte?: boolean;
}) {
  const comEstrelas = !oculta && estrelas > 0;
  return (
    <>
      <span className={`absolute top-1.5 left-1.5 z-[3] inline-flex items-center gap-0.5 rounded border bg-paper/80 px-1.5 py-0.5 text-[11px] font-bold tracking-wider uppercase ${r === "lendario" ? "border-coin/60 text-coin" : r === "epico" ? "border-[#b197fc]/60 text-[#b197fc]" : r === "raro" ? "border-[#63e6be]/60 text-[#2fb68f] dark:text-[#63e6be]" : "border-line text-ink-soft"}`}>
        {r === "lendario" ? <Crown className="size-2.5" aria-hidden /> : r === "epico" ? <Sparkles className="size-2.5" aria-hidden /> : r === "raro" ? <Star className="size-2.5" aria-hidden /> : null}
        {RARITY_LABEL[r][0]}
      </span>
      {numero > 0 && <span className="absolute top-1.5 right-1.5 z-[3] rounded border border-line bg-paper/85 px-1.5 py-0.5 text-[11px] font-bold tracking-wider text-ink-soft">#{String(numero).padStart(2, "0")}</span>}
      {comEstrelas && !compacta && (
        <span className="absolute top-9 left-1.5 z-[4] inline-flex flex-col items-center gap-0.5 rounded border border-coin/40 bg-paper/80 px-1 py-1" aria-label={`${estrelas} de 5 estrelas`}>
          {Array.from({ length: 5 }, (_, i) => (
            <Star key={i} className={`size-3 ${i < estrelas ? "fill-coin text-coin" : "text-ink-soft/40"}`} aria-hidden />
          ))}
        </span>
      )}
      {fixada && !oculta && <span className={`absolute right-1.5 z-[5] grid size-5 place-items-center rounded-full bg-brand text-brand-ink shadow ${compacta ? "top-8" : "bottom-1.5"}`} aria-label="Fixada no perfil"><Pin className="size-3" aria-hidden /></span>}
      {!semArte && (
      <span className="relative block w-full flex-1 overflow-hidden">
        <Img src={thumb} name={nome} className={`absolute inset-0 size-full ${oculta ? "scale-110 blur-md brightness-[.35] grayscale" : ""}`} />
        {oculta && <span className="absolute inset-0 grid place-items-center text-2xl font-bold text-white/80 drop-shadow" aria-hidden>?</span>}
        {!oculta && <span className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-2/5 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />}
      </span>
      )}
      {fora && !oculta && <span className="absolute inset-x-1.5 bottom-9 z-[6] rounded bg-black/80 px-1 py-0.5 text-center text-[11px] leading-tight font-bold text-white uppercase">Não sai mais no sorteio</span>}
      <span className="rotulo-nome absolute inset-x-0 bottom-0 z-[4] p-2 text-left">
        {comEstrelas && compacta && (
          <span className="mb-0.5 flex gap-px" aria-label={`${estrelas} de 5 estrelas`}>
            {Array.from({ length: 5 }, (_, i) => (
              <Star key={i} className={`size-2.5 ${i < estrelas ? "fill-[#f2c14e] text-[#f2c14e]" : "text-white/35"}`} aria-hidden />
            ))}
          </span>
        )}
        <span className="line-clamp-2 block text-xs leading-tight font-semibold text-white drop-shadow-sm">{oculta ? "—" : nome}</span>
        {!oculta && <span className="block text-[11px] font-bold tracking-wider text-white/80 uppercase">{RARITY_LABEL[r]}{repetidas > 1 && <span className="ml-1.5 rounded bg-black/60 px-1 tracking-normal text-white normal-case" aria-label={`${repetidas} cópias`}>x{repetidas}</span>}</span>}
      </span>
    </>
  );
}

/** Figurinha no formato do antigo: moldura por raridade, brilho (foil) nas raras para cima, número e nome sobre a arte. */
export function StickerCard({ sticker, onOpen }: { sticker: StickerData; onOpen: (s: StickerData) => void }) {
  const col = useColecao();
  const tem = col.figurinhas[sticker.id] ?? 0;
  const hidden = !MOSTRAR_ABERTAS && tem === 0;
  const name = sticker.name ?? `Figurinha ${sticker.number}`;
  const r = sticker.rarity;
  const estrelas = col.detalhes[sticker.id]?.estrelas ?? 0;
  const fixada = col.favoritas.includes(sticker.id);
  const cls = `${moldura(r, hidden)} group relative flex aspect-[3/4] w-full flex-col text-left`;
  const em3d = !hidden && tem3d(r);
  const inner = (
    <FaceFigurinha raridade={r} numero={sticker.number} nome={name} thumb={sticker.thumbUrl} estrelas={estrelas} fixada={fixada} oculta={hidden} repetidas={tem} fora={!sticker.active} semArte={em3d} compacta={em3d} />
  );
  if (em3d)
    return (
      <button type="button" data-foil="" onClick={() => onOpen(sticker)} className="relative block aspect-[3/4] w-full text-left" aria-label={`Ampliar ${name}`} title={`${name} · ${RARITY_LABEL[r]}`}>
        <span className="inclina inclina--3d inclina--lista absolute inset-0 block">
          <Carta3d raridade={r} src={sticker.thumbUrl} leve>
            {inner}
          </Carta3d>
        </span>
      </button>
    );
  return hidden ? (
    <div className={`${cls} opacity-90`} title={col.logado ? "Você ainda não tem esta figurinha" : "Entre para colecionar"}>
      {inner}
    </div>
  ) : (
    <button type="button" data-foil={r === "comum" ? undefined : ""} onClick={() => onOpen(sticker)} className={`${r === "comum" ? cls : `${cls.replace(`sticker-foil--${r}`, "")} isolate`} transition hover:-translate-y-0.5 hover:shadow-glow motion-reduce:transition-none`} aria-label={`Ampliar ${name}`} title={`${name} · ${RARITY_LABEL[r]}`}>
      {inner}
      {r !== "comum" && <FoilLista raridade={r} />}
    </button>
  );
}

/** Figurinha ampliada: gira com o mouse ou o dedo e o foil acompanha. */
function FigurinhaNaMao({ sticker }: { sticker: StickerData }) {
  const ref = useInclinar<HTMLDivElement>();
  const r = sticker.rarity;
  if (tem3d(r))
    return (
      <div ref={ref} className="relative mx-auto aspect-[3/4] w-full max-w-[min(24rem,calc((100dvh-16rem)*0.75))] touch-none">
        <div className="inclina inclina--3d absolute inset-0">
          <Carta3d raridade={r} src={sticker.imageUrl ?? sticker.thumbUrl} />
        </div>
      </div>
    );
  return (
    <div ref={ref} className="relative mx-auto aspect-[3/4] w-full max-w-[min(24rem,calc((100dvh-16rem)*0.75))] touch-none">
      <div className={`inclina ${moldura(r)} foil-vivo h-full w-full`}>
        <Img src={sticker.imageUrl ?? sticker.thumbUrl} name={sticker.name ?? "?"} className="pointer-events-none absolute inset-0 size-full" />
        <span className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-2/5 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
        <span aria-hidden className="foil-reflexo" />
        <span className="absolute top-2 left-2 z-[4] rounded border border-white/30 bg-black/60 px-1.5 py-0.5 text-[11px] font-bold tracking-wider uppercase">{RARITY_LABEL[r][0]}</span>
        <span className="absolute top-2 right-2 z-[4] rounded border border-white/30 bg-black/60 px-1.5 py-0.5 text-[11px] font-bold tracking-wider">#{String(sticker.number).padStart(2, "0")}</span>
      </div>
    </div>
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
  const r = sticker.rarity;
  return (
    <div role="dialog" aria-modal="true" aria-label={sticker.name ?? "Figurinha"} className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/95 p-4 backdrop-blur-md" onClick={onClose}>
      <div className="my-auto w-full max-w-sm text-night-ink" onClick={(e) => e.stopPropagation()}>
        <button type="button" onClick={onClose} autoFocus aria-label="Fechar" className="fixed top-4 right-4 grid size-10 place-items-center rounded-full bg-white/10 hover:bg-white/20">
          <X className="size-5" aria-hidden />
        </button>
        <FigurinhaNaMao key={sticker.id} sticker={sticker} />
        <div className="mt-4 space-y-1 text-center">
          <p className="font-display text-xl font-bold">{sticker.name ?? `Figurinha ${sticker.number}`}</p>
          <p className={`text-xs font-bold tracking-widest uppercase ${RARITY_STYLE[r].text}`}>{RARITY_LABEL[r]}</p>
        </div>
        {tem > 0 && (
          <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-4 text-[0.9rem]">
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
