// KIT ANTIGO CONGELADO (visual chibi arredondado), importado na produção até 2026-12-01. Serve para: (1) o "Atualizar kit
// para o visual novo" do catálogo comparar o model salvo com este texto; (2) o kit novo (kit-vestiveis.ts) reaproveitar
// daqui nome, slot, coleção, preço, variantes e "esconde", trocando só as partes. Não editar. docs/plano-quarto-visual-qg.md, fatia D.
import type { Slot } from "./categorias";
import type { Modelo, Osso, Parte } from "./modelo";

export type RoupaDoKit = {
  slug: string;
  name: string;
  slot: Slot;
  collection: string | null;
  freeColors: boolean;
  starter: boolean;
  price: number;
  model: Modelo;
};

type P = Omit<Parte, "osso">;
type V3 = [number, number, number];
const caixa = (p: V3, s: V3, c: string, rr: number, extra: Partial<P> = {}): P => ({ f: "caixa", p, s, c, rr, ...extra });
const esfera = (p: V3, s: V3, c: string, extra: Partial<P> = {}): P => ({ f: "esfera", p, s, c, ...extra });
const capsula = (p: V3, s: V3, c: string, extra: Partial<P> = {}): P => ({ f: "capsula", p, s, c, ...extra });
const cilindro = (p: V3, s: V3, c: string, rr = 0, extra: Partial<P> = {}): P => ({ f: "cilindro", p, s, c, rr, ...extra });
const cone = (p: V3, s: V3, c: string, extra: Partial<P> = {}): P => ({ f: "cone", p, s, c, ...extra });
const toro = (p: V3, s: V3, c: string, extra: Partial<P> = {}): P => ({ f: "toro", p, s, c, ...extra });
const forma = (d: P["d"], p: V3, s: V3, c: string, extra: Partial<P> = {}): P => ({ f: "forma", d, p, s, c, ...extra });
const perfil = (pts: [number, number][], p: V3, s: V3, c: string, extra: Partial<P> = {}): P => ({ f: "perfil", pts, p, s, c, ...extra });
const r3 = (n: number) => Math.round(n * 1000) / 1000;
const SEM = { sc: false as const };

/** Prende as partes a um osso. */
function em(osso: Osso, ...partes: P[]): Parte[] {
  return partes.map((p) => ({ ...p, osso }));
}

/** O mesmo nos dois lados (braços, pernas, pés): no lado direito o x troca de sinal e o giro em y/z também. */
function par(base: "braco" | "perna" | "pe" | "mao", ...partes: P[]): Parte[] {
  const espelho = (p: P): P => ({ ...p, p: [r3(-p.p[0]), p.p[1], p.p[2]], ...(p.r ? { r: [p.r[0], -p.r[1], -p.r[2]] as V3 } : {}) });
  return [...em(`${base}_e` as Osso, ...partes), ...em(`${base}_d` as Osso, ...partes.map(espelho))];
}

// ---------- Cabelo (osso cabeca: centro da cabeça em y 0,2; raio 0,23 × 0,21 × 0,21) ----------

/** Calota de cabelo: cobre topo e nuca e deixa a testa e o rosto à mostra. */
const calota = (extra: Partial<P> = {}) => esfera([0, 0.27, -0.045], [0.5, 0.4, 0.47], "cabelo", extra);

/** Franja de mechas em gota (ou retas) acompanhando a curva da testa. */
function franja(n: number, largura: number, y: number, tam: V3, reta = false): P[] {
  const out: P[] = [];
  for (let i = 0; i < n; i++) {
    const x = n === 1 ? 0 : -largura / 2 + (largura * i) / (n - 1);
    const rx = 0.205;
    const rz = 0.19;
    const z = rz * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2)) + 0.012;
    const giro = (Math.atan2(x, z) * 180) / Math.PI;
    const desce = Math.abs(x) > largura * 0.35 ? 0.012 : 0;
    out.push(
      reta
        ? caixa([r3(x), r3(y - desce), r3(z)], tam, "cabelo", 0.015, { r: [-12, r3(giro), 0] })
        : forma("folha", [r3(x), r3(y - desce - 0.02), r3(z - 0.006)], [tam[0], r3(tam[1] * 1.4), tam[2]], "cabelo", { r: [-18, r3(giro), 0] }),
    );
  }
  return out;
}

const VAR_CABELO = [{ nome: "Laço rosa", cor1: "#f4a6c1" }, { nome: "Laço vermelho", cor1: "#c2352b" }, { nome: "Laço azul", cor1: "#4fb3e8" }];

