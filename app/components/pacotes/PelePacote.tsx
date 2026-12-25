// O desenho do pacotinho (sem o rasgo): o Presente e o geral (sem `tipo`) levam a marca do site; os de raridade, o emblema; o de álbum, o tema dele (temas.tsx). `MiniPacote` é a versão parada e
// pequena, usada na loja e na página do álbum.
import { useId, type CSSProperties } from "react";
import type { AlbumCard } from "~/lib/stickers";
import { PACOTES, type TipoPacote } from "~/lib/economia/pacotes";
import { mini } from "~/lib/images";
import { Simbolo, temaDaRaridade, temaDoAlbum, type Recorte, type TemaPacote } from "./temas";

export type AlbumDoPacote = { slug: string; nome: string; capa: string | null };
export const paraPacote = (a: Pick<AlbumCard, "slug" | "name" | "coverUrl">, largura: 320 | 640 = 640): AlbumDoPacote => ({ slug: a.slug, nome: a.name, capa: a.coverUrl && mini(a.coverUrl, largura) });

const dentes = (n: number, y: number, amp: number, volta = false) => {
  const p = Array.from({ length: n * 2 + 1 }, (_, i) => `${((i / (n * 2)) * 100).toFixed(2)}% ${(y + (i % 2 ? amp : 0)).toFixed(2)}%`);
  return (volta ? p.reverse() : p).join(",");
};
/** Bordas de cima e de baixo, dentadas. */
export const DENTES_CIMA = dentes(15, 1.4, -1.4);
export const DENTES_BAIXO = dentes(15, 98.6, 1.4, true);

const FORMAS: Record<Exclude<Recorte, "faixa">, { caixa: string; clip: string }> = {
  circulo: { caixa: "top-[20%] left-[13%] w-[74%] aspect-square", clip: "circle(50%)" },
  corte: { caixa: "top-[19%] inset-x-0 h-[52%]", clip: "polygon(0 17%, 100% 0, 100% 83%, 0 100%)" },
  losango: { caixa: "top-[18.5%] left-[8%] w-[84%] aspect-square", clip: "polygon(50% 0, 100% 50%, 50% 100%, 0 50%)" },
  hexagono: { caixa: "top-[19.5%] left-[14%] w-[72%] aspect-[10/11]", clip: "polygon(50% 0, 100% 25%, 100% 75%, 50% 100%, 0 75%, 0 25%)" },
  arco: { caixa: "top-[19.5%] left-[20.5%] w-[59%] aspect-[5/6]", clip: "inset(0 round 50% 50% 6% 6% / 40% 40% 5% 5%)" },
};

function Capa({ capa, recorte }: { capa: string; recorte: Recorte }) {
  if (recorte === "faixa") return <img src={capa} alt="" draggable={false} className="absolute inset-x-0 top-[17%] h-[54%] w-full object-cover [mask-image:linear-gradient(to_bottom,transparent,black_14%,black_70%,transparent)]" />;
  const { caixa, clip } = FORMAS[recorte];
  return (
    <span className={`absolute block ${caixa} drop-shadow-[0_8px_14px_rgb(0_0_0/0.5)]`}>
      <span className="absolute inset-0 block bg-(--tinta)" style={{ clipPath: clip }} />
      <span className={`absolute block ${recorte === "corte" ? "inset-x-0 inset-y-[5px]" : "inset-[5px]"}`} style={{ clipPath: clip }}>
        <img src={capa} alt="" draggable={false} className="size-full object-cover object-[50%_22%]" />
      </span>
    </span>
  );
}

/** O emblema da raridade, na mesma forma recortada da capa. */
function Emblema({ tema }: { tema: TemaPacote }) {
  const { caixa, clip } = FORMAS[tema.recorte === "faixa" ? "circulo" : tema.recorte];
  return (
    <span className="absolute inset-0 origin-[50%_19%] scale-[0.86]">
      <span className={`absolute block ${caixa} drop-shadow-[0_8px_14px_rgb(0_0_0/0.5)]`}>
        <span className="absolute inset-0 block bg-(--tinta)" style={{ clipPath: clip }} />
        <span className="absolute inset-[5px] block bg-[radial-gradient(circle_at_50%_30%,var(--c1),var(--c2)_60%,var(--c3))]" style={{ clipPath: clip }}>
          <span className="absolute inset-0 bg-[repeating-conic-gradient(rgb(255_255_255/0.16)_0_7deg,transparent_7deg_20deg)]" />
          <Simbolo tema={tema} className="absolute inset-[24%] size-[52%] text-(--tinta) drop-shadow-[0_5px_5px_rgb(0_0_0/0.45)]" />
        </span>
      </span>
    </span>
  );
}

