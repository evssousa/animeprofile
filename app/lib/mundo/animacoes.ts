// Animações do boneco por código (sem arquivos), no jeito do QG: parado, andar (braços e pernas bem abertos), sentar
// (pernas retas para a frente), deitar e acenar. Cada uma é uma pose em função do tempo; a troca mistura as duas poses
// por 200 ms. Puro (sem three). docs/plano-quarto-visual-qg.md, "Animações".
import type { Osso } from "./modelo";
import { ALTURA_QUADRIL } from "./avatar";

export const ANIMACOES = ["parado", "andar", "sentar", "deitar", "acenar"] as const;
/** Animações das interações entre dois bonecos (Buddypoke, docs/plano-quarto-otaku-social.md): em laço, sem fim. */
export const ANIMACOES_PAR = ["oi", "abracar", "toca_aqui", "cutucar", "cutucado", "dancar", "coracao", "reverencia", "batalha"] as const;
export type AnimBase = (typeof ANIMACOES)[number];
export type Anim = AnimBase | (typeof ANIMACOES_PAR)[number];
export const ROTULO_ANIM: Record<AnimBase, string> = { parado: "Parado", andar: "Andar", sentar: "Sentar", deitar: "Deitar", acenar: "Acenar" };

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
    pos: [0, 0.12, 0.66],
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

// ---------- interações em par ----------
// O boneco olha para +z (o parceiro fica à frente). Braço: x negativo = para a frente; z negativo no braço direito (e positivo
// no esquerdo) = para o lado e para cima. Tronco e cabeça: x positivo = inclina para a frente.

/** 0 → 1 → 0 suave num ciclo de `p` segundos. */
const onda = (t: number, p: number) => (1 - Math.cos((t * Math.PI * 2) / p)) / 2;

function oi(t: number): Pose {
  const b = Math.sin(t * 14) * 0.3;
  return { pos: [0, 0, 0], rot: { braco_d: [0, 0, -2.5 + b], mao_d: [0, 0, b * 0.6], cabeca: [0, 0, 0.08], braco_e: [0, 0, 0.12] } };
}

function abracar(t: number): Pose {
  const s = Math.sin((t * Math.PI * 2) / 1.6);
  return {
    pos: [0, 0, 0],
    rot: {
      tronco: [0.12, 0.06 * s, 0],
      cabeca: [0.05, 0, 0.16 + 0.04 * s],
      braco_e: [-1.25, 0, -0.42],
      braco_d: [-1.25, 0, 0.42],
      mao_e: [0, 0, -0.5],
      mao_d: [0, 0, 0.5],
    },
  };
}

function tocaAqui(t: number): Pose {
  const k = onda(t, 1.4); // 0 = braços erguidos para trás, 1 = bate na frente
  const pulo = Math.max(0, Math.sin((t * Math.PI * 2) / 1.4)) * 0.06;
  return {
    pos: [0, pulo, 0],
    rot: { tronco: [0.1 * k, 0, 0], braco_e: [-2.0 - 0.5 * (1 - k), 0, -0.15], braco_d: [-2.0 - 0.5 * (1 - k), 0, 0.15], cabeca: [-0.1, 0, 0] },
  };
}

// Cutucar é uma ceninha de 2,8 s, com os dois no mesmo relógio: um chega de fininho e cutuca duas vezes; o outro, distraído, leva
// um susto, vira e reclama enquanto o primeiro ri com a mão na boca.
export const CICLO_CUTUCAR = 2.8;
/** Os instantes dos dois toques. */
export const TOQUES_CUTUCAR = [0.62, 0.98] as const;

/** 0 → 1 entre `a` e `b`, 1 até `c`, volta a 0 em `d`. */
function trecho(u: number, a: number, b: number, c: number, d: number): number {
  const k = Math.max(0, Math.min(1, (u - a) / (b - a), (d - u) / (d - c)));
  return k * k * (3 - 2 * k);
}
/** Estocada rápida em volta de cada toque. */
const toque = (u: number) => Math.max(...TOQUES_CUTUCAR.map((t) => trecho(u, t - 0.13, t, t + 0.04, t + 0.18)));

function cutucar(t: number): Pose {
  const u = t % CICLO_CUTUCAR;
  const chega = trecho(u, 0, 0.4, 1.12, 1.36); // na ponta dos pés, inclinado, uma mão nas costas
  const c = toque(u);
  const ri = trecho(u, 1.2, 1.45, 2.4, 2.75);
  const risada = Math.sin(u * 21) * ri;
  return {
    pos: [0, 0.03 * chega + 0.022 * Math.abs(risada), 0.05 * chega + 0.13 * c - 0.04 * ri],
    rot: {
      tronco: [0.1 * chega + 0.08 * c - 0.08 * ri + 0.04 * risada, 0.16 * c, 0],
      cabeca: [0.06 * chega + 0.14 * ri, 0, -0.1 * chega + 0.12 * ri + 0.05 * risada],
      braco_d: [-0.95 * chega - 0.6 * c - 1.85 * ri, 0, 0.1 * chega + 0.45 * ri],
      mao_d: [0.35 * chega * (1 - c), 0, 0.4 * ri],
      braco_e: [0.6 * chega, 0, -0.12 * chega + 0.22 * ri],
      perna_e: [-0.16 * c, 0, 0],
      perna_d: [0.14 * c, 0, 0],
    },
  };
}