const cabelos: RoupaDoKit[] = [
  {
    slug: "cabelo-curto-espetado", name: "Cabelo curto espetado", slot: "cabelo", collection: null, freeColors: false, starter: true, price: 0,
    model: {
      v: 1,
      variantes: [{ nome: "Natural", cor1: "#3a2a3a" }],
      partes: em("cabeca",
        calota(),
        cone([0, 0.47, -0.06], [0.13, 0.16, 0.13], "cabelo", { r: [-25, 0, 0] }),
        cone([0.12, 0.44, -0.03], [0.12, 0.15, 0.12], "cabelo", { r: [-10, 0, -38] }),
        cone([-0.12, 0.44, -0.03], [0.12, 0.15, 0.12], "cabelo", { r: [-10, 0, 38] }),
        cone([0.09, 0.4, -0.17], [0.12, 0.15, 0.12], "cabelo", { r: [-55, 0, -25] }),
        cone([-0.09, 0.4, -0.17], [0.12, 0.15, 0.12], "cabelo", { r: [-55, 0, 25] }),
        cone([0, 0.33, -0.25], [0.13, 0.15, 0.13], "cabelo", { r: [-80, 0, 0] }),
        cone([0.2, 0.33, -0.1], [0.1, 0.13, 0.1], "cabelo", { r: [-15, 0, -70] }),
        cone([-0.2, 0.33, -0.1], [0.1, 0.13, 0.1], "cabelo", { r: [-15, 0, 70] }),
        ...franja(5, 0.27, 0.31, [0.085, 0.12, 0.05]),
      ),
    },
  },
  {
    slug: "cabelo-longo-liso", name: "Cabelo longo liso", slot: "cabelo", collection: null, freeColors: false, starter: true, price: 0,
    model: {
      v: 1,
      variantes: [{ nome: "Natural", cor1: "#3a2a3a" }],
      partes: em("cabeca",
        calota(),
        caixa([0, 0.06, -0.165], [0.46, 0.6, 0.11], "cabelo", 0.05),
        capsula([0.215, 0.1, 0.02], [0.085, 0.32, 0.08], "cabelo", { r: [0, 0, 4] }),
        capsula([-0.215, 0.1, 0.02], [0.085, 0.32, 0.08], "cabelo", { r: [0, 0, -4] }),
        ...franja(6, 0.3, 0.31, [0.075, 0.13, 0.045]),
      ),
    },
  },
  {
    slug: "cabelo-maria-chiquinha", name: "Maria-chiquinha", slot: "cabelo", collection: "idol", freeColors: false, starter: false, price: 180,
    model: {
      v: 1,
      variantes: VAR_CABELO,
      partes: em("cabeca",
        calota(),
        capsula([0.31, 0.12, -0.06], [0.15, 0.42, 0.14], "cabelo", { r: [0, 0, 14] }),
        capsula([-0.31, 0.12, -0.06], [0.15, 0.42, 0.14], "cabelo", { r: [0, 0, -14] }),
        esfera([0.26, 0.31, -0.05], [0.08, 0.08, 0.08], "cor1"),
        esfera([-0.26, 0.31, -0.05], [0.08, 0.08, 0.08], "cor1"),
        ...franja(5, 0.28, 0.31, [0.085, 0.12, 0.05]),
      ),
    },
  },
  {
    slug: "cabelo-coque-hashi", name: "Coque com hashi", slot: "cabelo", collection: "festival", freeColors: false, starter: false, price: 200,
    model: {
      v: 1,
      variantes: [{ nome: "Hashi vermelho", cor1: "#c2352b" }, { nome: "Hashi preto", cor1: "#3a2a3a" }, { nome: "Hashi dourado", cor1: "#ffd166" }],
      partes: em("cabeca",
        calota(),
        esfera([0, 0.44, -0.15], [0.22, 0.2, 0.22], "cabelo"),
        cilindro([0, 0.48, -0.17], [0.022, 0.34, 0.022], "cor1", 0.008, { r: [-20, 0, 55] }),
        cilindro([0, 0.48, -0.17], [0.022, 0.34, 0.022], "cor1", 0.008, { r: [-20, 0, -55] }),
        capsula([0.2, 0.15, 0.06], [0.05, 0.16, 0.05], "cabelo", { r: [0, 0, 6] }),
        capsula([-0.2, 0.15, 0.06], [0.05, 0.16, 0.05], "cabelo", { r: [0, 0, -6] }),
        ...franja(5, 0.27, 0.31, [0.08, 0.11, 0.05]),
      ),
    },
  },
  {
    slug: "cabelo-franja-reta", name: "Franja reta (hime)", slot: "cabelo", collection: "escola", freeColors: false, starter: false, price: 220,
    model: {
      v: 1,
      variantes: [{ nome: "Natural", cor1: "#3a2a3a" }],
      partes: em("cabeca",
        calota(),
        caixa([0, 0.02, -0.165], [0.46, 0.68, 0.11], "cabelo", 0.05),
        caixa([0.2, 0.1, 0.075], [0.07, 0.25, 0.09], "cabelo", 0.025),
        caixa([-0.2, 0.1, 0.075], [0.07, 0.25, 0.09], "cabelo", 0.025),
        ...franja(7, 0.3, 0.3, [0.06, 0.1, 0.04], true),
      ),
    },
  },
  {
    slug: "cabelo-rabo-de-cavalo", name: "Rabo de cavalo alto", slot: "cabelo", collection: null, freeColors: false, starter: true, price: 0,
    model: {
      v: 1,
      variantes: VAR_CABELO,
      partes: em("cabeca",
        calota(),
        esfera([0, 0.42, -0.19], [0.085, 0.085, 0.085], "cor1"),
        capsula([0, 0.24, -0.31], [0.14, 0.42, 0.13], "cabelo", { r: [28, 0, 0] }),
        cone([0, 0.03, -0.38], [0.1, 0.12, 0.09], "cabelo", { r: [200, 0, 0] }),
        ...franja(5, 0.28, 0.31, [0.085, 0.12, 0.05]),
      ),
    },
  },
  {
    slug: "cabelo-cacheado-volumoso", name: "Cacheado volumoso", slot: "cabelo", collection: null, freeColors: false, starter: false, price: 240,
    model: {
      v: 1,
      variantes: [{ nome: "Natural", cor1: "#3a2a3a" }],
      partes: em("cabeca",
        calota(),
        ...[[0, 0.47, -0.05], [0.14, 0.44, -0.02], [-0.14, 0.44, -0.02], [0.22, 0.32, -0.06], [-0.22, 0.32, -0.06], [0.1, 0.4, -0.18], [-0.1, 0.4, -0.18],
          [0, 0.3, -0.25], [0.2, 0.17, -0.14], [-0.2, 0.17, -0.14], [0.09, 0.14, -0.24], [-0.09, 0.14, -0.24], [0.25, 0.18, 0], [-0.25, 0.18, 0]].map(([x, y, z], i) =>
          esfera([x, y, z] as V3, [0.15 + (i % 3) * 0.015, 0.14 + (i % 2) * 0.02, 0.15], "cabelo")),
        ...[[-0.12, 0.33], [-0.04, 0.35], [0.04, 0.35], [0.12, 0.33]].map(([x, y]) => esfera([x, y, r3(0.19 * Math.sqrt(1 - (x / 0.205) ** 2))] as V3, [0.1, 0.09, 0.08], "cabelo")),
      ),
    },
  },
];

