// KIT ANTIGO CONGELADO (visual chibi arredondado), importado na produção até 2026-12-01. Serve para: (1) o "Atualizar kit
// para o visual novo" do catálogo comparar o model salvo com este texto; (2) o kit novo (kit-moveis.ts) reaproveitar daqui
// nome, categoria, coleção, preço, pegada, tampo e variantes, trocando partes e altura dos pontos. Não editar.
// docs/plano-quarto-visual-qg.md, fatia E.
import type { Modelo, Parte } from "./modelo";

export type ItemDoKit = {
  slug: string;
  name: string;
  category: string;
  collection: string | null;
  placement: "chao" | "parede";
  w: number;
  d: number;
  h: number;
  starter: boolean;
  price: number;
  model: Modelo;
  /** Tampo: altura (m) e células locais "i,j;i,j" (sem = todas). Entrega 4. */
  surfaceH?: number;
  surfaceCells?: string;
  /** Item pequeno: vai em cima de tampos. */
  small?: boolean;
};

type P = Parte;
const caixa = (p: P["p"], s: P["s"], c: string, rr: number, extra: Partial<P> = {}): P => ({ f: "caixa", p, s, c, rr, ...extra });
const esfera = (p: P["p"], s: P["s"], c: string, extra: Partial<P> = {}): P => ({ f: "esfera", p, s, c, ...extra });
const capsula = (p: P["p"], s: P["s"], c: string, extra: Partial<P> = {}): P => ({ f: "capsula", p, s, c, ...extra });
const cilindro = (p: P["p"], s: P["s"], c: string, rr = 0, extra: Partial<P> = {}): P => ({ f: "cilindro", p, s, c, rr, ...extra });
const cone = (p: P["p"], s: P["s"], c: string, extra: Partial<P> = {}): P => ({ f: "cone", p, s, c, ...extra });
const toro = (p: P["p"], s: P["s"], c: string, extra: Partial<P> = {}): P => ({ f: "toro", p, s, c, ...extra });
const forma = (d: P["d"], p: P["p"], s: P["s"], c: string, extra: Partial<P> = {}): P => ({ f: "forma", d, p, s, c, ...extra });
const perfil = (pts: [number, number][], p: P["p"], c: string, extra: Partial<P> = {}): P => ({ f: "perfil", pts, p, s: [1, 1, 1], c, ...extra });
const r2 = (n: number) => Math.round(n * 1000) / 1000;

const SEM = { sc: false as const };
const LUZ = { a: "luz" as const, sc: false as const };

/** Lombadas de mangá numa prateleira (largura útil, altura da prateleira). */
function lombadas(x0: number, x1: number, y: number, z: number, semente: number): P[] {
  const cores = ["#c2352b", "#2f5fd0", "#ffd166", "#7ac74f", "#f4a6c1", "#ff8c42", "#6a4fc4", "#00b8a9", "#ffffff", "#3a2a3a"];
  const out: P[] = [];
  let x = x0;
  let k = semente;
  while (x < x1 - 0.07) {
    const larg = 0.055 + ((k * 7) % 4) * 0.008;
    const alt = 0.3 + ((k * 5) % 3) * 0.03;
    out.push(caixa([r2(x + larg / 2), r2(y + alt / 2), z], [r2(larg - 0.006), alt, 0.28], cores[k % cores.length], 0.008, { sc: false }));
    x += larg;
    k++;
  }
  return out;
}

/** Figure chibi genérica (para a vitrine): corpo, cabeça, cabelo e um detalhe. */
function figura(x: number, y: number, z: number, roupa: string, cabelo: string, detalhe: P[]): P[] {
  return [
    cilindro([x, y + 0.01, z], [0.12, 0.02, 0.12], "#ffffff", 0.005, SEM),
    capsula([x, y + 0.08, z], [0.07, 0.12, 0.06], roupa),
    esfera([x, y + 0.19, z], [0.11, 0.1, 0.1], "#fcd5bf"),
    esfera([x, y + 0.215, z - 0.01], [0.12, 0.08, 0.11], cabelo),
    ...detalhe,
  ];
}

/** Pétalas em volta de um centro, deitadas no chão (giro em Z antes de deitar: r = [-90, 0, ângulo]). */
function petalas(n: number, raio: number, y: number, s: P["s"], c: string, giro = 0): P[] {
  const out: P[] = [];
  for (let i = 0; i < n; i++) {
    const ang = giro + (i * 360) / n;
    const a = (ang * Math.PI) / 180;
    out.push(forma("petala", [r2(-raio * Math.sin(a)), y, r2(-raio * Math.cos(a))], s, c, { r: [-90, 0, r2(ang)], sc: false }));
  }
  return out;
}

