// Tira as miniaturas do catálogo em lote: desenha um item por vez num Canvas escondido, fotografa (PNG transparente)
// e passa para a tela enviar. Usado depois de "Importar kit". Roupas saem vestidas no manequim (cabeça de perto para
// cabelo, cabeça e rosto). docs/plano-quarto-otaku.md, "Miniaturas em imagem".
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { caixaDoModelo, type Modelo } from "~/lib/mundo/modelo";
import { lookPadrao, vestir, type ItemVestivel } from "~/lib/mundo/avatar";
import type { Slot } from "~/lib/mundo/categorias";
import Avatar from "./Avatar";
import Cena, { type ControleCena } from "./Cena";
import { ApanhaSombra, ItemSolto } from "./Item";
import { enquadreDePerto, enquadreRoupa } from "./Provador3D";

export type ItemParaFoto = { id: number; modelo: Modelo; parede: boolean; imagem?: string | null; slot?: string | null; url?: string | null };

/** Espera alguns quadros desenhados (texturas carregadas) e avisa. */
function Pronto({ onPronto }: { onPronto: () => void }) {
  const n = useRef(0);
  const feito = useRef(false);
  useFrame(() => {
    n.current++;
    if (n.current >= 4 && !feito.current) {
      feito.current = true;
      onPronto();
    }
  });
  return null;
}

function Vestido({ item }: { item: ItemParaFoto }) {
  const { look, itens } = useMemo(() => {
    const it: ItemVestivel = { id: item.id, slot: item.slot ?? null, freeColors: false, model: item.modelo };
    return { look: vestir(lookPadrao(), item.slot as Slot, { item: item.id, variante: 0 }), itens: new Map([[item.id, it]]) };
  }, [item]);
  // chapéu e óculos ficam melhores num rosto com cabelo; o resto, no manequim
  return <Avatar look={look} itens={itens} manequim={item.slot !== "cabeca" && item.slot !== "rosto"} congelado />;
}

export default function Fotografo3D({ itens, onFoto, onFim }: { itens: ItemParaFoto[]; onFoto: (id: number, png: string) => Promise<void>; onFim: () => void }) {
  const [i, setI] = useState(0);
  const [carregado, setCarregado] = useState<number | null>(null);
  const controle = useRef<ControleCena>(null);
  const item = itens[i];
  const roupa = Boolean(item?.slot);
  const quadro = useMemo(() => {
    if (!item) return null;
    if (item.slot) {
      const daCabeca = item.slot === "cabelo" || item.slot === "cabeca" || item.slot === "rosto";
      const e = daCabeca ? enquadreRoupa(item.modelo, item.slot) : enquadreDePerto(item.modelo);
      return { centro: e.alvo, ext: e.extensao * (daCabeca ? 0.92 : 1) };
    }
    const c = caixaDoModelo(item.modelo);
    const centro: [number, number, number] = [(c.min[0] + c.max[0]) / 2, (c.min[1] + c.max[1]) / 2, (c.min[2] + c.max[2]) / 2];
    const ext = Math.max(c.max[0] - c.min[0], c.max[1] - c.min[1], c.max[2] - c.min[2]) * 1.05;
    return { centro, ext };
  }, [item]);

  useEffect(() => {
    if (i >= itens.length) onFim();
  }, [i, itens.length, onFim]);

  if (!item || !quadro) return null;
  return (
    <div aria-hidden style={{ position: "fixed", left: 0, top: 0, width: 512, height: 512, opacity: 0, pointerEvents: "none", zIndex: -1 }}>
      <Cena key={item.id} alvo={quadro.centro} extensao={quadro.ext} inicio={item.slot === "costas" ? [-3.2, 1.8, -7.2] : roupa ? [2.6, 1.5, 7.4] : item.parede ? [2.5, 1.2, 8] : [6, 4.5, 6]} giroLivre foto sempre controle={controle}>
        {!item.parede && <ApanhaSombra />}
        {roupa ? <Vestido item={item} /> : <ItemSolto modelo={item.modelo} chave={`foto-${item.id}`} imagem={item.imagem} url={item.url} onPronto={() => setCarregado(item.id)} />}
        {(roupa || carregado === item.id) && <Pronto
          onPronto={async () => {
            const png = controle.current?.foto();
            if (png) await onFoto(item.id, png).catch(() => {});
            setI((n) => n + 1);
          }}
        />}
      </Cena>
    </div>
  );
}