// ---------- Cabeça e rosto ----------

const cabecas: RoupaDoKit[] = [
  {
    slug: "orelhas-de-gato", name: "Orelhas de gato", slot: "cabeca", collection: "idol", freeColors: false, starter: false, price: 150,
    model: {
      v: 1,
      variantes: [{ nome: "Preto", cor1: "#3a2a3a", cor2: "#f4a6c1" }, { nome: "Branco", cor1: "#ffffff", cor2: "#f4a6c1" }, { nome: "Laranja", cor1: "#ff8c42", cor2: "#ffe3d3" }],
      partes: em("cabeca",
        cone([0.14, 0.46, -0.03], [0.13, 0.15, 0.07], "cor1", { r: [0, 0, -22] }),
        cone([-0.14, 0.46, -0.03], [0.13, 0.15, 0.07], "cor1", { r: [0, 0, 22] }),
        cone([0.137, 0.452, 0.0], [0.07, 0.09, 0.02], "cor2", { r: [0, 0, -22], ...SEM }),
        cone([-0.137, 0.452, 0.0], [0.07, 0.09, 0.02], "cor2", { r: [0, 0, 22], ...SEM }),
      ),
    },
  },
  {
    slug: "headphone-de-gato", name: "Headphone de gato", slot: "cabeca", collection: "idol", freeColors: false, starter: false, price: 320,
    model: {
      v: 1,
      variantes: [{ nome: "Rosa", cor1: "#f4a6c1", cor2: "#ff6f91" }, { nome: "Menta", cor1: "#8fe3c8", cor2: "#00b8a9" }, { nome: "Roxo", cor1: "#b388eb", cor2: "#6a4fc4" }],
      partes: em("cabeca",
        ...[-70, -35, 0, 35, 70].map((a) => {
          const r = (a * Math.PI) / 180;
          return capsula([r3(0.29 * Math.sin(r)), r3(0.2 + 0.29 * Math.cos(r)), -0.02], [0.05, 0.14, 0.055], "#ffffff", { r: [0, 0, -a] });
        }),
        cilindro([0.272, 0.2, 0], [0.15, 0.07, 0.15], "cor1", 0.025, { r: [0, 0, 90] }),
        cilindro([-0.272, 0.2, 0], [0.15, 0.07, 0.15], "cor1", 0.025, { r: [0, 0, 90] }),
        cone([0.16, 0.47, -0.02], [0.1, 0.12, 0.05], "cor1", { r: [0, 0, -25] }),
        cone([-0.16, 0.47, -0.02], [0.1, 0.12, 0.05], "cor1", { r: [0, 0, 25] }),
        cone([0.158, 0.464, 0.0], [0.05, 0.065, 0.015], "cor2", { r: [0, 0, -25], a: "luz", sc: false }),
        cone([-0.158, 0.464, 0.0], [0.05, 0.065, 0.015], "cor2", { r: [0, 0, 25], a: "luz", sc: false }),
      ),
    },
  },
  {
    slug: "laco-grande", name: "Laço grande", slot: "cabeca", collection: "idol", freeColors: false, starter: false, price: 120,
    model: {
      v: 1,
      variantes: [{ nome: "Vermelho", cor1: "#c2352b" }, { nome: "Rosa", cor1: "#ff6f91" }, { nome: "Azul", cor1: "#2f5fd0" }, { nome: "Branco", cor1: "#ffffff" }],
      partes: em("cabeca",
        forma("coracao", [0.1, 0.46, -0.04], [0.15, 0.13, 0.05], "cor1", { r: [-10, 0, -100] }),
        forma("coracao", [-0.1, 0.46, -0.04], [0.15, 0.13, 0.05], "cor1", { r: [-10, 0, 100] }),
        esfera([0, 0.465, -0.035], [0.065, 0.065, 0.06], "cor1"),
      ),
    },
  },
  {
    slug: "chapeu-de-bruxa", name: "Chapéu de bruxa", slot: "cabeca", collection: "magia", freeColors: false, starter: false, price: 380,
    model: {
      v: 1,
      variantes: [{ nome: "Noite", cor1: "#3f2a5a", cor2: "#c2352b", cor3: "#ffd166" }, { nome: "Rosa", cor1: "#e75480", cor2: "#ffffff", cor3: "#fff1a8" }, { nome: "Verde", cor1: "#2e8b57", cor2: "#ffd166", cor3: "#ffffff" }],
      partes: em("cabeca",
        cilindro([0, 0.4, -0.03], [0.66, 0.028, 0.66], "cor1", 0.012, { r: [-8, 0, 0] }),
        cone([0, 0.6, -0.06], [0.36, 0.4, 0.36], "cor1", { r: [-10, 0, 0] }),
        cone([0, 0.82, -0.16], [0.13, 0.17, 0.13], "cor1", { r: [-55, 0, 0] }),
        cilindro([0, 0.445, -0.035], [0.355, 0.055, 0.355], "cor2", 0.01, { r: [-8, 0, 0] }),
        forma("estrela", [0, 0.45, 0.145], [0.08, 0.08, 0.02], "cor3", { r: [-8, 0, 0] }),
      ),
    },
  },
  {
    slug: "faixa-ninja", name: "Faixa ninja lisa", slot: "cabeca", collection: "ninja", freeColors: false, starter: false, price: 160,
    model: {
      v: 1,
      variantes: [{ nome: "Azul", cor1: "#2f5fd0", cor2: "#c0c0c0" }, { nome: "Preta", cor1: "#3a2a3a", cor2: "#c0c0c0" }, { nome: "Vermelha", cor1: "#c2352b", cor2: "#ffd166" }],
      partes: em("cabeca",
        cilindro([0, 0.3, -0.04], [0.52, 0.06, 0.49], "cor1", 0.02),
        caixa([0, 0.3, 0.2], [0.15, 0.075, 0.025], "cor2", 0.012, { a: "metal" }),
        capsula([0.04, 0.22, -0.3], [0.045, 0.2, 0.03], "cor1", { r: [35, 0, 15] }),
        capsula([-0.03, 0.2, -0.29], [0.045, 0.2, 0.03], "cor1", { r: [30, 0, -20] }),
      ),
    },
  },
];

