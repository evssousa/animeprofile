// Retrato do rosto do boneco (perfil): Canvas escondido de 512 px, a cabeça cúbica de frente e um pouco de cima, parado, fundo
// transparente; espera alguns quadros e devolve o PNG. docs/plano-quarto-otaku.md, entrega 5, passo 79.
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { ItemVestivel, Look } from "~/lib/mundo/avatar";
import Avatar from "./Avatar";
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

export default function Retrato3D({ look, itens, onFoto }: { look: Look; itens: Map<number, ItemVestivel>; onFoto: (png: string) => void }) {
  const controle = useRef<ControleCena>(null);
  return (
    <div aria-hidden style={{ position: "fixed", left: 0, top: 0, width: 512, height: 512, opacity: 0, pointerEvents: "none", zIndex: -1 }}>
      <Cena alvo={[0, 1.19, 0]} extensao={0.78} inicio={[0.9, 1.6, 7.6]} giroLivre foto sempre controle={controle}>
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
