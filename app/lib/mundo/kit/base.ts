// Montagem curta dos itens novos do Quarto Otaku. docs/plano-quarto-otaku-2.md.
import type { EpocaId } from "../epocas";
import type { ItemDoKit } from "../kit-moveis-v1";
import type { Ponto, Variante } from "../modelo";
import type { Receita } from "../voxel";
import { pintar, type Pintor } from "./pintor";

export type MovelNovo = ItemDoKit & { season?: EpocaId; weeklyOnly?: boolean };

export const W = "#f6f1ea", K = "#2a2230", G = "#9aa5b1", M = "#a8774c", ME = "#7c5334", OURO = "#ffd166", VERDE = "#4f9d5b", FOLHA = "#7ac74f", ROSA = "#f4a6c1", VERM = "#c2352b", LAR = "#ff8c42", AZUL = "#4fb3e8", CREME = "#f1e4d0";

/** "Nome #cor1 #cor2 #cor3" → variantes. */
export const cores = (...v: string[]): Variante[] => v.map((t) => {
  const [, nome, resto] = /^(.*?)\s+(#.*)$/.exec(t)!;
  const [cor1, cor2, cor3] = resto.split(/\s+/);
  return { nome, cor1, ...(cor2 ? { cor2 } : {}), ...(cor3 ? { cor3 } : {}) };
});

type Dados = {
  /** Células: largura, fundo e altura (na parede, a altura é em níveis de 0,25 m). */
  c: [number, number, number];
  preco: number;
  parede?: boolean;
  peq?: boolean;
  /** Tampo: altura (m) e células. */
  tampo?: number;
  celulas?: string;
  t?: number;
  tema?: string;
  epoca?: EpocaId;
  semana?: boolean;
  pontos?: Ponto[];
  rec?: Record<string, Receita>;
};

export const sentar = (x: number, y: number, z: number, r = 0): Ponto => ({ tipo: "sentar", p: [x, y, z], r });
export const deitar = (y: number, x = 0, z = 0.1): Ponto => ({ tipo: "deitar", p: [x, y, z], r: 0 });

/** Um móvel: o pincel começa no canto de trás à esquerda da pegada (na parede: rente à parede, z para a frente). */
export function movel(slug: string, name: string, category: string, d: Dados, variantes: Variante[], f: (p: Pintor) => void): MovelNovo {
  const [w, fundo, h] = d.c;
  return {
    slug, name, category, collection: d.tema ?? null, placement: d.parede ? "parede" : "chao", w, d: fundo, h, starter: false, price: d.preco,
    ...(d.tampo !== undefined ? { surfaceH: d.tampo } : {}), ...(d.celulas ? { surfaceCells: d.celulas } : {}), ...(d.peq ? { small: true } : {}),
    ...(d.epoca ? { season: d.epoca } : {}), ...(d.semana ? { weeklyOnly: true } : {}),
    model: { v: 1, partes: pintar({ id: slug, t: d.t ?? (d.peq ? 0.025 : 0.05), orig: [-w / 4, 0, d.parede ? 0 : -fundo / 4], rec: { [M]: "madeira", [ME]: "madeira", [G]: "metal", ...d.rec }, }, f), variantes, ...(d.pontos ? { pontos: d.pontos } : {}) },
  };
}
