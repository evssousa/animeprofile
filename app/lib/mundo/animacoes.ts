// Animações do boneco por código (sem arquivos): parado, andar, sentar, deitar e acenar. Cada uma é uma pose em
// função do tempo; a troca mistura as duas poses por 200 ms. Puro (sem three). docs/plano-quarto-otaku.md, "Animações".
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
/** Altura do assento usada no provador (pufe); no quarto vem do ponto "sentar" do móvel. */
export const ALTURA_ASSENTO = 0.32;

const G = Math.PI / 180;
const BRACOS_SOLTOS = 7 * G;

function parado(t: number): Pose {
  const resp = Math.sin((t * Math.PI * 2) / 3);
  return {
    pos: [0, 0, 0],
    rot: {
      tronco: [0.015 * resp, 0, 0],
      cabeca: [-0.01 * resp, 0, 2 * G * Math.sin((t * Math.PI * 2) / 4)],
      braco_e: [0, 0, BRACOS_SOLTOS + 0.02 * resp],
      braco_d: [0, 0, -BRACOS_SOLTOS - 0.02 * resp],
    },
  };
}

function andar(t: number): Pose {
  const f = t * Math.PI * 2; // 1 ciclo por segundo = 2 passos
  const s = Math.sin(f);
  return {
    pos: [0, 0.03 * Math.abs(Math.sin(f)), 0],
    rot: {
      tronco: [0.06, 0.05 * s, 0],
      cabeca: [-0.04, -0.04 * s, 0],
      perna_e: [25 * G * s, 0, 0],
      perna_d: [-25 * G * s, 0, 0],
      pe_e: [-10 * G * Math.max(0, s), 0, 0],
      pe_d: [-10 * G * Math.max(0, -s), 0, 0],
      braco_e: [-20 * G * s, 0, BRACOS_SOLTOS],
      braco_d: [20 * G * s, 0, -BRACOS_SOLTOS],
    },
  };
}

function sentar(t: number): Pose {
  const resp = Math.sin((t * Math.PI * 2) / 3);
  return {
    pos: [0, ALTURA_ASSENTO - ALTURA_QUADRIL, 0],
    rot: {
      tronco: [-0.05 + 0.012 * resp, 0, 0],
      cabeca: [0.04, 0, 2 * G * Math.sin((t * Math.PI * 2) / 4)],
      perna_e: [-82 * G, 0, 0.06],
      perna_d: [-82 * G, 0, -0.06],
      pe_e: [70 * G, 0, 0],
      pe_d: [70 * G, 0, 0],
      braco_e: [-35 * G, 0, 14 * G],
      braco_d: [-35 * G, 0, -14 * G],
    },
  };
}

function deitar(t: number): Pose {
  const resp = Math.sin((t * Math.PI * 2) / 4);
  return {
    // de barriga para cima, com o meio do corpo sobre a origem
    pos: [0, 0.11, 0.5],
    rot: {
      raiz: [-90 * G, 0, 0],
      tronco: [0.01 * resp, 0, 0],
      cabeca: [0.12, 0.15, 0],
      braco_e: [0, 0, 18 * G],
      braco_d: [0, 0, -18 * G],
      perna_e: [0, 0, 4 * G],
      perna_d: [0, 0, -4 * G],
      pe_e: [-20 * G, 0, 0],
      pe_d: [-20 * G, 0, 0],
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