const rostos: RoupaDoKit[] = [
  {
    slug: "oculos-redondos", name: "Óculos redondos", slot: "rosto", collection: "escola", freeColors: false, starter: false, price: 120,
    model: {
      v: 1,
      variantes: [{ nome: "Preto", cor1: "#3a2a3a" }, { nome: "Dourado", cor1: "#d9a066" }, { nome: "Rosa", cor1: "#ff6f91" }],
      partes: em("cabeca",
        toro([0.088, 0.165, 0.222], [0.105, 0.105, 0.014], "cor1"),
        toro([-0.088, 0.165, 0.222], [0.105, 0.105, 0.014], "cor1"),
        cilindro([0.088, 0.165, 0.222], [0.09, 0.006, 0.09], "#cfe8ff", 0, { r: [90, 0, 0], a: "vidro" }),
        cilindro([-0.088, 0.165, 0.222], [0.09, 0.006, 0.09], "#cfe8ff", 0, { r: [90, 0, 0], a: "vidro" }),
        capsula([0, 0.175, 0.226], [0.012, 0.05, 0.012], "cor1", { r: [0, 0, 90] }),
        capsula([0.19, 0.175, 0.11], [0.012, 0.22, 0.012], "cor1", { r: [90, 0, 0] }),
        capsula([-0.19, 0.175, 0.11], [0.012, 0.22, 0.012], "cor1", { r: [90, 0, 0] }),
      ),
    },
  },
  {
    slug: "tapa-olho", name: "Tapa-olho", slot: "rosto", collection: "ninja", freeColors: false, starter: false, price: 90,
    model: {
      v: 1,
      variantes: [{ nome: "Preto", cor1: "#3a2a3a" }, { nome: "Branco", cor1: "#ffffff" }, { nome: "Roxo", cor1: "#6a4fc4" }],
      partes: em("cabeca",
        esfera([-0.088, 0.168, 0.196], [0.1, 0.11, 0.035], "cor1", { r: [0, -20, 0] }),
        toro([0, 0.24, -0.01], [0.48, 0.46, 0.012], "cor1", { r: [-90, -22, 0], sc: false }),
      ),
    },
  },
  {
    slug: "mascara", name: "Máscara", slot: "rosto", collection: "ninja", freeColors: false, starter: false, price: 80,
    model: {
      v: 1,
      variantes: [{ nome: "Branca", cor1: "#ffffff", cor2: "#d9d4dc" }, { nome: "Preta", cor1: "#3a2a3a", cor2: "#5a4a5a" }, { nome: "Rosa", cor1: "#f4a6c1", cor2: "#e75480" }],
      partes: em("cabeca",
        esfera([0, 0.1, 0.085], [0.34, 0.17, 0.25], "cor1"),
        caixa([0, 0.125, 0.205], [0.16, 0.006, 0.02], "cor2", 0.002, SEM),
        caixa([0, 0.095, 0.208], [0.18, 0.006, 0.02], "cor2", 0.002, SEM),
      ),
    },
  },
];

