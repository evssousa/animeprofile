// Grade dos lugares (quarto, e no futuro praça e lojas): células de 0,5 m no chão e níveis de 0,25 m nas paredes.
// Regras puras, usadas pelo 3D (verde/vermelho ao colocar) e pelo servidor (recusa layout inválido).
// docs/plano-quarto-otaku.md, "Grade e colocação".
import { baseEm } from "./tampo";

export type Superficie = "chao" | "parede_fundo" | "parede_esq" | "sobre";

export type ItemGrade = {
  id: number;
  w: number;
  d: number;
  h: number;
  placement: "chao" | "parede";
  category: string;
  /** Altura do tampo (m); null/ausente = não aceita nada em cima. */
  surfaceH?: number | null;
  /** Células locais do tampo (sem giro); null/ausente = todas. */
  tampo?: [number, number][] | null;
  /** Item pequeno: vai no chão ou em cima de um tampo. */
  small?: boolean;
};

export type Peca = { item: number; surface: Superficie; x: number; y: number; rot: number };

export type LugarGrade = { w: number; d: number; walls: Superficie[]; alturaNiveis?: number };

/** Altura padrão das paredes em níveis de 0,25 m (2,75 m). */
export const NIVEIS_PAREDE = 11;

/** Tapete fica numa camada própria: só colide com outro tapete. */
export const ehTapete = (item: Pick<ItemGrade, "category">) => item.category === "tapete";

/** Tamanho ocupado no chão depois do giro (giro ímpar troca largura e profundidade). */
export function pegada(item: Pick<ItemGrade, "w" | "d">, rot: number): { w: number; d: number } {
  return rot % 2 === 1 ? { w: item.d, d: item.w } : { w: item.w, d: item.d };
}

/** Células ocupadas por uma peça: no chão "x,y"; na parede "superficie:x,nivel"; em cima de tampo "sobre:x,y". */
export function celulas(peca: Peca, item: ItemGrade): string[] {
  const out: string[] = [];
  if (peca.surface === "sobre") return [`sobre:${peca.x},${peca.y}`];
  if (peca.surface === "chao") {
    const p = pegada(item, peca.rot);
    for (let i = 0; i < p.w; i++) for (let j = 0; j < p.d; j++) out.push(`${peca.x + i},${peca.y + j}`);
  } else {
    for (let i = 0; i < item.w; i++) for (let j = 0; j < item.h; j++) out.push(`${peca.surface}:${peca.x + i},${peca.y + j}`);
  }
  return out;
}

/** Confere se a peça cabe: dentro do lugar, na superfície certa e sem sobrepor (tapete com tapete; resto com resto). */
export function cabe(lugar: LugarGrade, pecas: Peca[], itens: Map<number, ItemGrade>, nova: Peca, ignorar?: number): boolean {
  const item = itens.get(nova.item);
  if (!item) return false;
  if (!Number.isInteger(nova.x) || !Number.isInteger(nova.y) || nova.x < 0 || nova.y < 0) return false;
  if (nova.surface === "sobre") {
    // item pequeno numa célula de tampo livre (só colide com outras peças "sobre")
    if (!item.small || nova.x >= lugar.w || nova.y >= lugar.d) return false;
    const fora = new Set<number>(ignorar !== undefined ? [ignorar] : []);
    if (baseEm(pecas, itens, nova.x, nova.y, fora) === null) return false;
    return !pecas.some((p, k) => k !== ignorar && p.surface === "sobre" && p.x === nova.x && p.y === nova.y);
  }
  if (item.placement === "chao") {
    if (nova.surface !== "chao") return false;
    const p = pegada(item, nova.rot);
    if (nova.x + p.w > lugar.w || nova.y + p.d > lugar.d) return false;
  } else {
    if (nova.surface === "chao" || !lugar.walls.includes(nova.surface)) return false;
    const comprimento = nova.surface === "parede_fundo" ? lugar.w : lugar.d;
    if (nova.x + item.w > comprimento || nova.y + item.h > (lugar.alturaNiveis ?? NIVEIS_PAREDE)) return false;
  }
  const tapete = ehTapete(item);
  const minhas = new Set(celulas(nova, item));
  for (let k = 0; k < pecas.length; k++) {
    if (k === ignorar) continue;
    const outra = pecas[k];
    const oi = itens.get(outra.item);
    if (!oi || outra.surface === "sobre") continue;
    if (oi.placement !== item.placement) continue;
    if (item.placement === "chao" && ehTapete(oi) !== tapete) continue;
    for (const c of celulas(outra, oi)) if (minhas.has(c)) return false;
  }
  return true;
}

/** Primeiro lugar livre para um item (varre do fundo para a frente). */
export function primeiroLivre(lugar: LugarGrade, pecas: Peca[], itens: Map<number, ItemGrade>, itemId: number): Peca | null {
  const item = itens.get(itemId);
  if (!item) return null;
  if (item.placement === "chao") {
    for (let y = 0; y < lugar.d; y++) for (let x = 0; x < lugar.w; x++) {
      const p: Peca = { item: itemId, surface: "chao", x, y, rot: 0 };
      if (cabe(lugar, pecas, itens, p)) return p;
    }
    return null;
  }
  for (const surface of lugar.walls) {
    const comprimento = surface === "parede_fundo" ? lugar.w : lugar.d;
    for (const y of [4, 3, 5, 2, 6, 1, 0, 7]) for (let x = 0; x < comprimento; x++) {
      const p: Peca = { item: itemId, surface, x, y, rot: 0 };
      if (cabe(lugar, pecas, itens, p)) return p;
    }
  }
  return null;
}

/** Células do chão bloqueadas para andar (móveis; tapete não bloqueia). */
export function bloqueadas(pecas: Peca[], itens: Map<number, ItemGrade>): Set<string> {
  const s = new Set<string>();
  for (const p of pecas) {
    const i = itens.get(p.item);
    if (!i || i.placement !== "chao" || ehTapete(i) || p.surface === "sobre") continue;
    for (const c of celulas(p, i)) s.add(c);
  }
  return s;
}

/** Célula do chão em que cai um ponto local do móvel (metros, origem no centro da pegada), já com o giro da peça. */
export function celulaDoPonto(peca: Peca, item: ItemGrade, ponto: [number, number, number], celula = 0.5): { x: number; y: number } {
  const p = pegada(item, peca.rot);
  const ang = (peca.rot * Math.PI) / 2;
  const lx = ponto[0] * Math.cos(ang) + ponto[2] * Math.sin(ang);
  const lz = -ponto[0] * Math.sin(ang) + ponto[2] * Math.cos(ang);
  const cx = (peca.x + p.w / 2) * celula + lx;
  const cz = (peca.y + p.d / 2) * celula + lz;
  return { x: Math.floor(cx / celula), y: Math.floor(cz / celula) };
}