function cutucado(t: number): Pose {
  const u = t % CICLO_CUTUCAR;
  const [t1, t2] = TOQUES_CUTUCAR;
  const distraido = trecho(u, -0.4, 0, t1, t1 + 0.12) + trecho(u, 2.45, CICLO_CUTUCAR, 9, 10); // olhando para o outro lado
  const s1 = trecho(u, t1, t1 + 0.07, t1 + 0.12, t1 + 0.3); // o primeiro toque só estranha
  const s2 = trecho(u, t2, t2 + 0.12, t2 + 0.22, t2 + 0.45); // o segundo faz pular
  const bravo = trecho(u, t2 + 0.3, t2 + 0.55, 2.3, 2.7); // mãos na cintura, balança a cabeça e bate o pé
  return {
    pos: [0, 0.03 * s1 + 0.17 * s2, -0.03 * s1 - 0.1 * s2 - 0.03 * bravo],
    rot: {
      raiz: [0, 0.55 * distraido, 0],
      tronco: [-0.08 * s1 - 0.2 * s2 + 0.07 * bravo, 0, 0.09 * s1],
      cabeca: [-0.14 * distraido - 0.16 * s2 + 0.05 * bravo, 0.25 * distraido + 0.3 * Math.sin(u * 13) * bravo, 0.05 * Math.sin(u * 4) * distraido],
      braco_e: [0.25 * bravo, 0, 0.2 * s1 + 1.9 * s2 + 0.85 * bravo],
      braco_d: [0.25 * bravo, 0, -0.2 * s1 - 1.9 * s2 - 0.85 * bravo],
      mao_e: [0, 0, -1.25 * bravo],
      mao_d: [0, 0, 1.25 * bravo],
      perna_e: [0, 0, 0.3 * s2],
      perna_d: [-0.2 * bravo * Math.max(0, Math.sin(u * 17)), 0, -0.3 * s2],
    },
  };
}

function dancar(t: number): Pose {
  const s = Math.sin(t * 3.2);
  const quique = Math.abs(Math.sin(t * 6.4));
  return {
    pos: [0, 0.05 * quique, 0],
    rot: {
      raiz: [0, 0.35 * s, 0],
      quadril: [0, 0, 0.08 * Math.sin(t * 6.4)],
      braco_d: [0, 0, -(1.7 + 0.9 * s)],
      braco_e: [0, 0, 0.5 - 0.35 * s],
      perna_e: [-0.18 * Math.max(0, s), 0, 0],
      perna_d: [-0.18 * Math.max(0, -s), 0, 0],
      cabeca: [0, 0, 0.12 * s],
    },
  };
}

function coracao(t: number): Pose {
  const s = Math.sin((t * Math.PI * 2) / 2.2);
  return {
    pos: [0, 0.02 * Math.abs(s), 0],
    rot: { raiz: [0, 0.12 * s, 0], braco_e: [-0.25, 0, 2.55], braco_d: [-0.25, 0, -2.55], mao_e: [0, 0, 0.9], mao_d: [0, 0, -0.9], cabeca: [0, 0, 0.14 * s] },
  };
}

function reverencia(t: number): Pose {
  const k = Math.min(1, onda(t, 2.4) * 1.25);
  return { pos: [0, 0, 0], rot: { tronco: [0.62 * k, 0, 0], cabeca: [0.22 * k, 0, 0], braco_e: [0.1 * k, 0, 0.06], braco_d: [0.1 * k, 0, -0.06] } };
}

function batalha(t: number): Pose {
  const soco = Math.max(0, Math.sin(t * 5)) ** 3;
  const resp = Math.sin(t * 9) * 0.02;
  return {
    pos: [0, -0.05 + resp, 0],
    rot: {
      raiz: [0, 0.32, 0],
      tronco: [0.08, -0.12 * soco, 0],
      perna_e: [-0.45, 0, 0.22],
      perna_d: [0.4, 0, -0.22],
      pe_e: [0.3, 0, 0],
      braco_d: [-0.9 - 0.65 * soco, 0, 0.1],
      mao_d: [-0.4 * (1 - soco), 0, 0],
      braco_e: [-0.6, 0, 0.55],
      mao_e: [-1.1, 0, 0],
      cabeca: [0.06, -0.25, 0],
    },
  };
}

const POSES: Record<Anim, (t: number) => Pose> = {
  parado, andar, sentar, deitar, acenar,
  oi, abracar, toca_aqui: tocaAqui, cutucar, cutucado, dancar, coracao, reverencia, batalha,
};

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

/** Olhos fechados neste momento da animação: deitado dorme; quem cutuca ri de olhos fechados. */
export const olhosFechados = (anim: Anim, t = 0) => anim === "deitar" || (anim === "cutucar" && trecho(t % CICLO_CUTUCAR, 1.2, 1.45, 2.4, 2.75) > 0.6);
