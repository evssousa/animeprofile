// Vitrine do perfil: até 6 figurinhas num painel escuro (as fixadas pelo dono primeiro). Cartões estáticos, sem coleção de quem olha.
import { Link } from "react-router";
import { ChevronRight, Heart, Pin, Star } from "lucide-react";
import { Img } from "~/components/stickers";
import { RARITY_LABEL, RARITY_STYLE, type Rarity } from "~/lib/stickers";
import type { PerfilPublico } from "~/server/perfil/perfil.server";

export function VitrineFigurinhas({ itens }: { itens: PerfilPublico["vitrine"] }) {
  if (itens.length === 0) return null;
  return (
    <section aria-labelledby="vitrine-titulo" className="rounded-[20px] bg-night p-4 text-night-ink sm:p-5">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-[0.72rem] font-bold tracking-[0.12em] text-glow uppercase">Vitrine</p>
          <h2 id="vitrine-titulo" className="text-[1.05rem] font-bold text-white">Figurinhas em destaque</h2>
        </div>
        <a href="#colecao" className="text-[0.85rem] font-semibold text-white/70 hover:text-white">Coleção completa</a>
      </div>
      <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-6">
        {itens.map((f) => {
          const r = (f.raridade in RARITY_STYLE ? f.raridade : "comum") as Rarity;
          const st = RARITY_STYLE[r];
          const cartao = (
            <>
              <span className="relative block">
                <Img src={f.thumb} name={f.nome} className="aspect-[3/4] w-full" />
                {f.estrelas > 0 && (
                  <span className="absolute top-1.5 left-1.5 inline-flex items-center gap-0.5 rounded-full bg-black/60 px-1.5 py-0.5 text-[0.7rem] font-bold text-white">
                    <Star className="size-[11px] fill-[#f2c14e] text-[#f2c14e]" aria-hidden /> {f.estrelas}
                  </span>
                )}
                {f.fixada && <Pin className="absolute top-1.5 right-1.5 size-3 text-white/80" aria-label="Fixada pelo dono" />}
              </span>
              <span className="block p-2">
                <span className="line-clamp-1 text-[0.78rem] font-bold text-white">{f.nome}</span>
                <span className={`text-[0.7rem] ${st.text}`}>{RARITY_LABEL[r]}</span>
              </span>
            </>
          );
          const classe = `block overflow-hidden rounded-[14px] border-2 bg-[#0d0d0d] hover:brightness-110 ${st.border} ${st.glow}`;
          return <li key={f.id}>{f.albumSlug ? <Link to={`/figurinhas/${f.albumSlug}`} className={classe}>{cartao}</Link> : <div className={classe}>{cartao}</div>}</li>;
        })}
      </ul>
    </section>
  );
}

const FUNDO_RARIDADE: Record<Rarity, string> = {
  comum: "from-white/5",
  raro: "from-[#63e6be]/15",
  epico: "from-[#b197fc]/20",
  lendario: "from-[#f2c14e]/20",
};

/** Figurinha favorita (a 1ª da vitrine: a fixada pelo dono, senão a mais rara), em destaque no topo da coluna do perfil, com a moldura e o brilho da raridade. */
export function FigurinhaFavorita({ f }: { f: PerfilPublico["vitrine"][number] | undefined }) {
  if (!f) return null;
  const r = (f.raridade in RARITY_STYLE ? f.raridade : "comum") as Rarity;
  const st = RARITY_STYLE[r];
  return (
    <section aria-labelledby="favorita-titulo" className={`relative overflow-hidden rounded-2xl border border-line bg-gradient-to-br ${FUNDO_RARIDADE[r]} via-night to-night p-5 text-night-ink shadow-card`}>
      <p className="flex items-center gap-1.5 text-[0.72rem] font-bold tracking-[0.12em] text-glow uppercase">
        <Heart className="size-3.5 fill-current" aria-hidden /> {f.fixada ? "Figurinha favorita" : "Em destaque"}
      </p>
      <div className="mt-4 flex items-center gap-5">
        <div className={`sticker-frame sticker-frame--${r} ${r === "comum" ? "" : `sticker-foil--${r}`} aspect-[3/4] w-[120px] shrink-0 sm:w-[136px]`}>
          <Img src={f.thumb} name={f.nome} className="absolute inset-0 size-full" />
        </div>
        <div className="min-w-0">
          <h2 id="favorita-titulo" className="line-clamp-2 font-display text-lg leading-tight font-bold text-white">{f.nome}</h2>
          <p className={`mt-1 text-[0.72rem] font-bold tracking-widest uppercase ${st.text}`}>{RARITY_LABEL[r]}</p>
          <span className="mt-2 flex" aria-label={`${f.estrelas} de 5 estrelas`}>
            {Array.from({ length: 5 }, (_, i) => (
              <Star key={i} className={`size-4 ${i < f.estrelas ? "fill-[#f2c14e] text-[#f2c14e]" : "text-white/25"}`} aria-hidden />
            ))}
          </span>
          {f.albumSlug && (
            <Link to={`/figurinhas/${f.albumSlug}`} className="mt-4 inline-flex min-h-9 items-center gap-1 text-[0.85rem] font-semibold text-white/75 hover:text-white">
              Ver álbum <ChevronRight className="size-4" aria-hidden />
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
