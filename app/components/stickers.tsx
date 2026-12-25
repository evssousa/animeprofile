// Figurinhas: cartão de álbum, barra de raridades e cartão de figurinha (silhueta ou aberta, com ampliação).
import { useState } from "react";
import { Link } from "react-router";
import { Crown, Sparkles } from "lucide-react";
import { useColecao } from "~/lib/use-colecao";
import { Carta } from "./Carta";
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

/** Figurinha na lista do álbum: a carta da série, com o foil que segue a rolagem. */
export function StickerCard({ sticker, anime, onOpen }: { sticker: StickerData; anime: string; onOpen: (s: StickerData) => void }) {
  const col = useColecao();
  const tem = col.figurinhas[sticker.id] ?? 0;
  const oculta = !MOSTRAR_ABERTAS && tem === 0;
  const name = sticker.name ?? `Figurinha ${sticker.number}`;
  const r = sticker.rarity;
  const comum = { raridade: r, nome: name, anime, numero: sticker.number, src: sticker.thumbUrl };
  if (oculta)
    return (
      <div title={col.logado ? "Você ainda não tem esta figurinha" : "Entre para colecionar"}>
        <Carta {...comum} oculta />
      </div>
    );
  return (
    <button type="button" data-foil={r === "comum" ? undefined : ""} onClick={() => onOpen(sticker)} className="block w-full text-left" aria-label={`Ampliar ${name}`} title={`${name} · ${anime} · ${RARITY_LABEL[r]}`}>
      <span className="inclina inclina--lista block">
        <Carta {...comum} foil="lista" estrelas={col.detalhes[sticker.id]?.estrelas ?? 0} repetidas={tem} fixada={col.favoritas.includes(sticker.id)} fora={!sticker.active} />
      </span>
    </button>
  );
}
