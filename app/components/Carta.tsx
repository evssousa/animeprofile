// A figurinha em estilo photocard, a mesma no site inteiro (álbum, ampliada, pacote, perfil e home): arte na carta toda, sem moldura (decisão do
// dono, 2026-12-25), foil pela raridade e as informações pequenas sobre a arte. Tudo sai dos dados, então figurinha nova já aparece pronta.
// Estilo: app.css (.carta).
import type { ReactNode } from "react";
import { Pin, Star } from "lucide-react";
import { RARITY_LABEL, type Rarity } from "~/lib/stickers";
import { Img } from "./stickers";

/** vivo: segue o ponteiro (carta grande) · lista: folhas leves, luz pela rolagem (useLuzDaLista) · anima: brilho que corre sozinho · parado: sem mexer. */
export type Foil = "vivo" | "lista" | "anima" | "parado";

/** Símbolo da raridade: círculo, losango, estrela de quatro pontas e coroa. */
export const SIMBOLO: Record<Rarity, string> = {
  comum: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm0 5a3 3 0 1 1 0 6 3 3 0 0 1 0-6Z",
  raro: "M12 2l8 10-8 10L4 12Z",
  epico: "M12 1q1.6 9.400 11 11-9.400 1.600-11 11-1.600-9.400-11-11 9.400-1.600 11-11Z",
  lendario: "M3 20 1.500 7.500 7.500 12 12 4l4.500 8 6-4.500L21 20Z",
};

export function Carta({ raridade: r, nome, anime, numero = 0, src, foil = "parado", estrelas = 0, repetidas = 0, fixada = false, fora = false, oculta = false, className = "", children }: {
  raridade: Rarity; nome: string; anime?: string | null; numero?: number; src: string | null; foil?: Foil; estrelas?: number; repetidas?: number; fixada?: boolean;
  /** Não sai mais no sorteio. */
  fora?: boolean;
  /** Quem não tem a figurinha vê a silhueta. */
  oculta?: boolean;
  className?: string; children?: ReactNode;
}) {
  const brilha = r !== "comum" && !oculta;
  const classeFoil = !brilha || foil === "lista" ? "" : `sticker-foil--${r} ${foil === "anima" ? "" : `foil-${foil}`}`;
  return (
    <span className={`carta carta--${r} ${oculta ? "carta--oculta" : ""} ${className}`}>
      <span className={`carta-arte ${classeFoil}`}>
        <Img src={src} name={nome} className="carta-img" />
        {brilha && foil === "lista" && <span aria-hidden className={`foil-lista foil-lista--${r}`} />}
        {foil === "vivo" && !oculta && <span aria-hidden className="foil-reflexo" />}
      </span>
      {oculta && <span className="carta-segredo" aria-hidden>?</span>}
      {/* A marca fica na arte para aparecer em prints (pedido do dono). */}
      {!oculta && (
        <span className="carta-marca" aria-hidden>
          <img src="/logo-192.png" alt="" width={192} height={192} draggable={false} />
          <span>Anime Profile</span>
        </span>
      )}
      {!oculta && (repetidas > 1 || fixada) && (
        <span className="carta-selos">
          {repetidas > 1 && <span className="carta-selo" aria-label={`${repetidas} cópias`}>x{repetidas}</span>}
          {fixada && <span className="carta-selo carta-selo--fixa" aria-label="Fixada no perfil"><Pin aria-hidden /></span>}
        </span>
      )}
      {fora && !oculta && <span className="carta-fora">Não sai mais no sorteio</span>}
      <span className="carta-info">
        <span className="carta-textos">
          {!oculta && estrelas > 0 && (
            <span className="carta-estrelas" aria-label={`${estrelas} de 5 estrelas`}>
              {Array.from({ length: 5 }, (_, i) => (
                <Star key={i} className={i < estrelas ? "fill-[#f2c14e] text-[#f2c14e]" : "text-white/55"} aria-hidden />
              ))}
            </span>
          )}
          <span className="carta-nome">{oculta ? "???" : nome}</span>
          {(anime || numero > 0) && (
            <span className="carta-origem">
              {anime && <span className="truncate">{anime}</span>}
              {numero > 0 && <span className="carta-numero">#{String(numero).padStart(2, "0")}</span>}
            </span>
          )}
        </span>
        <svg viewBox="0 0 24 24" className="carta-simbolo" fill="currentColor" fillRule="evenodd" role="img" aria-label={RARITY_LABEL[r]}>
          <path d={SIMBOLO[r]} />
        </svg>
      </span>
      {children}
    </span>
  );
}
