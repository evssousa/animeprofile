// Moldura 3D das épicas (cristal) e lendárias (ouro): a arte fica numa janela com fundura e o personagem, recortado, sai pela frente.
// Desenho no app.css (.carta3d) e em public/molduras; recortes feitos por scripts/figurinhas/recortar.py. Sem recorte, fica só a moldura.
// Vai num espaço 3:4 com `position: relative`. Para girar com profundidade, dentro de um `.inclina.inclina--3d`.
import type { CSSProperties, ReactNode } from "react";
import { arte3d } from "~/lib/figurinhas-3d";
import type { Rarity } from "~/lib/stickers";

export const tem3d = (r: Rarity): r is "epico" | "lendario" => r === "epico" || r === "lendario";

/** Foil das listas: folhas já pintadas que só deslizam (transform), sem redesenhar a carta a cada quadro. A janela em volta precisa cortar e isolar. */
export const FoilLista = ({ raridade, topo = false }: { raridade: "raro" | "epico" | "lendario"; topo?: boolean }) => (
  <span aria-hidden className={`foil-lista foil-lista--${raridade} ${topo ? "foil-lista--topo" : ""}`} />
);

/** `leve`: cartões pequenos (listas): imagens de 300 px e o foil de folhas. */
export function Carta3d({ raridade, src, leve = false, children }: { raridade: "epico" | "lendario"; src: string | null; leve?: boolean; children?: ReactNode }) {
  const arte = arte3d(src, leve);
  const foil = `sticker-foil--${raridade} foil-vivo`;
  const carregar = leve ? "lazy" : "eager";
  return (
    <span className={`carta3d carta3d--${raridade} ${arte ? "carta3d--recortada" : ""}`}>
      <span className="carta3d-luz" />
      <span className={`carta3d-janela ${leve ? "" : foil}`}>
        {src && <img src={arte?.fundo ?? src} alt="" loading={carregar} decoding="async" draggable={false} />}
        {leve ? <FoilLista raridade={raridade} /> : <span className="foil-reflexo" />}
        <span className="carta3d-fundura" />
      </span>
      <span className="carta3d-borda" />
      {arte && (
        <span className="carta3d-sombra">
          <span className={`carta3d-recorte ${leve ? "" : "carta3d-recorte--foil"}`} style={leve ? undefined : ({ "--recorte": `url("${arte.personagem}")` } as CSSProperties)}>
            <img src={arte.personagem} alt="" loading={carregar} decoding="async" draggable={false} />
            {!leve && <FoilLista raridade={raridade} topo />}
          </span>
        </span>
      )}
      {leve && (
        <span className="carta3d-topo">
          <FoilLista raridade={raridade} topo />
        </span>
      )}
      {children && <span className="carta3d-rotulos">{children}</span>}
    </span>
  );
}
