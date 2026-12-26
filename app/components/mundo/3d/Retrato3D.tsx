// Retrato do boneco (perfil): Canvas escondido, o rosto de frente e um pouco de cima (512 px) ou o corpo inteiro (640 px), parado, fundo
// transparente; espera alguns quadros e devolve o PNG. docs/plano-quarto-otaku.md, entrega 5, passo 79.
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { ItemVestivel, Look } from "~/lib/mundo/avatar";
import Avatar from "./Avatar";
import { enquadreDoLook } from "./Provador3D";
import Cena, { type ControleCena } from "./Cena";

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

const ROSTO = { alvo: [0, 1.3, 0] as [number, number, number], extensao: 0.58, inicio: [0.9, 1.6, 7.6] as [number, number, number] };
/** O corpo olha um pouco para a esquerda: no perfil ele fica no canto direito da capa. */
const CORPO_DE: [number, number, number] = [3.6, 2.2, 6.4];

export default function Retrato3D({ look, itens, corpo = false, onFoto }: { look: Look; itens: Map<number, ItemVestivel>; /** Corpo inteiro (topo do perfil) em vez do rosto. */ corpo?: boolean; onFoto: (png: string) => void }) {
  const controle = useRef<ControleCena>(null);
  const lado = corpo ? 640 : 512;
  return (
    <div aria-hidden style={{ position: "fixed", left: 0, top: 0, width: lado, height: lado, opacity: 0, pointerEvents: "none", zIndex: -1 }}>
      <Cena {...(corpo ? { ...enquadreDoLook(look, itens), inicio: CORPO_DE } : ROSTO)} giroLivre foto sempre controle={controle}>
        <Avatar look={look} itens={itens} congelado />
        <Pronto
          onPronto={() => {
            const png = controle.current?.foto();
            if (png) onFoto(png);
          }}
        />
      </Cena>
    </div>
  );
}
