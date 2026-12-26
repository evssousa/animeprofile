// Palco do provador: o boneco sobre um pedestal de bloco, girando devagar até ser tocado; banquinho quando senta.
// Também exporta o Pedestal e o enquadre usados pelo montador de roupas. docs/plano-quarto-visual-qg.md, "Provador".
import { useFrame } from "@react-three/fiber";
import { useRef, useState, type ReactNode, type Ref } from "react";
import type { Group } from "three";
import { pivoAbsoluto, SLOTS_DA_CABECA, type ItemVestivel, type Look } from "~/lib/mundo/avatar";
import type { Anim } from "~/lib/mundo/animacoes";
import type { Luz, Slot } from "~/lib/mundo/categorias";
import { caixaDoModelo, type Modelo } from "~/lib/mundo/modelo";
import Avatar from "./Avatar";
import Cena, { type ControleCena } from "./Cena";
import { ItemSolto } from "./Item";

const PEDESTAL: Modelo = {
  v: 1,
  variantes: [{ nome: "Bege", cor1: "#e3d8c8" }],
  partes: [{ f: "caixa", p: [0, -0.05, 0], s: [1, 0.1, 1], c: "cor1" }],
};

export function Pedestal() {
  return <ItemSolto modelo={PEDESTAL} chave="pedestal" />;
}

const BANQUINHO: Modelo = {
  v: 1,
  variantes: [{ nome: "Madeira", cor1: "#a8774c" }],
  partes: [{ f: "caixa", p: [0, 0.225, 0.02], s: [0.4, 0.45, 0.4], c: "cor1" }],
};

/** Banquinho de bloco sob o boneco sentado (assento a 0,45 m, a altura do ALTURA_ASSENTO). */
export function PufeProvador() {
  return <ItemSolto modelo={BANQUINHO} chave="banquinho-provador" />;
}

/** Enquadre da câmera: corpo inteiro ou só a cabeça. */
export function enquadre(visao: "corpo" | "rosto"): { alvo: [number, number, number]; extensao: number } {
  return visao === "rosto" ? { alvo: [0, 1.32, 0], extensao: 0.78 } : { alvo: [0, 0.77, 0], extensao: 1.6 };
}

/** Corpo inteiro com folga para o que está na cabeça e acima dela (coroa, auréola, orelhas), sem encostar nos botões do palco. */
export function enquadreDoLook(look: Look, itens: Map<number, ItemVestivel>): ReturnType<typeof enquadre> {
  const e = enquadre("corpo");
  let topo = 1.5;
  for (const peca of Object.values(look.slots)) {
    const partes = (peca && itens.get(peca.item)?.model.partes)?.filter((p) => p.osso === "cabeca") ?? [];
    if (partes.length) topo = Math.max(topo, pivoAbsoluto("cabeca")[1] + caixaDoModelo({ partes }).max[1]);
  }
  const sobe = Math.min(0.6, Math.max(0, topo - 1.62)) + 0.06;
  return { alvo: [0, e.alvo[1] + sobe / 2, 0], extensao: e.extensao + sobe };
}

/** Enquadre de uma roupa: itens da cabeça pela caixa da cabeça somada à do item (chapéu alto, hashi); o resto, corpo inteiro. */
export function enquadreRoupa(modelo: Modelo, slot: string | null): { alvo: [number, number, number]; extensao: number } {
  if (!SLOTS_DA_CABECA.includes(slot as Slot)) return enquadre("corpo");
  const y0 = pivoAbsoluto("cabeca")[1];
  const min = [-0.3, y0 - 0.02, -0.3];
  const max = [0.3, y0 + 0.55, 0.3];
  const daCabeca = modelo.partes.filter((p) => p.osso === "cabeca");
  if (daCabeca.length) {
    const c = caixaDoModelo({ partes: daCabeca });
    for (let i = 0; i < 3; i++) {
      min[i] = Math.min(min[i], c.min[i] + (i === 1 ? y0 : 0));
      max[i] = Math.max(max[i], c.max[i] + (i === 1 ? y0 : 0));
    }
  }
  const alvo: [number, number, number] = [0, (min[1] + max[1]) / 2, 0];
  return { alvo, extensao: Math.max(0.62, (max[1] - min[1]) * 1.1, (max[0] - min[0]) * 1.1) };
}

/** Enquadre de miniatura: bem perto do que a roupa ocupa no boneco (com folga), para um tênis ou uma varinha não virar um pontinho. */
export function enquadreDePerto(modelo: Modelo): { alvo: [number, number, number]; extensao: number } {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of modelo.partes) {
    const o = pivoAbsoluto(p.osso ?? "raiz"), c = caixaDoModelo({ partes: [p] });
    for (let i = 0; i < 3; i++) {
      min[i] = Math.min(min[i], c.min[i] + o[i]);
      max[i] = Math.max(max[i], c.max[i] + o[i]);
    }
  }
  const alvo = [0, 1, 2].map((i) => (min[i] + max[i]) / 2) as [number, number, number];
  return { alvo, extensao: Math.max(0.42, (max[1] - min[1]) * 1.08, Math.hypot(max[0] - min[0], (max[2] - min[2]) * 0.5) * 1.02) };
}

/** Balança devagar de um lado para o outro, sempre de frente (dando a volta inteira, a pessoa escolhia os olhos vendo as costas). */
function Girador({ ligado, children }: { ligado: boolean; children: ReactNode }) {
  const g = useRef<Group>(null);
  const t = useRef(0);
  useFrame((_, dt) => {
    t.current += Math.min(dt, 0.1);
    if (ligado && g.current) g.current.rotation.y = -0.35 + Math.sin(t.current * 0.6) * 0.5;
  });
  return <group ref={g}>{children}</group>;
}

/** De onde a câmera olha: o corpo um pouco de lado e de cima; o rosto quase de frente, para os olhos não ficarem atrás da franja. */
const DE_LADO: [number, number, number] = [-4.5, 2.7, 5.8];
const DE_FRENTE: [number, number, number] = [0.6, 0.7, 7.6];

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
  const e = visao === "corpo" ? enquadreDoLook(look, itens) : enquadre("rosto");
  return (
    <Cena alvo={e.alvo} extensao={e.extensao} luz={luz} giroLivre inicio={visao === "rosto" ? DE_FRENTE : DE_LADO} sempre controle={controle} onTocar={() => setGirando(false)}>
      <Girador ligado={girando}>
        {anim === "sentar" && <PufeProvador />}
        <Avatar look={look} itens={itens} anim={anim} onFimAceno={onFimAceno} />
      </Girador>
    </Cena>
  );
}