export const KIT_MOVEIS_V1: ItemDoKit[] = [
  {
    slug: "cama-onigiri", name: "Cama com edredom de onigiri", category: "cama", collection: "cafe", placement: "chao", w: 2, d: 4, h: 2, starter: true, price: 0,
    model: {
      v: 1,
      variantes: [{ nome: "Nori", cor1: "#2f3b2f", cor2: "#c89a6a" }, { nome: "Rosa", cor1: "#e75480", cor2: "#f4d4de" }, { nome: "Noite", cor1: "#2f5fd0", cor2: "#6b4a3a" }],
      pontos: [{ tipo: "deitar", p: [0, 0.55, 0.1], r: 0 }],
      partes: [
        caixa([0, 0.15, 0], [1, 0.3, 1.96], "cor2", 0.06),
        caixa([0, 0.45, -0.92], [1, 0.9, 0.12], "cor2", 0.06),
        caixa([0, 0.38, 0.02], [0.94, 0.18, 1.86], "#ffffff", 0.08),
        caixa([0, 0.52, -0.68], [0.62, 0.12, 0.32], "#fff7ef", 0.055),
        caixa([0, 0.5, 0.35], [0.98, 0.1, 1.2], "#ffffff", 0.045),
        forma("onigiri", [0, 0.56, 0.3], [0.5, 0.46, 0.04], "#ffffff", { r: [-90, 0, 0] }),
        caixa([0, 0.585, 0.44], [0.24, 0.02, 0.16], "cor1", 0.008, SEM),
        esfera([-0.08, 0.585, 0.24], [0.04, 0.01, 0.05], "#3a2a3a", SEM),
        esfera([0.08, 0.585, 0.24], [0.04, 0.01, 0.05], "#3a2a3a", SEM),
        esfera([-0.15, 0.585, 0.3], [0.05, 0.01, 0.04], "#f4a6c1", SEM),
        esfera([0.15, 0.585, 0.3], [0.05, 0.01, 0.04], "#f4a6c1", SEM),
      ],
    },
  },
  {
    slug: "futon", name: "Futon", category: "cama", collection: "escola", placement: "chao", w: 2, d: 4, h: 1, starter: true, price: 0,
    model: {
      v: 1,
      variantes: [{ nome: "Azul", cor1: "#4fb3e8", cor2: "#2f5fd0" }, { nome: "Vermelho", cor1: "#c2352b", cor2: "#7a1f1a" }, { nome: "Verde", cor1: "#7ac74f", cor2: "#2e8b57" }],
      pontos: [{ tipo: "deitar", p: [0, 0.2, 0.1], r: 0 }],
      partes: [
        caixa([0, 0.06, 0], [0.96, 0.12, 1.9], "#f6efe2", 0.05),
        caixa([0, 0.15, 0.3], [1, 0.07, 1.3], "cor1", 0.03),
        caixa([-0.25, 0.19, 0.3], [0.12, 0.01, 1.28], "cor2", 0.004, SEM),
        caixa([0.25, 0.19, 0.3], [0.12, 0.01, 1.28], "cor2", 0.004, SEM),
        caixa([0, 0.191, 0.05], [0.98, 0.01, 0.12], "cor2", 0.004, SEM),
        caixa([0, 0.191, 0.6], [0.98, 0.01, 0.12], "cor2", 0.004, SEM),
        caixa([0, 0.17, -0.7], [0.55, 0.1, 0.3], "#ffffff", 0.045),
      ],
    },
  },
  {
    slug: "kotatsu", name: "Kotatsu", category: "mesa", collection: "festival", placement: "chao", w: 2, d: 2, h: 2, starter: false, price: 450, surfaceH: 0.42,
    model: {
      v: 1,
      variantes: [{ nome: "Laranja", cor1: "#ff8c42", cor2: "#b07a54" }, { nome: "Vermelho", cor1: "#c2352b", cor2: "#8b5a2b" }, { nome: "Azul", cor1: "#4fb3e8", cor2: "#e8c9a0" }],
      pontos: [
        { tipo: "sentar", p: [0, 0.12, 0.66], r: 180 },
        { tipo: "sentar", p: [0, 0.12, -0.66], r: 0 },
        { tipo: "sentar", p: [0.66, 0.12, 0], r: -90 },
        { tipo: "sentar", p: [-0.66, 0.12, 0], r: 90 },
      ],
      partes: [
        caixa([0, 0.19, 0], [1, 0.34, 1], "cor1", 0.1),
        caixa([0, 0.39, 0], [0.92, 0.05, 0.92], "cor2", 0.02),
        perfil([[0, 0], [0.1, 0.01], [0.13, 0.06]], [0, 0.415, 0], "#ffffff"),
        esfera([-0.04, 0.48, 0.01], [0.075, 0.065, 0.075], "#ff8c42"),
        esfera([0.045, 0.48, 0.02], [0.075, 0.065, 0.075], "#ff8c42"),
        esfera([0, 0.52, -0.03], [0.075, 0.065, 0.075], "#ff8c42"),
        esfera([0.005, 0.56, -0.03], [0.03, 0.012, 0.02], "#7ac74f", SEM),
      ],
    },
  },
  {
    slug: "escrivaninha-estudos", name: "Escrivaninha de estudos", category: "mesa", collection: "escola", placement: "chao", w: 3, d: 2, h: 2, starter: true, price: 0, surfaceH: 0.76, surfaceCells: "0,1;1,1;2,0;2,1",
    model: {
      v: 1,
      variantes: [{ nome: "Bétula", cor1: "#e8c9a0", cor2: "#f4a6c1" }, { nome: "Branca", cor1: "#f6f1ea", cor2: "#4fb3e8" }, { nome: "Nogueira", cor1: "#8b5a2b", cor2: "#ffd166" }],
      pontos: [{ tipo: "usar", p: [-0.2, 0, 0.6], r: 180 }],
      partes: [
        caixa([0, 0.73, -0.05], [1.44, 0.05, 0.8], "cor1", 0.02),
        caixa([0.5, 0.355, -0.05], [0.4, 0.7, 0.74], "cor1", 0.04),
        caixa([0.5, 0.55, 0.33], [0.34, 0.18, 0.03], "cor2", 0.012),
        caixa([0.5, 0.3, 0.33], [0.34, 0.18, 0.03], "cor2", 0.012),
        capsula([0.5, 0.55, 0.355], [0.02, 0.1, 0.02], "#3a2a3a", { r: [0, 0, 90], sc: false }),
        capsula([0.5, 0.3, 0.355], [0.02, 0.1, 0.02], "#3a2a3a", { r: [0, 0, 90], sc: false }),
        caixa([-0.66, 0.355, -0.05], [0.06, 0.7, 0.74], "cor1", 0.025),
        caixa([-0.4, 0.775, -0.2], [0.2, 0.04, 0.28], "#c2352b", 0.008),
        caixa([-0.39, 0.815, -0.2], [0.2, 0.04, 0.28], "#ffd166", 0.008, { r: [0, 8, 0] }),
        caixa([-0.41, 0.855, -0.21], [0.2, 0.04, 0.28], "#2f5fd0", 0.008, { r: [0, -6, 0] }),
        cilindro([-0.1, 0.815, -0.3], [0.08, 0.12, 0.08], "cor2", 0.01),
        capsula([-0.11, 0.9, -0.3], [0.015, 0.16, 0.015], "#ffd166", { r: [0, 0, 8], sc: false }),
        capsula([-0.09, 0.9, -0.31], [0.015, 0.16, 0.015], "#4fb3e8", { r: [0, 0, -10], sc: false }),
        caixa([0.15, 0.76, 0.05], [0.34, 0.01, 0.24], "#ffffff", 0.004, SEM),
      ],
    },
  },
  {
    slug: "cadeira-gamer-orelhinhas", name: "Cadeira gamer de orelhinhas", category: "cadeira", collection: "idol", placement: "chao", w: 1, d: 1, h: 3, starter: true, price: 0,
    model: {
      v: 1,
      variantes: [{ nome: "Rosa", cor1: "#f4a6c1", cor2: "#ffffff" }, { nome: "Preta", cor1: "#3a2a3a", cor2: "#ff6f91" }, { nome: "Azul", cor1: "#4fb3e8", cor2: "#fff1a8" }],
      pontos: [{ tipo: "sentar", p: [0, 0.45, 0.05], r: 0 }],
      partes: [
        cilindro([0, 0.04, 0], [0.44, 0.05, 0.44], "#3a2a3a", 0.02),
        cilindro([0, 0.21, 0], [0.06, 0.3, 0.06], "#9aa5b1", 0, { a: "metal" }),
        caixa([0, 0.4, 0.02], [0.44, 0.1, 0.42], "cor1", 0.045),
        caixa([0, 0.78, -0.17], [0.42, 0.66, 0.1], "cor1", 0.045, { r: [-8, 0, 0] }),
        caixa([0, 0.8, -0.115], [0.14, 0.5, 0.02], "cor2", 0.008, { r: [-8, 0, 0], sc: false }),
        cone([-0.13, 1.16, -0.21], [0.13, 0.16, 0.07], "cor1", { r: [-8, 0, 14] }),
        cone([0.13, 1.16, -0.21], [0.13, 0.16, 0.07], "cor1", { r: [-8, 0, -14] }),
        cone([-0.128, 1.15, -0.17], [0.07, 0.09, 0.02], "cor2", { r: [-8, 0, 14], sc: false }),
        cone([0.128, 1.15, -0.17], [0.07, 0.09, 0.02], "cor2", { r: [-8, 0, -14], sc: false }),
        capsula([-0.225, 0.53, 0.02], [0.05, 0.3, 0.05], "cor1", { r: [90, 0, 0] }),
        capsula([0.225, 0.53, 0.02], [0.05, 0.3, 0.05], "cor1", { r: [90, 0, 0] }),
      ],
    },
  },
  {
    slug: "mesa-centro-ramen", name: "Mesa de centro com ramen", category: "mesa", collection: "cafe", placement: "chao", w: 2, d: 1, h: 1, starter: false, price: 250, surfaceH: 0.33, surfaceCells: "1,0",
    model: {
      v: 1,
      variantes: [{ nome: "Madeira", cor1: "#b07a54", cor2: "#c2352b" }, { nome: "Branca", cor1: "#f6f1ea", cor2: "#2f5fd0" }, { nome: "Preta", cor1: "#3a2a3a", cor2: "#ffd166" }],
      partes: [
        caixa([0, 0.3, 0], [0.96, 0.06, 0.46], "cor1", 0.025),
        cilindro([-0.4, 0.14, -0.16], [0.06, 0.27, 0.06], "cor1", 0.02),
        cilindro([0.4, 0.14, -0.16], [0.06, 0.27, 0.06], "cor1", 0.02),
        cilindro([-0.4, 0.14, 0.16], [0.06, 0.27, 0.06], "cor1", 0.02),
        cilindro([0.4, 0.14, 0.16], [0.06, 0.27, 0.06], "cor1", 0.02),
        perfil([[0, 0], [0.06, 0.005], [0.1, 0.04], [0.12, 0.1]], [0, 0.33, 0], "cor2"),
        cilindro([0, 0.42, 0], [0.22, 0.01, 0.22], "#f2c48d", 0, SEM),
        esfera([0.04, 0.43, 0.03], [0.06, 0.02, 0.05], "#ffffff", SEM),
        esfera([0.04, 0.437, 0.03], [0.03, 0.01, 0.025], "#ffb300", SEM),
        cilindro([-0.045, 0.428, -0.02], [0.05, 0.01, 0.05], "#ffffff", 0, SEM),
        esfera([-0.045, 0.434, -0.02], [0.02, 0.006, 0.02], "#f4a6c1", SEM),
        capsula([0.04, 0.45, 0], [0.012, 0.2, 0.012], "#e8c9a0", { r: [0, 20, 80], sc: false }),
        capsula([0.04, 0.45, 0.025], [0.012, 0.2, 0.012], "#e8c9a0", { r: [0, 14, 80], sc: false }),
        cilindro([-0.32, 0.385, 0.05], [0.08, 0.11, 0.08], "#8ecae6", 0.01, { a: "vidro" }),
      ],
    },
  },
  {
    slug: "sofa-nuvem", name: "Sofá de nuvem", category: "sofa", collection: "magia", placement: "chao", w: 4, d: 2, h: 2, starter: true, price: 0,
    model: {
      v: 1,
      variantes: [{ nome: "Céu", cor1: "#ffffff", cor2: "#8ecae6", cor3: "#f4a6c1" }, { nome: "Pôr do sol", cor1: "#ffd6c9", cor2: "#ff8c42", cor3: "#b388eb" }, { nome: "Noite", cor1: "#b388eb", cor2: "#2f5fd0", cor3: "#fff1a8" }],
      pontos: [{ tipo: "sentar", p: [-0.45, 0.36, 0.1], r: 0 }, { tipo: "sentar", p: [0.45, 0.36, 0.1], r: 0 }],
      partes: [
        forma("nuvem", [0, 0.18, 0.05], [1.9, 0.85, 0.34], "cor1", { r: [-90, 0, 0] }),
        forma("nuvem", [0, 0.56, -0.36], [1.9, 0.62, 0.22], "cor1"),
        esfera([-0.6, 0.45, -0.13], [0.3, 0.26, 0.14], "cor2"),
        esfera([0.6, 0.45, -0.13], [0.3, 0.26, 0.14], "cor3"),
        forma("estrela", [0, 0.48, -0.17], [0.26, 0.26, 0.08], "#ffd166"),
      ],
    },
  },
  {
    slug: "pufe-slime", name: "Pufe de slime", category: "sofa", collection: "magia", placement: "chao", w: 1, d: 1, h: 1, starter: false, price: 180,
    model: {
      v: 1,
      variantes: [{ nome: "Azul", cor1: "#4fb3e8" }, { nome: "Rosa", cor1: "#f4a6c1" }, { nome: "Verde", cor1: "#7ac74f" }],
      pontos: [{ tipo: "sentar", p: [0, 0.32, 0], r: 0 }],
      partes: [
        esfera([0, 0.2, 0], [0.46, 0.38, 0.46], "cor1", { a: "brilho" }),
        esfera([-0.08, 0.27, 0.2], [0.06, 0.08, 0.03], "#3a2a3a", SEM),
        esfera([0.08, 0.27, 0.2], [0.06, 0.08, 0.03], "#3a2a3a", SEM),
        esfera([0.1, 0.33, 0.14], [0.07, 0.05, 0.03], "#ffffff", LUZ),
      ],
    },
  },
  {
    slug: "zabuton", name: "Zabuton", category: "sofa", collection: "festival", placement: "chao", w: 1, d: 1, h: 1, starter: false, price: 80,
    model: {
      v: 1,
      variantes: [{ nome: "Vermelho", cor1: "#c2352b", cor2: "#ffd166" }, { nome: "Índigo", cor1: "#2f3e7a", cor2: "#f6efe2" }, { nome: "Rosa", cor1: "#f4a6c1", cor2: "#ffffff" }],
      pontos: [{ tipo: "sentar", p: [0, 0.1, 0], r: 0 }],
      partes: [
        caixa([0, 0.05, 0], [0.46, 0.1, 0.46], "cor1", 0.045),
        esfera([-0.215, 0.08, -0.215], [0.05, 0.05, 0.05], "cor2"),
        esfera([0.215, 0.08, -0.215], [0.05, 0.05, 0.05], "cor2"),
        esfera([-0.215, 0.08, 0.215], [0.05, 0.05, 0.05], "cor2"),
        esfera([0.215, 0.08, 0.215], [0.05, 0.05, 0.05], "cor2"),
        cilindro([0, 0.1, 0], [0.06, 0.02, 0.06], "cor2", 0, SEM),
      ],
    },
  },
  {
    slug: "estante-mangas", name: "Estante de mangás", category: "estante", collection: "escola", placement: "chao", w: 3, d: 1, h: 4, starter: true, price: 0, surfaceH: 1.6,
    model: {
      v: 1,
      variantes: [{ nome: "Natural", cor1: "#e8c9a0", cor2: "#d9b48a" }, { nome: "Branca", cor1: "#f6f1ea", cor2: "#fbe3ea" }, { nome: "Escura", cor1: "#5a3b2a", cor2: "#3f2a3a" }],
      partes: [
        caixa([-0.7, 0.8, 0], [0.06, 1.6, 0.42], "cor1", 0.025),
        caixa([0.7, 0.8, 0], [0.06, 1.6, 0.42], "cor1", 0.025),
        caixa([0, 1.575, 0], [1.46, 0.05, 0.44], "cor1", 0.02),
        caixa([0, 0.04, 0], [1.46, 0.08, 0.44], "cor1", 0.025),
        caixa([0, 0.55, 0], [1.36, 0.04, 0.4], "cor1", 0.012),
        caixa([0, 1.05, 0], [1.36, 0.04, 0.4], "cor1", 0.012),
        caixa([0, 0.8, -0.19], [1.36, 1.5, 0.03], "cor2", 0.01, SEM),
        ...lombadas(-0.66, 0.66, 0.08, 0.02, 0),
        ...lombadas(-0.66, 0.4, 0.57, 0.02, 3),
        esfera([0.53, 0.66, 0.02], [0.14, 0.18, 0.14], "#ffffff"),
        esfera([0.53, 0.78, 0.02], [0.13, 0.11, 0.12], "#ffffff"),
        ...lombadas(-0.66, 0.66, 1.07, 0.02, 6),
      ],
    },
  },
  {
    slug: "vitrine-figures", name: "Vitrine de figures", category: "colecao", collection: "mecha", placement: "chao", w: 2, d: 1, h: 4, starter: false, price: 600,
    model: {
      v: 1,
      variantes: [{ nome: "Branca", cor1: "#ffffff" }, { nome: "Preta", cor1: "#3a2a3a" }, { nome: "Rosa", cor1: "#f4a6c1" }],
      partes: [
        caixa([0, 0.1, 0], [0.94, 0.2, 0.44], "cor1", 0.04),
        caixa([0, 1.72, 0], [0.94, 0.1, 0.44], "cor1", 0.04),
        caixa([-0.445, 0.96, 0], [0.04, 1.44, 0.42], "cor1", 0.015),
        caixa([0.445, 0.96, 0], [0.04, 1.44, 0.42], "cor1", 0.015),
        caixa([0, 0.96, 0.2], [0.86, 1.44, 0.01], "#dbeafe", 0.004, { a: "vidro", sc: false }),
        caixa([0, 0.7, 0], [0.86, 0.02, 0.38], "#ffffff", 0.005, { a: "vidro", sc: false }),
        caixa([0, 1.2, 0], [0.86, 0.02, 0.38], "#ffffff", 0.005, { a: "vidro", sc: false }),
        caixa([0, 1.66, 0], [0.8, 0.02, 0.3], "#fff3c4", 0.005, LUZ),
        ...figura(-0.2, 0.2, 0, "#3a3a5a", "#2b2b2b", [caixa([-0.2, 0.425, -0.01], [0.12, 0.025, 0.11], "#c2352b", 0.01, SEM)]),
        ...figura(0.2, 0.2, 0, "#c2352b", "#ffd166", []),
        ...figura(0, 0.71, 0, "#6a4fc4", "#b388eb", [cone([0, 0.99, -0.01], [0.13, 0.16, 0.13], "#6a4fc4", { r: [0, 0, 8] })]),
        ...figura(-0.2, 1.21, 0, "#ff8c42", "#4fb3e8", [esfera([-0.2, 1.42, 0.035], [0.1, 0.03, 0.04], "#8ecae6", { a: "vidro", sc: false })]),
        ...figura(0.2, 1.21, 0, "#ffffff", "#f4a6c1", [esfera([0.2, 1.43, -0.04], [0.06, 0.06, 0.06], "#f4a6c1")]),
      ],
    },
  },
  {
    slug: "gashapon", name: "Máquina de gashapon", category: "colecao", collection: "festival", placement: "chao", w: 1, d: 1, h: 3, starter: false, price: 380,
    model: {
      v: 1,
      variantes: [{ nome: "Vermelha", cor1: "#c2352b", cor2: "#ffd166" }, { nome: "Azul", cor1: "#2f5fd0", cor2: "#ffffff" }, { nome: "Rosa", cor1: "#ff6f91", cor2: "#fff1a8" }],
      partes: [
        caixa([0, 0.35, 0], [0.42, 0.7, 0.4], "cor1", 0.06),
        caixa([0, 0.2, 0.2], [0.16, 0.12, 0.02], "#3a2a3a", 0.008, SEM),
        cilindro([0, 0.48, 0.205], [0.12, 0.03, 0.12], "cor2", 0.01, { r: [90, 0, 0] }),
        capsula([0, 0.48, 0.225], [0.025, 0.1, 0.025], "#3a2a3a", { r: [0, 0, 90], sc: false }),
        esfera([0, 0.92, 0], [0.42, 0.42, 0.42], "#dbeafe", { a: "vidro", sc: false }),
        esfera([-0.08, 0.8, 0.05], [0.09, 0.09, 0.09], "#ff6f91", SEM),
        esfera([0.07, 0.79, -0.04], [0.09, 0.09, 0.09], "#4fb3e8", SEM),
        esfera([0.02, 0.8, 0.09], [0.09, 0.09, 0.09], "#ffd166", SEM),
        esfera([-0.05, 0.87, -0.07], [0.09, 0.09, 0.09], "#7ac74f", SEM),
        esfera([0.09, 0.88, 0.05], [0.09, 0.09, 0.09], "#b388eb", SEM),
        esfera([-0.1, 0.9, 0.06], [0.09, 0.09, 0.09], "#ff8c42", SEM),
        cilindro([0, 0.7, 0], [0.34, 0.04, 0.34], "cor2", 0.015),
        cilindro([0, 1.14, 0], [0.2, 0.06, 0.2], "cor2", 0.02),
      ],
    },
  },
  {
    slug: "maquete-robo", name: "Maquete de robô gigante", category: "colecao", collection: "mecha", placement: "chao", w: 1, d: 1, h: 2, starter: false, price: 520,
    model: {
      v: 1,
      variantes: [{ nome: "Herói", cor1: "#f6f1ea", cor2: "#2f5fd0" }, { nome: "Rival", cor1: "#c2352b", cor2: "#3a2a3a" }, { nome: "Floresta", cor1: "#7ac74f", cor2: "#f6f1ea" }],
      partes: [
        cilindro([0, 0.05, 0], [0.42, 0.1, 0.42], "#3a2a3a", 0.02),
        caixa([-0.07, 0.22, 0], [0.09, 0.24, 0.1], "cor1", 0.03),
        caixa([0.07, 0.22, 0], [0.09, 0.24, 0.1], "cor1", 0.03),
        caixa([-0.07, 0.125, 0.03], [0.11, 0.05, 0.16], "cor2", 0.02),
        caixa([0.07, 0.125, 0.03], [0.11, 0.05, 0.16], "cor2", 0.02),
        caixa([0, 0.43, 0], [0.26, 0.2, 0.16], "cor1", 0.05),
        caixa([0, 0.45, 0.08], [0.16, 0.1, 0.02], "cor2", 0.01),
        esfera([0, 0.45, 0.095], [0.05, 0.05, 0.02], "#4fb3e8", LUZ),
        esfera([-0.17, 0.5, 0], [0.1, 0.1, 0.1], "cor2"),
        esfera([0.17, 0.5, 0], [0.1, 0.1, 0.1], "cor2"),
        capsula([-0.19, 0.38, 0], [0.06, 0.18, 0.06], "cor1"),
        capsula([0.19, 0.38, 0.03], [0.06, 0.18, 0.06], "cor1", { r: [-30, 0, 0] }),
        caixa([0, 0.6, 0], [0.14, 0.12, 0.12], "cor1", 0.04),
        caixa([0, 0.61, 0.06], [0.1, 0.03, 0.01], "#ff5a4f", 0.004, LUZ),
        cone([-0.05, 0.7, 0.03], [0.03, 0.1, 0.03], "#ffd166", { r: [0, 0, 30] }),
        cone([0.05, 0.7, 0.03], [0.03, 0.1, 0.03], "#ffd166", { r: [0, 0, -30] }),
      ],
    },
  },
  {
    slug: "tv-tubo-retro", name: "TV de tubo retrô", category: "eletronico", collection: "escola", placement: "chao", w: 2, d: 1, h: 2, starter: true, price: 0,
    model: {
      v: 1,
      variantes: [{ nome: "Creme", cor1: "#f1e4d0", cor2: "#b07a54" }, { nome: "Vermelha", cor1: "#c2352b", cor2: "#3a2a3a" }, { nome: "Lilás", cor1: "#b388eb", cor2: "#f6f1ea" }],
      pontos: [{ tipo: "usar", p: [0, 0, 0.75], r: 180 }],
      partes: [
        caixa([0, 0.17, 0], [0.96, 0.34, 0.44], "cor2", 0.04),
        caixa([-0.28, 0.375, 0.05], [0.3, 0.07, 0.22], "#9aa5b1", 0.03),
        esfera([-0.34, 0.415, 0.12], [0.04, 0.02, 0.04], "#c2352b", SEM),
        caixa([0.12, 0.62, -0.02], [0.6, 0.5, 0.4], "cor1", 0.1),
        caixa([0.1, 0.64, 0.18], [0.44, 0.36, 0.02], "#8ecae6", 0.06, LUZ),
        cilindro([0.375, 0.6, 0.185], [0.04, 0.02, 0.04], "#3a2a3a", 0, { r: [90, 0, 0], sc: false }),
        cilindro([0.375, 0.5, 0.185], [0.04, 0.02, 0.04], "#3a2a3a", 0, { r: [90, 0, 0], sc: false }),
        capsula([0.05, 0.92, -0.05], [0.015, 0.22, 0.015], "#3a2a3a", { r: [0, 0, 25], sc: false }),
        capsula([0.19, 0.92, -0.05], [0.015, 0.22, 0.015], "#3a2a3a", { r: [0, 0, -25], sc: false }),
      ],
    },
  },
  {
    slug: "pc-led", name: "Setup de PC com LED", category: "eletronico", collection: "idol", placement: "chao", w: 1, d: 1, h: 2, starter: false, price: 700,
    model: {
      v: 1,
      variantes: [{ nome: "Rosa", cor1: "#ffffff", cor2: "#ff6f91" }, { nome: "Ciano", cor1: "#3a2a3a", cor2: "#00b8a9" }, { nome: "Roxo", cor1: "#2b2147", cor2: "#b388eb" }],
      partes: [
        caixa([0, 0.3, 0], [0.24, 0.48, 0.42], "cor1", 0.04),
        caixa([0.122, 0.3, 0], [0.01, 0.38, 0.32], "#2b2147", 0.004, { a: "vidro", sc: false }),
        toro([0.132, 0.4, 0.05], [0.12, 0.12, 0.025], "cor2", { r: [0, 90, 0], ...LUZ }),
        toro([0.132, 0.22, 0.05], [0.12, 0.12, 0.025], "cor2", { r: [0, 90, 0], ...LUZ }),
        caixa([0, 0.3, 0.213], [0.03, 0.4, 0.01], "cor2", 0.004, LUZ),
        cilindro([-0.08, 0.03, -0.15], [0.04, 0.06, 0.04], "#3a2a3a", 0, SEM),
        cilindro([0.08, 0.03, -0.15], [0.04, 0.06, 0.04], "#3a2a3a", 0, SEM),
        cilindro([-0.08, 0.03, 0.15], [0.04, 0.06, 0.04], "#3a2a3a", 0, SEM),
        cilindro([0.08, 0.03, 0.15], [0.04, 0.06, 0.04], "#3a2a3a", 0, SEM),
        toro([0, 0.6, 0], [0.2, 0.2, 0.04], "cor2", { r: [0, 0, 0] }),
        esfera([-0.1, 0.6, 0], [0.08, 0.1, 0.08], "cor1"),
        esfera([0.1, 0.6, 0], [0.08, 0.1, 0.08], "cor1"),
        cone([-0.1, 0.7, 0], [0.05, 0.06, 0.03], "cor2", { r: [0, 0, 15] }),
        cone([0.1, 0.7, 0], [0.05, 0.06, 0.03], "cor2", { r: [0, 0, -15] }),
      ],
    },
  },
  {
    slug: "tapete-sakura", name: "Tapete de sakura", category: "tapete", collection: "festival", placement: "chao", w: 4, d: 4, h: 1, starter: true, price: 0,
    model: {
      v: 1,
      variantes: [{ nome: "Sakura", cor1: "#fbe3ea", cor2: "#f4a6c1", cor3: "#ffd166" }, { nome: "Primavera", cor1: "#e0f2e9", cor2: "#7ac74f", cor3: "#fff1a8" }, { nome: "Noite", cor1: "#2b2147", cor2: "#b388eb", cor3: "#ffd166" }],
      partes: [
        cilindro([0, 0.012, 0], [1.9, 0.024, 1.9], "cor1", 0.01),
        ...petalas(5, 0.42, 0.03, [0.5, 0.72, 0.012], "cor2"),
        ...petalas(5, 0.78, 0.03, [0.18, 0.26, 0.012], "cor2", 36),
        cilindro([0, 0.032, 0], [0.22, 0.016, 0.22], "cor3", 0, SEM),
      ],
    },
  },
  {
    slug: "tapete-controle", name: "Tapete de controle de videogame", category: "tapete", collection: "escola", placement: "chao", w: 4, d: 3, h: 1, starter: false, price: 220,
    model: {
      v: 1,
      variantes: [{ nome: "Cinza", cor1: "#c0c0c0", cor2: "#3a2a3a" }, { nome: "Preto", cor1: "#3a2a3a", cor2: "#9aa5b1" }, { nome: "Rosa", cor1: "#f4a6c1", cor2: "#ffffff" }],
      partes: [
        caixa([0, 0.015, -0.05], [1.3, 0.03, 0.9], "cor1", 0.015),
        esfera([-0.68, 0.015, 0.15], [0.62, 0.03, 0.95], "cor1"),
        esfera([0.68, 0.015, 0.15], [0.62, 0.03, 0.95], "cor1"),
        caixa([-0.6, 0.034, -0.02], [0.3, 0.01, 0.1], "cor2", 0.004, SEM),
        caixa([-0.6, 0.034, -0.02], [0.1, 0.01, 0.3], "cor2", 0.004, SEM),
        cilindro([0.6, 0.034, -0.14], [0.1, 0.012, 0.1], "#ff5a4f", 0, SEM),
        cilindro([0.72, 0.034, -0.02], [0.1, 0.012, 0.1], "#4fb3e8", 0, SEM),
        cilindro([0.6, 0.034, 0.1], [0.1, 0.012, 0.1], "#7ac74f", 0, SEM),
        cilindro([0.48, 0.034, -0.02], [0.1, 0.012, 0.1], "#ffd166", 0, SEM),
        capsula([-0.12, 0.034, 0.05], [0.04, 0.12, 0.01], "cor2", { r: [-90, 0, 90], sc: false }),
        capsula([0.12, 0.034, 0.05], [0.04, 0.12, 0.01], "cor2", { r: [-90, 0, 90], sc: false }),
      ],
    },
  },
  {
    slug: "luminaria-lua", name: "Luminária de lua", category: "luz", collection: "magia", placement: "chao", w: 1, d: 1, h: 3, starter: true, price: 0,
    model: {
      v: 1,
      variantes: [{ nome: "Dourada", cor1: "#d9a066" }, { nome: "Branca", cor1: "#ffffff" }, { nome: "Lilás", cor1: "#b388eb" }],
      partes: [
        cilindro([0, 0.03, 0], [0.26, 0.06, 0.26], "cor1", 0.02),
        cilindro([0, 0.48, -0.02], [0.03, 0.86, 0.03], "cor1", 0.01),
        forma("lua", [0, 1.04, 0], [0.42, 0.42, 0.1], "#fff3c4", { a: "luz" }),
        forma("estrela", [0.15, 1.21, 0.02], [0.1, 0.1, 0.03], "#ffd166", LUZ),
        forma("estrela", [-0.13, 0.86, 0.02], [0.07, 0.07, 0.03], "#ffd166", LUZ),
      ],
    },
  },
  {
    slug: "lanterna-chochin", name: "Lanterna chōchin", category: "luz", collection: "festival", placement: "chao", w: 1, d: 1, h: 3, starter: false, price: 160,
    model: {
      v: 1,
      variantes: [{ nome: "Vermelha", cor1: "#ff5a4f" }, { nome: "Branca", cor1: "#fff3e0" }, { nome: "Laranja", cor1: "#ff8c42" }],
      partes: [
        cilindro([0, 0.03, 0], [0.3, 0.06, 0.3], "#3a2a3a", 0.02),
        cilindro([0, 0.32, 0], [0.05, 0.56, 0.05], "#5a3b2a", 0.015),
        cilindro([0, 0.6, 0], [0.2, 0.04, 0.2], "#3a2a3a", 0.015),
        perfil([[0.1, 0], [0.17, 0.08], [0.2, 0.2], [0.17, 0.33], [0.1, 0.4]], [0, 0.61, 0], "cor1", { a: "luz" }),
        toro([0, 0.71, 0], [0.37, 0.37, 0.02], "#3a2a3a", { r: [90, 0, 0], sc: false }),
        toro([0, 0.91, 0], [0.37, 0.37, 0.02], "#3a2a3a", { r: [90, 0, 0], sc: false }),
        cilindro([0, 1.03, 0], [0.2, 0.04, 0.2], "#3a2a3a", 0.015),
        toro([0, 1.1, 0], [0.08, 0.08, 0.02], "#3a2a3a", { sc: false }),
      ],
    },
  },
  {
    slug: "bonsai", name: "Bonsai", category: "planta", collection: "festival", placement: "chao", w: 1, d: 1, h: 2, starter: false, price: 140, small: true,
    model: {
      v: 1,
      variantes: [{ nome: "Azul", cor1: "#2f5fd0", cor2: "#2e8b57" }, { nome: "Terracota", cor1: "#b07a54", cor2: "#7ac74f" }, { nome: "Outono", cor1: "#3a2a3a", cor2: "#ff8c42" }],
      partes: [
        caixa([0, 0.07, 0], [0.4, 0.14, 0.28], "cor1", 0.03),
        caixa([0, 0.145, 0], [0.36, 0.02, 0.24], "#5a3b2a", 0.008, SEM),
        capsula([-0.02, 0.25, 0], [0.06, 0.22, 0.06], "#8b5a2b", { r: [0, 0, -20] }),
        capsula([0.06, 0.33, 0], [0.04, 0.18, 0.04], "#8b5a2b", { r: [0, 0, 50] }),
        esfera([-0.07, 0.42, 0], [0.22, 0.14, 0.2], "cor2"),
        esfera([0.12, 0.39, 0.02], [0.18, 0.12, 0.16], "cor2"),
        esfera([0.02, 0.5, -0.02], [0.16, 0.1, 0.14], "cor2"),
      ],
    },
  },
  {
    slug: "sakura-vaso", name: "Árvore de sakura em vaso", category: "planta", collection: "festival", placement: "chao", w: 1, d: 1, h: 4, starter: true, price: 0,
    model: {
      v: 1,
      variantes: [{ nome: "Rosa", cor1: "#f6f1ea", cor2: "#f4a6c1", cor3: "#fbe3ea" }, { nome: "Branca", cor1: "#2b2147", cor2: "#ffffff", cor3: "#fbe3ea" }, { nome: "Intensa", cor1: "#b07a54", cor2: "#e75480", cor3: "#ff6f91" }],
      partes: [
        perfil([[0, 0], [0.13, 0], [0.17, 0.3], [0.18, 0.32]], [0, 0, 0], "cor1"),
        cilindro([0, 0.31, 0], [0.32, 0.02, 0.32], "#5a3b2a", 0, SEM),
        capsula([0, 0.62, 0], [0.08, 0.66, 0.08], "#6b432b"),
        capsula([0.09, 1.0, 0], [0.04, 0.3, 0.04], "#6b432b", { r: [0, 0, -40] }),
        capsula([-0.08, 1.05, 0.03], [0.04, 0.28, 0.04], "#6b432b", { r: [20, 0, 40] }),
        esfera([0, 1.22, 0], [0.56, 0.44, 0.52], "cor2"),
        esfera([-0.13, 1.08, 0.12], [0.3, 0.26, 0.3], "cor3"),
        esfera([0.13, 1.1, -0.1], [0.3, 0.26, 0.3], "cor2"),
        esfera([0.06, 1.42, 0.08], [0.3, 0.24, 0.28], "cor3"),
        esfera([-0.1, 1.38, -0.12], [0.28, 0.22, 0.26], "cor2"),
        forma("petala", [0.16, 0.012, 0.16], [0.05, 0.07, 0.008], "cor2", { r: [-90, 0, 30], sc: false }),
        forma("petala", [-0.18, 0.012, 0.1], [0.05, 0.07, 0.008], "cor2", { r: [-90, 0, -70], sc: false }),
      ],
    },
  },
  {
    slug: "maneki-neko", name: "Maneki-neko", category: "decoracao", collection: "cafe", placement: "chao", w: 1, d: 1, h: 1, starter: false, price: 120, small: true,
    model: {
      v: 1,
      variantes: [{ nome: "Branco", cor1: "#ffffff", cor2: "#c2352b" }, { nome: "Dourado", cor1: "#ffd166", cor2: "#c2352b" }, { nome: "Preto", cor1: "#3a2a3a", cor2: "#ff6f91" }],
      partes: [
        esfera([0, 0.13, 0], [0.24, 0.24, 0.2], "cor1"),
        esfera([0, 0.3, 0.01], [0.22, 0.18, 0.18], "cor1"),
        cone([-0.065, 0.4, 0], [0.06, 0.07, 0.04], "cor1", { r: [0, 0, 12] }),
        cone([0.065, 0.4, 0], [0.06, 0.07, 0.04], "cor1", { r: [0, 0, -12] }),
        capsula([-0.045, 0.31, 0.095], [0.012, 0.04, 0.01], "#3a2a3a", { r: [0, 0, 90], sc: false }),
        capsula([0.045, 0.31, 0.095], [0.012, 0.04, 0.01], "#3a2a3a", { r: [0, 0, 90], sc: false }),
        esfera([0, 0.285, 0.1], [0.025, 0.018, 0.01], "#f4a6c1", SEM),
        toro([0, 0.22, 0], [0.18, 0.18, 0.03], "cor2", { r: [90, 0, 0], sc: false }),
        esfera([0, 0.205, 0.1], [0.04, 0.04, 0.04], "#ffd166", { a: "metal" }),
        capsula([0.11, 0.33, 0.04], [0.06, 0.14, 0.06], "cor1", { r: [0, 0, -15] }),
        esfera([-0.03, 0.13, 0.105], [0.08, 0.11, 0.02], "#ffd166", { a: "metal" }),
      ],
    },
  },
  {
    slug: "poster-anime", name: "Pôster de anime", category: "poster", collection: null, placement: "parede", w: 2, d: 1, h: 6, starter: true, price: 0,
    model: {
      v: 1,
      variantes: [{ nome: "Preta", cor1: "#3a2a3a", cor2: "#f4a6c1" }, { nome: "Branca", cor1: "#ffffff", cor2: "#8ecae6" }, { nome: "Rosa", cor1: "#f4a6c1", cor2: "#fff1a8" }],
      partes: [
        caixa([0, 0.75, 0.02], [0.8, 1.1, 0.04], "cor1", 0.02),
        { f: "plano", p: [0, 0.75, 0.042], s: [0.68, 0.98, 0.01], c: "cor2", img: true, sc: false },
      ],
    },
  },
  {
    slug: "janela-noren", name: "Janela com noren e vista da cidade", category: "parede", collection: "cafe", placement: "parede", w: 3, d: 1, h: 6, starter: true, price: 0,
    model: {
      v: 1,
      variantes: [{ nome: "Índigo", cor1: "#2f3e7a", cor2: "#ffffff" }, { nome: "Vermelho", cor1: "#c2352b", cor2: "#f1e4d0" }, { nome: "Verde", cor1: "#2e8b57", cor2: "#b07a54" }],
      partes: [
        caixa([0, 0.8, 0.02], [1.22, 1.0, 0.02], "#ffb38a", 0.008, LUZ),
        caixa([0, 1.12, 0.032], [1.2, 0.34, 0.01], "#c9798a", 0.005, LUZ),
        esfera([0.28, 0.66, 0.035], [0.2, 0.2, 0.01], "#fff3c4", LUZ),
        caixa([-0.42, 0.45, 0.042], [0.2, 0.3, 0.01], "#4a2f5e", 0.01, SEM),
        caixa([-0.22, 0.49, 0.042], [0.16, 0.38, 0.01], "#4a2f5e", 0.01, SEM),
        caixa([0.02, 0.43, 0.042], [0.22, 0.26, 0.01], "#4a2f5e", 0.01, SEM),
        caixa([0.3, 0.47, 0.042], [0.14, 0.34, 0.01], "#4a2f5e", 0.01, SEM),
        caixa([0.47, 0.41, 0.042], [0.18, 0.22, 0.01], "#4a2f5e", 0.01, SEM),
        esfera([-0.22, 0.6, 0.049], [0.03, 0.03, 0.005], "#fff3c4", LUZ),
        esfera([0.3, 0.56, 0.049], [0.03, 0.03, 0.005], "#fff3c4", LUZ),
        caixa([0, 1.3, 0.04], [1.36, 0.1, 0.08], "cor2", 0.025),
        caixa([0, 0.3, 0.04], [1.36, 0.1, 0.08], "cor2", 0.025),
        caixa([-0.63, 0.8, 0.04], [0.1, 1.1, 0.08], "cor2", 0.025),
        caixa([0.63, 0.8, 0.04], [0.1, 1.1, 0.08], "cor2", 0.025),
        caixa([0, 0.8, 0.05], [0.04, 0.92, 0.03], "cor2", 0.012),
        caixa([0, 0.8, 0.05], [1.18, 0.04, 0.03], "cor2", 0.012),
        caixa([0, 0.24, 0.1], [1.42, 0.06, 0.18], "cor2", 0.02),
        cilindro([0, 1.26, 0.12], [0.03, 1.36, 0.03], "#5a3b2a", 0.01, { r: [0, 0, 90] }),
        caixa([-0.4, 1.04, 0.13], [0.36, 0.42, 0.02], "cor1", 0.015),
        caixa([0, 1.04, 0.13], [0.36, 0.42, 0.02], "cor1", 0.015),
        caixa([0.4, 1.04, 0.13], [0.36, 0.42, 0.02], "cor1", 0.015),
        cilindro([0, 1.02, 0.143], [0.12, 0.006, 0.12], "#ffffff", 0, { r: [90, 0, 0], sc: false }),
      ],
    },
  },
  // ---------- Itens pequenos (vão em cima de tampos; entrega 4) ----------
  {
    slug: "pilha-mangas", name: "Pilha de mangás", category: "decoracao", collection: "escola", placement: "chao", w: 1, d: 1, h: 1, starter: true, price: 0, small: true,
    model: {
      v: 1,
      variantes: [{ nome: "Shonen", cor1: "#c2352b", cor2: "#2f5fd0" }, { nome: "Shoujo", cor1: "#f4a6c1", cor2: "#b388eb" }, { nome: "Seinen", cor1: "#3a2a3a", cor2: "#7ac74f" }],
      partes: [
        caixa([0, 0.018, 0], [0.18, 0.035, 0.26], "cor1", 0.006, { r: [0, 6, 0] }),
        caixa([0.005, 0.054, 0.004], [0.18, 0.035, 0.26], "cor2", 0.006, { r: [0, -5, 0] }),
        caixa([-0.004, 0.09, -0.003], [0.18, 0.035, 0.26], "#ffffff", 0.006, { r: [0, 4, 0] }),
        caixa([0.003, 0.126, 0.002], [0.18, 0.035, 0.26], "#ffd166", 0.006, { r: [0, -7, 0] }),
        caixa([-0.002, 0.162, 0], [0.18, 0.035, 0.26], "#3a2a3a", 0.006, { r: [0, 9, 0] }),
        caixa([0.04, 0.182, 0.03], [0.07, 0.006, 0.1], "#ffffff", 0.002, SEM),
      ],
    },
  },
  {
    slug: "luminaria-cogumelo", name: "Luminária de cogumelo", category: "luz", collection: "magia", placement: "chao", w: 1, d: 1, h: 1, starter: false, price: 150, small: true,
    model: {
      v: 1,
      variantes: [{ nome: "Vermelho", cor1: "#e2554b" }, { nome: "Rosa", cor1: "#f4a6c1" }, { nome: "Azul", cor1: "#4fb3e8" }],
      partes: [
        perfil([[0, 0], [0.08, 0], [0.06, 0.04], [0.045, 0.14], [0.05, 0.19]], [0, 0, 0], "#fff6e8"),
        esfera([0, 0.23, 0], [0.3, 0.17, 0.3], "cor1", { a: "luz" }),
        esfera([0.06, 0.3, 0.07], [0.05, 0.03, 0.05], "#ffffff", SEM),
        esfera([-0.08, 0.28, 0.02], [0.04, 0.025, 0.04], "#ffffff", SEM),
        esfera([0.0, 0.31, -0.07], [0.045, 0.028, 0.045], "#ffffff", SEM),
        esfera([0.09, 0.26, -0.06], [0.035, 0.022, 0.035], "#ffffff", SEM),
      ],
    },
  },
  {
    slug: "figure-maga", name: "Figure chibi de maga", category: "colecao", collection: "magia", placement: "chao", w: 1, d: 1, h: 1, starter: false, price: 300, small: true,
    model: {
      v: 1,
      variantes: [{ nome: "Lilás", cor1: "#6a4fc4", cor2: "#f2d16b" }, { nome: "Rosa", cor1: "#e75480", cor2: "#ffffff" }, { nome: "Noite", cor1: "#2b2147", cor2: "#4fb3e8" }],
      partes: [
        cilindro([0, 0.015, 0], [0.2, 0.03, 0.2], "#ffffff", 0.008, SEM),
        cone([0, 0.1, 0], [0.13, 0.15, 0.12], "cor1"),
        esfera([0, 0.23, 0], [0.17, 0.15, 0.15], "#fcd5bf"),
        esfera([0, 0.26, -0.015], [0.18, 0.12, 0.165], "cor2"),
        cilindro([0, 0.305, 0], [0.26, 0.012, 0.26], "cor1", 0.004),
        cone([0, 0.38, -0.01], [0.13, 0.15, 0.13], "cor1", { r: [-12, 0, 0] }),
        esfera([-0.035, 0.225, 0.07], [0.025, 0.03, 0.01], "#3a2a3a", SEM),
        esfera([0.035, 0.225, 0.07], [0.025, 0.03, 0.01], "#3a2a3a", SEM),
        capsula([0.08, 0.12, 0.04], [0.012, 0.17, 0.012], "#8b5a2b", { r: [0, 0, -18], sc: false }),
        forma("estrela", [0.105, 0.21, 0.04], [0.06, 0.06, 0.016], "#ffd166", { a: "luz", sc: false }),
      ],
    },
  },
  {
    slug: "despertador-gato", name: "Despertador de gato", category: "decoracao", collection: "escola", placement: "chao", w: 1, d: 1, h: 1, starter: false, price: 90, small: true,
    model: {
      v: 1,
      variantes: [{ nome: "Rosa", cor1: "#f4a6c1" }, { nome: "Menta", cor1: "#8fe3c8" }, { nome: "Amarelo", cor1: "#ffd166" }],
      partes: [
        cilindro([0, 0.12, 0], [0.18, 0.08, 0.18], "cor1", 0.025, { r: [90, 0, 0] }),
        cilindro([0, 0.12, 0.041], [0.14, 0.006, 0.14], "#ffffff", 0, { r: [90, 0, 0], sc: false }),
        caixa([0, 0.145, 0.047], [0.01, 0.05, 0.006], "#3a2a3a", 0.002, SEM),
        caixa([0.017, 0.12, 0.047], [0.035, 0.01, 0.006], "#3a2a3a", 0.002, SEM),
        cone([0.055, 0.215, 0], [0.05, 0.06, 0.03], "cor1", { r: [0, 0, -25] }),
        cone([-0.055, 0.215, 0], [0.05, 0.06, 0.03], "cor1", { r: [0, 0, 25] }),
        esfera([0.035, 0.225, -0.01], [0.04, 0.03, 0.04], "#d9a066", { a: "metal" }),
        esfera([-0.035, 0.225, -0.01], [0.04, 0.03, 0.04], "#d9a066", { a: "metal" }),
        esfera([0.05, 0.03, 0], [0.035, 0.04, 0.035], "#3a2a3a"),
        esfera([-0.05, 0.03, 0], [0.035, 0.04, 0.035], "#3a2a3a"),
      ],
    },
  },
];

