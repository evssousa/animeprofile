// O quarto de outra pessoa em 3D (visita, docs/plano-quarto-otaku-social.md): só olhar e passear; o boneco do dono acena ao
// abrir e com "Dar oi". Nada é salvo. Usa o Quarto3D por lazy, no modo Passear e sem decorar.
import { lazy, useMemo, useState } from "react";
import { Hand } from "lucide-react";
import { BotaoPalco, Palco, Sobreposicao } from "~/components/mundo/Palco";
import type { ItemVestivel } from "~/lib/mundo/avatar";
import { superficiesDe } from "~/lib/mundo/lugar";
import type { DadosVisita } from "~/server/mundo/social.server";

const Quarto3D = lazy(() => import("~/components/mundo/3d/Quarto3D"));
const nada = () => {};

export function PalcoVisita({ v }: { v: DadosVisita }) {
  const [acenar, setAcenar] = useState(0);
  const walls = useMemo(() => superficiesDe(v.lugar.walls), [v.lugar.walls]);
  const itens = useMemo(() => new Map(v.itens.map((i) => [i.id, i])), [v.itens]);
  const vestiveis = useMemo(() => new Map<number, ItemVestivel>(v.boneco.vestiveis.map((x) => [x.id, x])), [v.boneco.vestiveis]);
  return (
    <Palco
      className="h-[56dvh] min-h-[360px] lg:h-[calc(100dvh-220px)] lg:min-h-[520px]"
      sobre={
        <>
          <Sobreposicao className="top-3 left-3">
            <BotaoPalco rotulo={`${v.dono.nome} acena`} onClick={() => setAcenar((a) => a + 1)}>
              <Hand className="size-4" />
            </BotaoPalco>
          </Sobreposicao>
          <p className="pointer-events-none absolute top-3 right-3 z-10 rounded-full bg-black/45 px-3 py-1 text-[0.72rem] font-semibold text-white backdrop-blur">Toque no chão para passear</p>
        </>
      }
    >
      <Quarto3D
        w={v.lugar.w}
        d={v.lugar.d}
        walls={walls}
        estilo={v.lugar.estilo}
        itens={itens}
        pecas={v.lugar.pecas}
        modo="passear"
        sel={null}
        mao={null}
        onColocar={nada}
        onMover={nada}
        onSelecionar={nada}
        look={v.boneco.look}
        vestiveis={vestiveis}
        acenar={acenar}
        seguir={false}
      />
    </Palco>
  );
}
