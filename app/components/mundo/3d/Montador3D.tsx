// Palco do montador de móveis: o item parte por parte sobre o piso das suas células, com os pontos de interação.
// Também tira a foto da miniatura (sem piso, fundo transparente). docs/plano-quarto-otaku.md, Tela 2.
import { useMemo, type Ref } from "react";
import { caixaDoModelo, CELULA, type Modelo, type Ponto } from "~/lib/mundo/modelo";
import type { Luz } from "~/lib/mundo/categorias";
import Cena, { type ControleCena } from "./Cena";
import { ItemEditavel, Piso, PontoFantasma } from "./Item";

export type PropsMontador3D = {
  modelo: Modelo;
  variante: number;
  selecionada: number | null;
  onEscolher: (i: number | null) => void;
  w: number;
  d: number;
  h: number;
  parede: boolean;
  imagem?: string | null;
  pontos?: Ponto[];
  luz?: Luz;
  semPiso?: boolean;
  controle?: Ref<ControleCena>;
};

export default function Montador3D({ modelo, variante, selecionada, onEscolher, w, d, h, parede, imagem, pontos, luz = "tarde", semPiso, controle }: PropsMontador3D) {
  const c = useMemo(() => caixaDoModelo(modelo), [modelo]);
  const alvo: [number, number, number] = [0, Math.max(0.2, (c.max[1] + Math.min(0, c.min[1])) / 2), parede ? 0.3 : 0];
  const alcancePontos = Math.max(0, ...(pontos ?? []).map((p) => Math.max(Math.abs(p.p[0]), Math.abs(p.p[2])) * 2 + 0.3));
  const extensao = Math.max(w * CELULA, parede ? 1.2 : d * CELULA, c.max[1] - Math.min(0, c.min[1]), alcancePontos, 1) * 1.45;
  return (
    <Cena alvo={alvo} extensao={extensao} luz={luz} giroLivre={!parede} inicio={parede ? [3, 2.2, 8] : [6, 5, 6]} foto controle={controle} onClickVazio={() => onEscolher(null)}>
      {!semPiso && <Piso w={w} d={d} h={h} parede={parede} />}
      <ItemEditavel modelo={modelo} variante={variante} selecionada={selecionada} imagem={imagem} onEscolher={onEscolher} />
      {!semPiso && pontos?.map((p, i) => <PontoFantasma key={i} p={p.p} r={p.r} tipo={p.tipo} />)}
    </Cena>
  );
}