// ---------- Cima, baixo e inteiro (tronco: centro em y 0,11; braço da altura 0,02 a −0,2; quadril em y −0,02) ----------

const cimas: RoupaDoKit[] = [
  {
    slug: "camiseta", name: "Camiseta", slot: "cima", collection: null, freeColors: true, starter: true, price: 0,
    model: {
      v: 1,
      esconde: ["tronco"],
      variantes: [{ nome: "Branca", cor1: "#ffffff", cor2: "#ff6f91" }, { nome: "Preta", cor1: "#3a2a3a", cor2: "#ffd166" }, { nome: "Azul", cor1: "#4fb3e8", cor2: "#ffffff" }],
      partes: [
        ...em("tronco",
          capsula([0, 0.11, 0], [0.275, 0.3, 0.205], "cor1"),
          toro([0, 0.245, 0.005], [0.13, 0.11, 0.022], "cor2", { r: [90, 0, 0] }),
          forma("estrela", [0, 0.125, 0.1], [0.085, 0.085, 0.014], "cor2", SEM),
        ),
        ...par("braco", capsula([0, -0.03, 0], [0.11, 0.12, 0.11], "cor1")),
      ],
    },
  },
  {
    slug: "moletom-orelhinhas", name: "Moletom com capuz e orelhinhas", slot: "cima", collection: "cafe", freeColors: true, starter: false, price: 280,
    model: {
      v: 1,
      esconde: ["tronco", "bracos"],
      variantes: [{ nome: "Lilás", cor1: "#b388eb", cor2: "#ffffff" }, { nome: "Cinza", cor1: "#9aa5b1", cor2: "#f4a6c1" }, { nome: "Amarelo", cor1: "#ffd166", cor2: "#3a2a3a" }],
      partes: [
        ...em("tronco",
          capsula([0, 0.105, 0], [0.29, 0.31, 0.215], "cor1"),
          caixa([0, 0.03, 0.098], [0.15, 0.07, 0.025], "cor1", 0.012),
          esfera([0, 0.235, -0.105], [0.27, 0.13, 0.16], "cor1"),
          cone([0.075, 0.3, -0.13], [0.065, 0.075, 0.045], "cor1", { r: [-20, 0, -20] }),
          cone([-0.075, 0.3, -0.13], [0.065, 0.075, 0.045], "cor1", { r: [-20, 0, 20] }),
          capsula([0.035, 0.17, 0.107], [0.014, 0.08, 0.014], "cor2"),
          capsula([-0.035, 0.17, 0.107], [0.014, 0.08, 0.014], "cor2"),
        ),
        ...par("braco", capsula([0, -0.085, 0], [0.105, 0.24, 0.105], "cor1"), cilindro([0, -0.19, 0], [0.1, 0.035, 0.1], "cor2", 0.01)),
      ],
    },
  },
  {
    slug: "uniforme-marinheiro", name: "Uniforme marinheiro", slot: "cima", collection: "escola", freeColors: false, starter: false, price: 300,
    model: {
      v: 1,
      esconde: ["tronco"],
      variantes: [{ nome: "Verão", cor1: "#ffffff", cor2: "#2f3f7a", cor3: "#c2352b" }, { nome: "Inverno", cor1: "#2f3f7a", cor2: "#ffffff", cor3: "#c2352b" }, { nome: "Rosa", cor1: "#ffffff", cor2: "#e75480", cor3: "#ffd166" }],
      partes: [
        ...em("tronco",
          capsula([0, 0.11, 0], [0.275, 0.3, 0.205], "cor1"),
          caixa([0, 0.2, -0.1], [0.25, 0.13, 0.02], "cor2", 0.01, { r: [-12, 0, 0] }),
          caixa([0, 0.165, -0.107], [0.22, 0.008, 0.016], "cor1", 0.002, { r: [-12, 0, 0], ...SEM }),
          caixa([0.055, 0.2, 0.085], [0.06, 0.11, 0.016], "cor2", 0.008, { r: [18, 0, 35] }),
          caixa([-0.055, 0.2, 0.085], [0.06, 0.11, 0.016], "cor2", 0.008, { r: [18, 0, -35] }),
          esfera([0.036, 0.163, 0.106], [0.065, 0.04, 0.025], "cor3", { r: [0, 0, 18] }),
          esfera([-0.036, 0.163, 0.106], [0.065, 0.04, 0.025], "cor3", { r: [0, 0, -18] }),
          capsula([0.016, 0.115, 0.104], [0.022, 0.07, 0.014], "cor3", { r: [0, 0, 12] }),
          capsula([-0.016, 0.115, 0.104], [0.022, 0.07, 0.014], "cor3", { r: [0, 0, -12] }),
          esfera([0, 0.163, 0.112], [0.03, 0.03, 0.025], "cor3"),
        ),
        ...par("braco", capsula([0, -0.035, 0], [0.115, 0.13, 0.115], "cor1"), toro([0, -0.09, 0], [0.11, 0.11, 0.014], "cor2", { r: [90, 0, 0] })),
      ],
    },
  },
  {
    slug: "gakuran", name: "Gakuran", slot: "cima", collection: "escola", freeColors: false, starter: false, price: 300,
    model: {
      v: 1,
      esconde: ["tronco", "bracos"],
      variantes: [{ nome: "Preto", cor1: "#24202e", cor2: "#ffd166" }, { nome: "Azul-marinho", cor1: "#1f2d55", cor2: "#ffd166" }, { nome: "Branco", cor1: "#f3eef6", cor2: "#c2352b" }],
      partes: [
        ...em("tronco",
          capsula([0, 0.1, 0], [0.285, 0.33, 0.21], "cor1"),
          cilindro([0, 0.255, 0], [0.13, 0.05, 0.12], "cor1", 0.012),
          ...[0.19, 0.13, 0.07, 0.01].map((y) => esfera([0, y, 0.106], [0.026, 0.026, 0.02], "cor2", { a: "metal" as const })),
        ),
        ...par("braco", capsula([0, -0.085, 0], [0.105, 0.235, 0.105], "cor1"), esfera([0.03, -0.17, 0.04], [0.018, 0.018, 0.015], "cor2", { a: "metal", sc: false })),
      ],
    },
  },
  {
    slug: "haori", name: "Haori", slot: "cima", collection: "ninja", freeColors: false, starter: false, price: 340,
    model: {
      v: 1,
      esconde: ["tronco", "bracos"],
      variantes: [{ nome: "Verde", cor1: "#2e8b57", cor2: "#3a2a3a", cor3: "#ffffff" }, { nome: "Vinho", cor1: "#8b2a3a", cor2: "#ffd166", cor3: "#3a2a3a" }, { nome: "Céu", cor1: "#4fb3e8", cor2: "#ffffff", cor3: "#2f3f7a" }],
      partes: [
        ...em("tronco",
          capsula([0, 0.1, 0], [0.3, 0.32, 0.22], "cor1"),
          caixa([0, 0.1, 0.098], [0.075, 0.3, 0.03], "cor3", 0.012),
          caixa([0.045, 0.1, 0.108], [0.016, 0.3, 0.016], "cor2", 0.006),
          caixa([-0.045, 0.1, 0.108], [0.016, 0.3, 0.016], "cor2", 0.006),
          esfera([0.05, 0.1, 0.118], [0.025, 0.025, 0.02], "cor2"),
          esfera([-0.05, 0.1, 0.118], [0.025, 0.025, 0.02], "cor2"),
        ),
        ...par("braco", cilindro([0, -0.09, 0], [0.16, 0.2, 0.16], "cor1", 0.035)),
      ],
    },
  },
];

