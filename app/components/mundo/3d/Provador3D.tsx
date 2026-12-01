// Palco do provador: o boneco sobre um pedestal redondo, girando devagar até ser tocado; pufe quando senta.
// Também exporta o Pedestal e o enquadre usados pelo montador de roupas. docs/plano-quarto-otaku.md, Tela 3.
import { useFrame } from "@react-three/fiber";
import { useRef, useState, type ReactNode, type Ref } from "react";
import type { Group } from "three";
import { pivoAbsoluto, SLOTS_DA_CABECA, type ItemVestivel, type Look } from "~/lib/mundo/avatar";
import type { Anim } from "~/lib/mundo/animacoes";
import type { Luz, Slot } from "~/lib/mundo/categorias";
import { KIT_MOVEIS } from "~/lib/mundo/kit-moveis";
import { caixaDoModelo, type Modelo } from "~/lib/mundo/modelo";
import Avatar from "./Avatar";
import Cena, { type ControleCena } from "./Cena";
import { ItemSolto } from "./Item";

const PEDESTAL: Modelo = {
  v: 1,
  variantes: [{ nome: "Rosa", cor1: "#f4a6c1", cor2: "#ffffff" }],
  partes: [
    { f: "cilindro", p: [0, -0.07, 0], s: [1.15, 0.14, 1.15], rr: 0.05, c: "cor1" },
    { f: "toro", p: [0, -0.004, 0], s: [1.16, 1.16, 0.035], r: [90, 0, 0], c: "cor2" },
  ],
};

export function Pedestal() {
  return <ItemSolto modelo={PEDESTAL} chave="pedestal" />;
}

const PUFE = KIT_MOVEIS.find((k) => k.slug === "pufe-slime")!.model;

/** Pufe de slime atrás do boneco sentado (o quadril fica no ponto "sentar" dele). */
export function PufeProvador() {
  return (
    <group position={[0, 0, -0.08]}>
      <ItemSolto modelo={PUFE} variante={1} chave="pufe-provador" />
    </group>
  );
}

/** Enquadre da câmera: corpo inteiro ou só a cabeça. */
export function enquadre(visao: "corpo" | "rosto"): { alvo: [number, number, number]; extensao: number } {
  return visao === "rosto" ? { alvo: [0, 0.86, 0], extensao: 0.72 } : { alvo: [0, 0.55, 0], extensao: 1.45 };
}

/** Enquadre de uma roupa: itens da cabeça pela caixa da cabeça somada à do item (chapéu alto, hashi); o resto, corpo inteiro. */
export function enquadreRoupa(modelo: Modelo, slot: string | null): { alvo: [number, number, number]; extensao: number } {
  if (!SLOTS_DA_CABECA.includes(slot as Slot)) return enquadre("corpo");
  const y0 = pivoAbsoluto("cabeca")[1];
  const min = [-0.26, y0 - 0.02, -0.25];
  const max = [0.26, y0 + 0.43, 0.25];
  const daCabeca = modelo.partes.filter((p) => p.osso === "cabeca");
  if (daCabeca.length) {
    const c = caixaDoModelo({ partes: daCabeca });
    for (let i = 0; i < 3; i++) {
      min[i] = Math.min(min[i], c.min[i] + (i === 1 ? y0 : 0));
      max[i] = Math.max(max[i], c.max[i] + (i === 1 ? y0 : 0));
    }
  }
  const alvo: [number, number, number] = [0, (min[1] + max[1]) / 2, 0];
  return { alvo, extensao: Math.max(0.72, (max[1] - min[1]) * 1.1, (max[0] - min[0]) * 1.1) };
}

/** Gira o conteúdo devagar enquanto `ligado`. */
function Girador({ ligado, children }: { ligado: boolean; children: ReactNode }) {
  const g = useRef<Group>(null);
  useFrame((_, dt) => {
    if (ligado && g.current) g.current.rotation.y += Math.min(dt, 0.1) * 0.35;
  });
  return <group ref={g}>{children}</group>;
}

export type PropsProvador3D = {
  look: Look;
  itens: Map<number, ItemVestivel>;
  anim: Anim;
  visao: "corpo" | "rosto";
  luz?: Luz;
  onFimAceno?: () => void;
  controle?: Ref<ControleCena>;
};

export default function Provador3D({ look, itens, anim, visao, luz = "tarde", onFimAceno, controle }: PropsProvador3D) {
  const [girando, setGirando] = useState(true);
  const e = enquadre(visao);
  return (
    <Cena alvo={e.alvo} extensao={e.extensao} luz={luz} giroLivre inicio={[2.2, 1.4, 7.6]} sempre controle={controle} onTocar={() => setGirando(false)}>
      <Pedestal />
      <Girador ligado={girando}>
        {anim === "sentar" && <PufeProvador />}
        <Avatar look={look} itens={itens} anim={anim} onFimAceno={onFimAceno} />
      </Girador>
    </Cena>
  );
}
