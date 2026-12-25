// Foto de um quarto num palco escondido (1200 × 900, fundo transparente, sombra ligada): o Quarto3D "limpo" (sem boneco,
// grade nem destaques), câmera centralizada no ângulo do QG. Não mexe no palco que a pessoa está vendo. Serve ao "Refazer
// fotos" dos quartos-modelo e, na entrega 6, à foto do quarto do usuário depois de salvar.
// docs/plano-quarto-visual-qg.md, fatia F (= passo 98 da entrega 6). Só entra por lazy.
import { useEffect, useRef } from "react";
import { lookPadrao, type ItemVestivel, type Look } from "~/lib/mundo/avatar";
import type { Estilo, PecaLugar } from "~/lib/mundo/lugar";
import { superficiesDe } from "~/lib/mundo/lugar";
import type { ControleCena } from "./Cena";
import type { ItemQuarto } from "./Pecas";
import Quarto3D from "./Quarto3D";

export type QuartoParaFoto = { w: number; d: number; walls: string; estilo: Estilo; pecas: PecaLugar[] };

const LOOK = lookPadrao();
const SEM_ROUPAS = new Map<number, ItemVestivel>();
const nada = () => {};

/** Espera `ms` com o palco desenhando (itens .glb e texturas carregam nesse tempo), centraliza e tira a foto. */
export default function FotoQuarto3D({ quarto, itens, boneco, onFoto, onFim, ms = 1500 }: { quarto: QuartoParaFoto; itens: Map<number, ItemQuarto>; /** Boneco do dono dentro do quarto (ausente = quarto sem ninguém, para os modelos). */ boneco?: { look: Look; vestiveis: Map<number, ItemVestivel> }; onFoto: (png: string) => void | Promise<void>; onFim?: () => void; ms?: number }) {
  const controle = useRef<ControleCena>(null);
  useEffect(() => {
    let vivo = true;
    const t = setTimeout(async () => {
      controle.current?.centralizar();
      await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
      const png = vivo ? controle.current?.foto() : null;
      if (png) await Promise.resolve(onFoto(png)).catch(() => {});
      if (vivo) onFim?.();
    }, ms);
    return () => {
      vivo = false;
      clearTimeout(t);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    // na tela e invisível (fora dela o palco pausa: Cena com "sempre" só desenha visível)
    <div aria-hidden style={{ position: "fixed", left: 0, top: 0, width: 1200, height: 900, opacity: 0, pointerEvents: "none", zIndex: -1 }}>
      <Quarto3D
        w={quarto.w}
        d={quarto.d}
        walls={superficiesDe(quarto.walls)}
        estilo={quarto.estilo}
        itens={itens}
        pecas={quarto.pecas}
        modo="passear"
        sel={null}
        mao={null}
        onColocar={nada}
        onMover={nada}
        onSelecionar={nada}
        look={boneco?.look ?? LOOK}
        vestiveis={boneco?.vestiveis ?? SEM_ROUPAS}
        comBoneco={Boolean(boneco)}
        acenar={0}
        seguir={false}
        controle={controle}
        foto
        limpo
      />
    </div>
  );
}
