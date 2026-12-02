// Animações do boneco por código (sem arquivos), no jeito do QG: parado, andar (braços e pernas bem abertos), sentar
// (pernas retas para a frente), deitar e acenar. Cada uma é uma pose em função do tempo; a troca mistura as duas poses
// por 200 ms. Puro (sem three). docs/plano-quarto-visual-qg.md, "Animações".
import type { Osso } from "./modelo";
import { ALTURA_QUADRIL } from "./avatar";

export const ANIMACOES = ["parado", "andar", "sentar", "deitar", "acenar"] as const;
export type Anim = (typeof ANIMACOES)[number];
export const ROTULO_ANIM: Record<Anim, string> = { parado: "Parado", andar: "Andar", sentar: "Sentar", deitar: "Deitar", acenar: "Acenar" };

export type V3 = [number, number, number];
/** Pose: deslocamento da raiz e giro (radianos, XYZ) de cada osso. Osso ausente = sem giro. */
export type Pose = { pos: V3; rot: Partial<Record<Osso, V3>> };

export const TRANSICAO = 0.2; // segundos
export const DURACAO_ACENO = 1.8;
/** Altura do assento usada no provador (banquinho); no quarto vem do ponto "sentar" do móvel. */
export const ALTURA_ASSENTO = 0.45;
/** Quanto o quadril fica acima do assento (a coxa de bloco encosta no assento). */
export const FOLGA_SENTAR = 0.09;
/** Amplitude do balanço de braços e pernas ao andar (radianos), a do QG. */
export const BALANCO_ANDAR = 0.7;

const BRACOS_SOLTOS = 0;

function parado(t: number): Pose {
  return {
    pos: [0, 0, 0],
    rot: {
      cabeca: [0, 0, 0.025 * Math.sin((t * Math.PI * 2) / 4)],
    },
  };
}

function andar(t: number): Pose {
  const s = Math.sin(t * 11);
  return {
    pos: [0, 0.03 * Math.abs(s), 0],
    rot: {
      perna_e: [BALANCO_ANDAR * s, 0, 0],
      perna_d: [-BALANCO_ANDAR * s, 0, 0],
      braco_e: [-BALANCO_ANDAR * s, 0, 0],
      braco_d: [BALANCO_ANDAR * s, 0, 0],
    },
  };
}

function sentar(t: number): Pose {
  return {
    pos: [0, ALTURA_ASSENTO + FOLGA_SENTAR - ALTURA_QUADRIL, 0],
    rot: {
      cabeca: [0, 0, 0.025 * Math.sin((t * Math.PI * 2) / 4)],
      perna_e: [-Math.PI / 2, 0, 0],
      perna_d: [-Math.PI / 2, 0, 0],
      braco_e: [-0.4, 0, 0],
      braco_d: [-0.4, 0, 0],
    },
  };
}

function deitar(t: number): Pose {
  const resp = Math.sin((t * Math.PI * 2) / 4);
  return {
    // de barriga para cima, costas na superfície, com o meio do corpo sobre a origem
    pos: [0, 0.14, 0.72],
    rot: {
      raiz: [-Math.PI / 2, 0, 0],
      tronco: [0.008 * resp, 0, 0],
      braco_e: [0, 0, 0.25],
      braco_d: [0, 0, -0.25],
    },
  };
}

function acenar(t: number): Pose {
  const base = parado(t);
  // sobe em 0,3 s, balança 3 vezes, desce nos últimos 0,3 s
  const sobe = Math.min(1, t / 0.3, Math.max(0, (DURACAO_ACENO - t) / 0.3));
  const balanco = Math.sin((t - 0.3) * Math.PI * 2 * 2.5) * 0.3 * (t > 0.3 && t < DURACAO_ACENO - 0.3 ? 1 : 0);
  return {
    pos: base.pos,
    rot: {
      ...base.rot,
      braco_d: [0, 0, -BRACOS_SOLTOS - sobe * (2.55 - BRACOS_SOLTOS) + balanco],
      mao_d: [0, 0, balanco * 0.6],
      cabeca: [0, 0, 0.09 * sobe],
    },
  };
}

const POSES: Record<Anim, (t: number) => Pose> = { parado, andar, sentar, deitar, acenar };

/** Pose de uma animação no tempo t (segundos desde o começo dela). */
export function pose(anim: Anim, t: number): Pose {
  return POSES[anim](Math.max(0, t));
}

const ZERO: V3 = [0, 0, 0];
const mix = (a: V3, b: V3, w: number): V3 => [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w, a[2] + (b[2] - a[2]) * w];

/** Mistura de duas poses (w = 0 → a, w = 1 → b), com suavização na ponta. */
export function misturar(a: Pose, b: Pose, w: number): Pose {
  const k = Math.min(1, Math.max(0, w));
  const s = k * k * (3 - 2 * k);
  const ossos = new Set([...Object.keys(a.rot), ...Object.keys(b.rot)] as Osso[]);
  const rot: Pose["rot"] = {};
  for (const o of ossos) rot[o] = mix(a.rot[o] ?? ZERO, b.rot[o] ?? ZERO, s);
  return { pos: mix(a.pos, b.pos, s), rot };
}

/** Olhos fechados nesta animação (deitado dorme). */
export const olhosFechados = (anim: Anim) => anim === "deitar";
