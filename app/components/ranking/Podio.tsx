// O pódio do ranking: três degraus (ouro, prata e bronze) na mesma cena das recompensas. Lugar sem ninguém aparece como vago.
import { Link } from "react-router";
import { AvatarMoldura } from "~/components/visual/AvatarMoldura";
import { NomeVisual } from "~/components/visual/NomeVisual";
import type { VisualConta } from "~/server/loja/visual.server";

export type Linha = { username: string; nome: string; avatar: string | null; nivel: number; valor: number; posicao: number; voce: boolean };

const nf = new Intl.NumberFormat("pt-BR");
const DEGRAU: Record<number, string> = { 1: "podio-degrau--1", 2: "podio-degrau--2", 3: "podio-degrau--3" };
const ANEL: Record<number, string> = { 1: "ring-4 ring-[#ffc83f]", 2: "ring-4 ring-[#cfd8e3]", 3: "ring-4 ring-[#d98b52]" };

const Coroa = () => (
  <svg viewBox="0 0 64 44" className="mb-1.5 w-11 sm:w-14" aria-hidden>
    <path d="M6 38L2 10l16 12L32 2l14 20 16-12-4 28Z" fill="#ffc83f" stroke="#b86a08" strokeWidth="3" strokeLinejoin="round" />
    <path d="M8 32h48" stroke="#b86a08" strokeWidth="3" />
    <circle cx="32" cy="22" r="4" fill="#d9493d" />
    <circle cx="17" cy="26" r="3" fill="#7ea6ff" />
    <circle cx="47" cy="26" r="3" fill="#7ea6ff" />
  </svg>
);

/** `linhas` já vem ordenada; a ordem na tela é 2º, 1º e 3º, e a leitura segue a posição escrita no degrau. */
export function Podio({ linhas, visuais, un }: { linhas: Linha[]; visuais: Record<string, VisualConta>; un: (n: number) => string }) {
  return (
    <ol className="mx-auto grid max-w-2xl grid-cols-3 items-end gap-1.5 px-2.5 pt-5 min-[360px]:gap-2.5 sm:gap-4 sm:px-6" aria-label="Pódio">
      {[1, 0, 2].map((i) => {
        const l = linhas[i];
        // Empate divide o mesmo degrau: a altura e a cor seguem a posição, não a ordem.
        const lugar = l ? l.posicao : i + 1;
        const topo = i === 0;
        const v = l && visuais[l.username];
        return (
          <li key={i} className="flex min-w-0 flex-col items-center text-center">
            {l ? (
              <Link to={`/u/${l.username}`} className="group flex w-full flex-col items-center">
                {topo && <Coroa />}
                <AvatarMoldura src={l.avatar} nome={l.nome} tamanho={topo ? 84 : 62} moldura={v?.moldura} fotoClassName={ANEL[lugar]} />
                <span className={`mt-2.5 flex w-full justify-center font-display font-bold group-hover:underline ${topo ? "text-base sm:text-xl" : "text-sm sm:text-base"}`}>
                  <NomeVisual nome={l.nome} visual={v} tamanhoEmblema={16} empilhar />
                </span>
                <span className="mb-2.5 w-full truncate text-xs text-[#ffdcd2]">{l.voce ? <b className="text-[#ffd45e]">Você</b> : `Nível ${l.nivel}`}</span>
              </Link>
            ) : (
              <>
                <span aria-hidden className={`grid place-items-center rounded-full border-2 border-dashed border-white/35 font-display text-xl font-bold text-white/60 ${topo ? "size-20" : "size-15"}`}>
                  ?
                </span>
                <span className="mt-2.5 mb-2.5 text-sm font-semibold text-[#ffdcd2]">Vago</span>
              </>
            )}
            <div className={`podio-degrau ${DEGRAU[lugar] ?? DEGRAU[3]}`}>
              <span className="font-display text-3xl leading-none font-extrabold sm:text-4xl">{lugar}º</span>
              {l && (
                <span className="mt-1.5 text-[13px] leading-tight font-bold tabular-nums sm:text-base">
                  {nf.format(l.valor)} <span className="block text-[11px] font-semibold min-[360px]:text-xs sm:inline sm:text-sm">{un(l.valor)}</span>
                </span>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