const baixos: RoupaDoKit[] = [
  {
    slug: "saia-pregueada", name: "Saia pregueada", slot: "baixo", collection: "escola", freeColors: true, starter: false, price: 200,
    model: {
      v: 1,
      variantes: [{ nome: "Azul-marinho", cor1: "#2f3f7a", cor2: "#ffffff" }, { nome: "Xadrez vermelho", cor1: "#a8303a", cor2: "#ffd166" }, { nome: "Rosa", cor1: "#f4a6c1", cor2: "#ffffff" }],
      partes: em("quadril",
        perfil([[0.145, 0.06], [0.15, 0.0], [0.172, -0.07], [0.205, -0.15], [0.12, -0.13], [0.0, -0.1]], [0, 0, 0], [1, 1, 0.82], "cor1"),
        toro([0, -0.148, 0], [0.416, 0.341, 0.014], "cor2", { r: [90, 0, 0] }),
      ),
    },
  },
  {
    slug: "shorts", name: "Shorts", slot: "baixo", collection: null, freeColors: true, starter: true, price: 0,
    model: {
      v: 1,
      variantes: [{ nome: "Jeans", cor1: "#4a6fa5", cor2: "#c2a05a" }, { nome: "Preto", cor1: "#3a2a3a", cor2: "#9aa5b1" }, { nome: "Cáqui", cor1: "#c8a978", cor2: "#5a3b2a" }],
      partes: [
        ...em("quadril", esfera([0, -0.02, 0], [0.29, 0.19, 0.21], "cor1"), cilindro([0, 0.048, 0], [0.285, 0.03, 0.205], "cor2", 0.01)),
        ...par("perna", capsula([0, -0.035, 0], [0.135, 0.13, 0.135], "cor1")),
      ],
    },
  },
  {
    slug: "calca", name: "Calça", slot: "baixo", collection: null, freeColors: true, starter: true, price: 0,
    model: {
      v: 1,
      esconde: ["pernas"],
      variantes: [{ nome: "Jeans", cor1: "#4a6fa5", cor2: "#3a5585" }, { nome: "Preta", cor1: "#3a2a3a", cor2: "#24202e" }, { nome: "Bege", cor1: "#d9c3a0", cor2: "#b9a07a" }],
      partes: [
        ...em("quadril", esfera([0, -0.02, 0], [0.29, 0.19, 0.21], "cor1"), cilindro([0, 0.048, 0], [0.285, 0.03, 0.205], "cor2", 0.01)),
        ...par("perna", capsula([0, -0.135, 0], [0.135, 0.32, 0.135], "cor1"), cilindro([0, -0.255, 0], [0.142, 0.04, 0.142], "cor2", 0.012)),
      ],
    },
  },
];