const Estrelas = ({ n }: { n: number }) => (
  <span className="flex justify-center gap-1 text-(--tinta)">
    {Array.from({ length: n }, (_, i) => (
      <svg key={i} viewBox="-12 -12 24 24" className="size-4 drop-shadow-[0_2px_3px_rgb(0_0_0/0.6)]" aria-hidden>
        <path fill="currentColor" d="M0 -11 L3 -3.6 L10.8 -3.2 L4.8 1.8 L6.8 9.4 L0 5.2 L-6.8 9.4 L-4.8 1.8 L-10.8 -3.2 L-3 -3.6Z" />
      </svg>
    ))}
  </span>
);

/** `album` só no pacote de álbum; nos gerais o desenho vem do `tipo`. */
export function PelePacote({ album, tipo, quantas, dourado = false }: { album?: AlbumDoPacote | null; tipo?: TipoPacote; quantas?: string; dourado?: boolean }) {
  const id = useId();
  const raridade = album ? undefined : temaDaRaridade(tipo);
  const tema: TemaPacote | null = album ? temaDoAlbum(album.slug) : (raridade ?? null);
  const nome = album?.nome ?? (dourado ? "Pacote dourado" : tipo ? PACOTES[tipo].nome : "Todos os álbuns");
  // O dourado mantém o símbolo e a capa (ou o emblema), mas o papel é o ouro.
  const estilo = tema ? ({ ...(dourado ? {} : { "--c1": tema.cores[0], "--c2": tema.cores[1], "--c3": tema.cores[2] }), "--tinta": dourado ? "#fff6cf" : tema.tinta } as CSSProperties) : undefined;
  return (
    <span className={`pacotinho-pele ${dourado ? "pacotinho--ouro" : tipo === "gratis" ? "pacotinho--presente" : ""}`} style={estilo}>
      {tema && (
        <>
          <svg className="absolute inset-0 size-full text-(--tinta) opacity-20" aria-hidden>
            <defs>
              <pattern id={id} width="46" height="46" patternUnits="userSpaceOnUse" patternTransform="rotate(-14)">
                <g transform="translate(12 12) scale(.75)">{tema.simbolo}</g>
                <g transform="translate(35 35) scale(.75)">{tema.simbolo}</g>
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill={`url(#${id})`} />
          </svg>
          {album && <Simbolo tema={tema} className="absolute top-[12%] -left-[14%] w-[128%] text-(--tinta) opacity-25" />}
        </>
      )}
      <span className="pacotinho-solda top-0" />
      <span className="pacotinho-solda bottom-0" />
      <span className="absolute inset-x-0 top-[8.5%] text-center font-display text-[11px] font-extrabold tracking-[0.3em] uppercase">Anime Profile</span>
      {album?.capa && tema ? (
        <Capa capa={album.capa} recorte={tema.recorte} />
      ) : raridade ? (
        <Emblema tema={raridade} />
      ) : (
        <img src="/logo-192.png" alt="" draggable={false} className="absolute top-[28%] left-1/2 w-[46%] -translate-x-1/2 rounded-[26%] shadow-[0_10px_30px_rgb(0_0_0/0.45)]" />
      )}
      <span className="absolute inset-x-3 bottom-[8%] flex flex-col items-center gap-1.5 text-center">
        {raridade && <Estrelas n={raridade.estrelas} />}
        <span className={`line-clamp-2 pr-1 font-display leading-none font-extrabold uppercase italic [text-shadow:0_2px_0_rgb(0_0_0/0.45),0_0_14px_rgb(0_0_0/0.55)] ${nome.length > 16 ? "text-lg" : "text-2xl"}`}>{nome}</span>
        {tema && <span className="text-[11px] leading-none font-bold tracking-wide text-(--tinta) [text-shadow:0_1px_3px_rgb(0_0_0/0.8)]">{tema.frase}</span>}
        {quantas && <span className="rounded-full bg-black/50 px-3 py-1 text-xs font-bold">{quantas}</span>}
      </span>
      <span className="pacotinho-brilho" />
    </span>
  );
}

/** Pacote parado e pequeno: o desenho de 240 px reduzido por inteiro, para as letras acompanharem. */
export function MiniPacote({ album, tipo, largura, className = "" }: { album?: AlbumDoPacote; tipo?: TipoPacote; largura: number; className?: string }) {
  const [w, h] = [240, 353];
  return (
    <span aria-hidden className={`relative block shrink-0 text-white drop-shadow-[0_10px_16px_rgb(0_0_0/0.5)] ${className}`} style={{ width: largura, height: (largura * h) / w }}>
      <span className="absolute top-0 left-0 block origin-top-left" style={{ width: w, height: h, transform: `scale(${largura / w})`, clipPath: `polygon(${DENTES_CIMA},${DENTES_BAIXO})` }}>
        <PelePacote album={album} tipo={tipo} />
      </span>
    </span>
  );
}
