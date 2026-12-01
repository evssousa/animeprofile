// Tira as miniaturas do catálogo em lote: desenha um item por vez num Canvas escondido, fotografa (PNG transparente)
// e passa para a tela enviar. Usado depois de "Importar kit". docs/plano-quarto-otaku.md, "Miniaturas em imagem".
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { caixaDoModelo, type Modelo } from "~/lib/mundo/modelo";
import Cena, { type ControleCena } from "./Cena";
import { ItemSolto } from "./Item";

export type ItemParaFoto = { id: number; modelo: Modelo; parede: boolean; imagem?: string | null };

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

export default function Fotografo3D({ itens, onFoto, onFim }: { itens: ItemParaFoto[]; onFoto: (id: number, png: string) => Promise<void>; onFim: () => void }) {
  const [i, setI] = useState(0);
  const controle = useRef<ControleCena>(null);
  const item = itens[i];
  const enquadre = useMemo(() => {
    if (!item) return null;
    const c = caixaDoModelo(item.modelo);
    const centro: [number, number, number] = [(c.min[0] + c.max[0]) / 2, (c.min[1] + c.max[1]) / 2, (c.min[2] + c.max[2]) / 2];
    const ext = Math.max(c.max[0] - c.min[0], c.max[1] - c.min[1], c.max[2] - c.min[2]) * 1.05;
    return { centro, ext };
  }, [item]);

  useEffect(() => {
    if (i >= itens.length) onFim();
  }, [i, itens.length, onFim]);

  if (!item || !enquadre) return null;
  return (
    <div aria-hidden style={{ position: "fixed", left: 0, top: 0, width: 512, height: 512, opacity: 0, pointerEvents: "none", zIndex: -1 }}>
      <Cena key={item.id} alvo={enquadre.centro} extensao={enquadre.ext} inicio={item.parede ? [2.5, 1.2, 8] : [6, 4.5, 6]} giroLivre foto sempre controle={controle}>
        <ItemSolto modelo={item.modelo} chave={`foto-${item.id}`} imagem={item.imagem} />
        <Pronto
          onPronto={async () => {
            const png = controle.current?.foto();
            if (png) await onFoto(item.id, png).catch(() => {});
            setI((n) => n + 1);
          }}
        />
      </Cena>
    </div>
  );
}