const inteiros: RoupaDoKit[] = [
  {
    slug: "yukata", name: "Yukata", slot: "inteiro", collection: "festival", freeColors: false, starter: false, price: 360,
    model: {
      v: 1,
      esconde: ["tronco", "bracos", "pernas"],
      variantes: [{ nome: "Azul", cor1: "#2f5fd0", cor2: "#ffffff", cor3: "#ffd166" }, { nome: "Rosa", cor1: "#f4a6c1", cor2: "#ffffff", cor3: "#e75480" }, { nome: "Noite", cor1: "#2b2147", cor2: "#f4a6c1", cor3: "#c2352b" }],
      partes: [
        ...em("tronco",
          capsula([0, 0.1, 0], [0.285, 0.32, 0.21], "cor1"),
          caixa([0.03, 0.17, 0.1], [0.03, 0.15, 0.016], "cor2", 0.006, { r: [8, 0, -32] }),
          caixa([-0.03, 0.17, 0.1], [0.03, 0.15, 0.016], "cor2", 0.006, { r: [8, 0, 32] }),
          cilindro([0, 0.0, 0], [0.305, 0.085, 0.23], "cor3", 0.015),
          esfera([0.06, 0.02, -0.12], [0.1, 0.08, 0.05], "cor3"),
          esfera([-0.06, 0.02, -0.12], [0.1, 0.08, 0.05], "cor3"),
        ),
        ...em("quadril",
          perfil([[0.15, 0.06], [0.156, -0.1], [0.17, -0.3], [0.18, -0.355], [0.1, -0.34], [0.0, -0.3]], [0, 0, 0], [1, 1, 0.85], "cor1"),
          ...[[-0.06, -0.12], [0.07, -0.2], [-0.02, -0.28], [0.1, -0.05]].map(([x, y], i) => forma("petala", [x, y, r3(0.85 * 0.165 + 0.004)] as V3, [0.05, 0.05, 0.01], "cor2", { r: [0, 0, i * 70], sc: false })),
        ),
        ...par("braco", cilindro([0, -0.08, 0], [0.15, 0.2, 0.15], "cor1", 0.03)),
      ],
    },
  },
  {
    slug: "traje-piloto-mecha", name: "Traje de piloto de mecha", slot: "inteiro", collection: "mecha", freeColors: false, starter: false, price: 400,
    model: {
      v: 1,
      esconde: ["tronco", "bracos", "pernas"],
      variantes: [{ nome: "Vermelho", cor1: "#c2352b", cor2: "#ffffff", cor3: "#ffd166" }, { nome: "Roxo", cor1: "#6a4fc4", cor2: "#7ac74f", cor3: "#ff8c42" }, { nome: "Branco", cor1: "#f3eef6", cor2: "#4fb3e8", cor3: "#c2352b" }],
      partes: [
        ...em("tronco",
          capsula([0, 0.11, 0], [0.27, 0.3, 0.2], "cor1"),
          caixa([0, 0.17, 0.075], [0.22, 0.1, 0.08], "cor2", 0.03),
          esfera([0.15, 0.22, 0], [0.11, 0.08, 0.11], "cor2"),
          esfera([-0.15, 0.22, 0], [0.11, 0.08, 0.11], "cor2"),
          cilindro([0, 0.25, 0], [0.12, 0.04, 0.12], "cor3", 0.01),
          esfera([0, 0.17, 0.117], [0.04, 0.04, 0.02], "cor3", { a: "luz", sc: false }),
        ),
        ...em("quadril", esfera([0, -0.02, 0], [0.285, 0.185, 0.205], "cor1")),
        ...par("braco", capsula([0, -0.085, 0], [0.1, 0.235, 0.1], "cor1"), cilindro([0, -0.06, 0], [0.106, 0.022, 0.106], "cor3"), cilindro([0, -0.18, 0], [0.108, 0.04, 0.108], "cor2", 0.01)),
        ...par("perna", capsula([0, -0.14, 0], [0.13, 0.325, 0.13], "cor1"), caixa([0, -0.15, 0.06], [0.08, 0.08, 0.03], "cor2", 0.02)),
      ],
    },
  },
];

// ---------- Calçado, pescoço e costas ----------

