// Palco do montador: o móvel parte por parte sobre o piso das suas células, com os pontos de interação; ou a roupa
// vestida num manequim cinza (cada parte dentro do seu osso), com as animações para conferir o caimento.
// Também tira a foto da miniatura (sem piso, fundo transparente). docs/plano-quarto-otaku.md, Tela 2.
import { useMemo, type Ref } from "react";
import { caixaDoModelo, CELULA, type Modelo, type ParteDoCorpo, type Ponto } from "~/lib/mundo/modelo";
import { lookPadrao } from "~/lib/mundo/avatar";
import type { Anim } from "~/lib/mundo/animacoes";
import type { Luz } from "~/lib/mundo/categorias";
import Avatar from "./Avatar";
import Cena, { type ControleCena } from "./Cena";
import { ApanhaSombra, ItemEditavel, ItemSolto, Piso, PontoFantasma } from "./Item";
import { enquadreRoupa, Pedestal, PufeProvador } from "./Provador3D";

export type RoupaNoMontador = { slot: string | null; esconde: ParteDoCorpo[]; anim: Anim };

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
  roupa?: RoupaNoMontador;
  /** Arquivo .glb do item (entrega 4): desenhado inteiro, sem clique por parte. */
  url?: string | null;
  /** Tampo do móvel (entrega 4): altura e células locais, desenhadas em verde. */
  tampo?: { h: number; celulas: [number, number][] };
};

const VAZIO = new Map();
const LOOK = lookPadrao();

export default function Montador3D({ modelo, variante, selecionada, onEscolher, w, d, h, parede, imagem, pontos, luz = "tarde", semPiso, controle, roupa, tampo, url }: PropsMontador3D) {
  const c = useMemo(() => caixaDoModelo(modelo), [modelo]);
  if (roupa) {
    const e = enquadreRoupa(modelo, roupa.slot);
    return (
      <Cena alvo={e.alvo} extensao={e.extensao} luz={luz} giroLivre inicio={[2.6, 1.5, 7.4]} sempre foto controle={controle} onClickVazio={() => onEscolher(null)}>
        {!semPiso && <Pedestal />}
        {!semPiso && roupa.anim === "sentar" && <PufeProvador />}
        <Avatar
          look={LOOK}
          itens={VAZIO}
          manequim
          anim={semPiso ? "parado" : roupa.anim}
          congelado={semPiso}
          esconderTambem={roupa.esconde}
          porOsso={(o) => <ItemEditavel osso={o} modelo={modelo} variante={variante} selecionada={selecionada} onEscolher={onEscolher} />}
        />
      </Cena>
    );
  }
  const alvo: [number, number, number] = [0, Math.max(0.2, (c.max[1] + Math.min(0, c.min[1])) / 2), parede ? 0.3 : 0];
  const alcancePontos = Math.max(0, ...(pontos ?? []).map((p) => Math.max(Math.abs(p.p[0]), Math.abs(p.p[2])) * 2 + 0.3));
  const extensao = Math.max(w * CELULA, parede ? 1.2 : d * CELULA, c.max[1] - Math.min(0, c.min[1]), alcancePontos, 1) * 1.45;
  return (
    <Cena alvo={alvo} extensao={extensao} luz={luz} giroLivre={!parede} inicio={parede ? [3, 2.2, 8] : [6, 5, 6]} foto controle={controle} onClickVazio={() => onEscolher(null)}>
      {!semPiso && <Piso w={w} d={d} h={h} parede={parede} />}
      {semPiso && !parede && <ApanhaSombra />}
      {modelo.glb ? <ItemSolto modelo={modelo} url={url} chave="montador-glb" /> : <ItemEditavel modelo={modelo} variante={variante} selecionada={selecionada} imagem={imagem} onEscolher={onEscolher} />}
      {!semPiso && pontos?.map((p, i) => <PontoFantasma key={i} p={p.p} r={p.r} tipo={p.tipo} />)}
      {!semPiso &&
        tampo?.celulas.map(([i, j]) => (
          <mesh key={`${i},${j}`} rotation={[-Math.PI / 2, 0, 0]} position={[(i + 0.5 - w / 2) * CELULA, tampo.h + 0.004, (j + 0.5 - d / 2) * CELULA]} raycast={() => null}>
            <planeGeometry args={[CELULA - 0.04, CELULA - 0.04]} />
            <meshBasicMaterial color="#4cc98f" transparent opacity={0.35} depthWrite={false} />
          </mesh>
        ))}
    </Cena>
  );
}
