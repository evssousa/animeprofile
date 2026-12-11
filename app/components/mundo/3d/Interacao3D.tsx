// Palco da interação entre dois bonecos (Buddypoke, docs/plano-quarto-otaku-social.md): os dois frente a frente sobre um
// tablado de blocos, cada um com a sua animação em laço. Carregado por lazy (three só quando a janela abre).
import type { ItemVestivel, Look } from "~/lib/mundo/avatar";
import type { Anim } from "~/lib/mundo/animacoes";
import type { Luz } from "~/lib/mundo/categorias";
import Avatar from "./Avatar";
import Cena from "./Cena";

export type BonecoCena = { look: Look; itens: Map<number, ItemVestivel> };

/** Quanto cada boneco se vira para a câmera (0 = de perfil, um olhando para o outro). */
const VIRADA = 0.45;

function Tablado() {
  // dois degraus de blocos, no jeito voxel do quarto
  return (
    <group>
      <mesh position={[0, -0.06, 0]} receiveShadow>
        <boxGeometry args={[3.2, 0.12, 1.8]} />
        <meshStandardMaterial color="#e9dcc8" roughness={0.9} />
      </mesh>
      <mesh position={[0, -0.17, 0]} receiveShadow>
        <boxGeometry args={[3.5, 0.1, 2.1]} />
        <meshStandardMaterial color="#cdb89a" roughness={0.9} />
      </mesh>
      {[-1.45, 1.45].map((x) => (
        <mesh key={x} position={[x, 0.03, -0.75]} castShadow>
          <boxGeometry args={[0.1, 0.06, 0.1]} />
          <meshStandardMaterial color="#f6c1b8" roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
}

/** `esquerda` null: só o boneco da direita, de frente, no meio do palco (visitante sem conta). */
export default function Interacao3D({ esquerda, direita, anims, distancia, luz = "tarde", chave }: { esquerda: BonecoCena | null; direita: BonecoCena; anims: readonly [Anim, Anim]; distancia: number; luz?: Luz; chave: string | number }) {
  const meio = distancia / 2;
  return (
    <Cena alvo={[0, 0.72, 0]} extensao={2.35} luz={luz} giroLivre inicio={[0, 1.2, 7]} sempre>
      <Tablado />
      {esquerda ? (
        <>
          <group position={[-meio, 0, 0]} rotation={[0, Math.PI / 2 - VIRADA, 0]}>
            <Avatar key={`e-${chave}`} look={esquerda.look} itens={esquerda.itens} anim={anims[0]} />
          </group>
          <group position={[meio, 0, 0]} rotation={[0, -Math.PI / 2 + VIRADA, 0]}>
            <Avatar key={`d-${chave}`} look={direita.look} itens={direita.itens} anim={anims[1]} />
          </group>
        </>
      ) : (
        <Avatar key={`s-${chave}`} look={direita.look} itens={direita.itens} anim={anims[1]} />
      )}
    </Cena>
  );
}