const calcados: RoupaDoKit[] = [
  {
    slug: "tenis", name: "Tênis", slot: "calcado", collection: null, freeColors: true, starter: true, price: 0,
    model: {
      v: 1,
      esconde: ["pes"],
      variantes: [{ nome: "Vermelho", cor1: "#c2352b", cor2: "#ffffff" }, { nome: "Preto", cor1: "#3a2a3a", cor2: "#ffffff" }, { nome: "Rosa", cor1: "#f4a6c1", cor2: "#ffffff" }],
      partes: par("pe",
        caixa([0, -0.025, 0.025], [0.135, 0.09, 0.185], "cor1", 0.04),
        caixa([0, -0.062, 0.027], [0.142, 0.025, 0.192], "cor2", 0.01),
        caixa([0, 0.012, 0.055], [0.06, 0.014, 0.06], "cor2", 0.005, SEM),
      ),
    },
  },
  {
    slug: "botas", name: "Botas", slot: "calcado", collection: "magia", freeColors: false, starter: false, price: 220,
    model: {
      v: 1,
      esconde: ["pes"],
      variantes: [{ nome: "Marrom", cor1: "#6b4a3a", cor2: "#d9a066" }, { nome: "Pretas", cor1: "#3a2a3a", cor2: "#c0c0c0" }, { nome: "Brancas", cor1: "#f3eef6", cor2: "#f4a6c1" }],
      partes: [
        ...par("pe", caixa([0, -0.025, 0.025], [0.14, 0.095, 0.19], "cor1", 0.04)),
        ...par("perna", cilindro([0, -0.22, 0], [0.145, 0.16, 0.145], "cor1", 0.02), toro([0, -0.14, 0], [0.155, 0.155, 0.03], "cor2", { r: [90, 0, 0] })),
      ],
    },
  },
  {
    slug: "geta", name: "Geta", slot: "calcado", collection: "festival", freeColors: false, starter: false, price: 140,
    model: {
      v: 1,
      esconde: ["pes"],
      variantes: [{ nome: "Madeira", cor1: "#c89a6a", cor2: "#c2352b", cor3: "#ffffff" }, { nome: "Escura", cor1: "#6b4a3a", cor2: "#2f5fd0", cor3: "#ffffff" }],
      partes: par("pe",
        caixa([0, -0.025, 0.02], [0.125, 0.085, 0.175], "cor3", 0.035),
        caixa([0, -0.078, 0.025], [0.13, 0.024, 0.2], "cor1", 0.008),
        capsula([0.035, -0.035, 0.075], [0.02, 0.08, 0.02], "cor2", { r: [0, 0, 40] }),
        capsula([-0.035, -0.035, 0.075], [0.02, 0.08, 0.02], "cor2", { r: [0, 0, -40] }),
      ),
    },
  },
];

const outros: RoupaDoKit[] = [
  {
    slug: "cachecol-longo", name: "Cachecol longo", slot: "pescoco", collection: "escola", freeColors: true, starter: false, price: 160,
    model: {
      v: 1,
      variantes: [{ nome: "Vermelho", cor1: "#c2352b", cor2: "#ffffff" }, { nome: "Verde", cor1: "#2e8b57", cor2: "#ffd166" }, { nome: "Lilás", cor1: "#b388eb", cor2: "#ffffff" }],
      partes: em("tronco",
        toro([0, 0.245, 0], [0.21, 0.19, 0.075], "cor1", { r: [90, 0, 0] }),
        caixa([0.06, 0.12, 0.11], [0.075, 0.2, 0.03], "cor1", 0.02, { r: [8, 0, -8] }),
        caixa([0.064, 0.06, 0.122], [0.078, 0.02, 0.012], "cor2", 0.004, { r: [8, 0, -8], ...SEM }),
        caixa([0.06, 0.1, 0.12], [0.078, 0.02, 0.012], "cor2", 0.004, { r: [8, 0, -8], ...SEM }),
      ),
    },
  },
  {
    slug: "randoseru", name: "Mochila randoseru", slot: "costas", collection: "escola", freeColors: false, starter: false, price: 260,
    model: {
      v: 1,
      variantes: [{ nome: "Vermelha", cor1: "#c2352b", cor2: "#3a2a3a", cor3: "#ffd166" }, { nome: "Preta", cor1: "#3a2a3a", cor2: "#6b4a3a", cor3: "#4fb3e8" }, { nome: "Lavanda", cor1: "#b388eb", cor2: "#ffffff", cor3: "#f4a6c1" }],
      partes: em("tronco",
        caixa([0, 0.12, -0.155], [0.25, 0.26, 0.13], "cor1", 0.045),
        caixa([0, 0.15, -0.225], [0.255, 0.2, 0.022], "cor1", 0.01),
        esfera([0, 0.06, -0.24], [0.035, 0.035, 0.02], "cor3", { a: "metal" }),
        caixa([0.075, 0.14, 0.1], [0.03, 0.22, 0.016], "cor2", 0.006),
        caixa([-0.075, 0.14, 0.1], [0.03, 0.22, 0.016], "cor2", 0.006),
        toro([0, 0.265, -0.155], [0.08, 0.06, 0.016], "cor2"),
        forma("estrela", [0.14, 0.04, -0.16], [0.05, 0.05, 0.015], "cor3"),
      ),
    },
  },
];

export const KIT_VESTIVEIS_V1: RoupaDoKit[] = [...cabelos, ...cabecas, ...rostos, ...cimas, ...baixos, ...inteiros, ...calcados, ...outros];
