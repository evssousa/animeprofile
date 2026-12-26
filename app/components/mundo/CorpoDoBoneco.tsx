// Tira a foto de corpo inteiro do boneco no navegador do dono e guarda (topo do perfil). Uma vez por visita; se falhar, fica para a próxima.
import { useMemo, useState } from "react";
import Retrato3D from "~/components/mundo/3d/Retrato3D";
import type { ItemVestivel } from "~/lib/mundo/avatar";
import { mandarRetrato } from "./retrato";
import type { BonecoDados } from "./social/apoio";

export default function CorpoDoBoneco({ boneco, onPronto }: { boneco: BonecoDados; onPronto: (url: string) => void }) {
  const [tirada, setTirada] = useState(false);
  const itens = useMemo(() => new Map<number, ItemVestivel>(boneco.vestiveis.map((v) => [v.id, v])), [boneco.vestiveis]);
  if (tirada) return null;
  return (
    <Retrato3D
      corpo
      look={boneco.look}
      itens={itens}
      onFoto={(png) => {
        setTirada(true);
        void mandarRetrato("/quarto/avatar/rosto", png, "corpo").then((j) => j?.corpoUrl && onPronto(j.corpoUrl));
      }}
    />
  );
}