/** Versões ainda mais antigas que podem estar na produção (importadas antes de uma mudança no arquivo): a mesa de ramen da
 * entrega 1 (commit 47e410f, antes do tampo da entrega 4). O "Atualizar kit" trata como desenho antigo também. */
export const MODELOS_ANTIGOS_EXTRA: Record<string, Modelo[]> = {
  "mesa-centro-ramen": [{"v":1,"variantes":[{"nome":"Madeira","cor1":"#b07a54","cor2":"#c2352b"},{"nome":"Branca","cor1":"#f6f1ea","cor2":"#2f5fd0"},{"nome":"Preta","cor1":"#3a2a3a","cor2":"#ffd166"}],"partes":[{"f":"caixa","p":[0,0.3,0],"s":[0.96,0.06,0.46],"c":"cor1","rr":0.025},{"f":"cilindro","p":[-0.4,0.14,-0.16],"s":[0.06,0.27,0.06],"c":"cor1","rr":0.02},{"f":"cilindro","p":[0.4,0.14,-0.16],"s":[0.06,0.27,0.06],"c":"cor1","rr":0.02},{"f":"cilindro","p":[-0.4,0.14,0.16],"s":[0.06,0.27,0.06],"c":"cor1","rr":0.02},{"f":"cilindro","p":[0.4,0.14,0.16],"s":[0.06,0.27,0.06],"c":"cor1","rr":0.02},{"f":"perfil","pts":[[0,0],[0.06,0.005],[0.1,0.04],[0.12,0.1]],"p":[0,0.33,0],"s":[1,1,1],"c":"cor2"},{"f":"cilindro","p":[0,0.42,0],"s":[0.22,0.01,0.22],"c":"#f2c48d","rr":0,"sc":false},{"f":"esfera","p":[0.04,0.43,0.03],"s":[0.06,0.02,0.05],"c":"#ffffff","sc":false},{"f":"esfera","p":[0.04,0.437,0.03],"s":[0.03,0.01,0.025],"c":"#ffb300","sc":false},{"f":"cilindro","p":[-0.045,0.428,-0.02],"s":[0.05,0.01,0.05],"c":"#ffffff","rr":0,"sc":false},{"f":"esfera","p":[-0.045,0.434,-0.02],"s":[0.02,0.006,0.02],"c":"#f4a6c1","sc":false},{"f":"capsula","p":[0.06,0.45,0],"s":[0.012,0.28,0.012],"c":"#e8c9a0","r":[0,20,80],"sc":false},{"f":"capsula","p":[0.06,0.45,0.025],"s":[0.012,0.28,0.012],"c":"#e8c9a0","r":[0,14,80],"sc":false},{"f":"cilindro","p":[-0.32,0.385,0.05],"s":[0.08,0.11,0.08],"c":"#8ecae6","rr":0.01,"a":"vidro"}]} as Modelo],
};
