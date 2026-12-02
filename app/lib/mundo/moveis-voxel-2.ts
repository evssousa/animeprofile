// Móveis do kit em cubos, fatia F (os 20 que faltavam; os 8 de maior efeito estão em moveis-voxel.ts). Mesmas regras: cubos de
// 5 cm (ou menores nos objetos pequenos), tons suaves, pegada e alturas de tampo iguais às do kit antigo. Determinístico.
// docs/plano-quarto-voxel-chibi.md, "Fatia F".
import type { Parte } from "./modelo";
import { caixa, cortarArestas, hash, mulberry32, pega, poe, type Grade } from "./voxel";
import { BRANCO, cantos, ESCURO, fabrica, MADEIRA, PRETO, peca, solido, T } from "./moveis-voxel";

type V3 = [number, number, number];
type K = (cor: string, tom?: number) => number;

/** Elipsoide de voxels (centro e raios em voxels). */
function elip(g: Grade, cx: number, cy: number, cz: number, rx: number, ry: number, rz: number, i: number) {
  const [nx, ny, nz] = g.n;
  for (let y = 0; y < ny; y++) for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++)
    if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 + ((z + 0.5 - cz) / rz) ** 2 <= 1) poe(g, x, y, z, i);
}

/** Vidro de caixa (uma só peça, sem cubos). */
const vidro = (p: V3, s: V3): Parte => ({ f: "caixa", p, s, c: "#ffffff", a: "vidro" });

// ---------- futon: 18 × 38 cubos de colchão (1,0 × 2,0 m), deita em 0,2 ----------
function futon(): Parte[] {
  return [
    solido({
      id: "futon",
      n: [18, 4, 38],
      pegada: [20, 40],
      pos: [1, 1, 0],
      tons: [
        { cor: "cor1", rec: "tecido", com: [-1, 1] },
        { cor: BRANCO, rec: "tecido", com: [-1, 1] },
        { cor: "cor2", rec: "liso", com: [] },
      ],
      monta: (g, k) => {
        const c1 = k("cor1"), b = k(BRANCO), c2 = k("cor2");
        caixa(g, 0, 0, 0, 18, 2, 38, b); // colchão
        cantos(g, [0, 0, 0, 18, 2, 38], ["+y", "-x", "+x", "-z", "+z"], b);
        caixa(g, 0, 2, 12, 18, 4, 38, c1); // cobertor
        cantos(g, [0, 2, 12, 18, 4, 38], ["+y", "-x", "+x", "+z"], c1);
        for (const z of [16, 22, 28, 34]) for (let y = 2; y < 4; y++) for (let x = 0; x < 18; x++) if (pega(g, x, y, z) === c1) poe(g, x, y, z, c2); // listras
        caixa(g, 5, 2, 2, 13, 4, 8, b); // travesseiro
        cantos(g, [5, 2, 2, 13, 4, 8], ["+y", "-x", "+x", "-z", "+z"], b);
      },
    }),
  ];
}

// ---------- escrivaninha: 30 × 20 cubos (1,5 × 1,0 m), tampo em 0,76 (cubos de 4,75 cm na vertical) ----------
function escrivaninha(): Parte[] {
  return [
    solido({
      id: "escrivaninha-estudos",
      n: [30, 22, 20],
      pegada: [30, 20],
      pos: [0, 0, 0],
      ty: 0.0475,
      tons: [
        { cor: "cor1", rec: "madeira", com: [1] },
        { cor: "cor2", rec: "liso", com: [] },
      ],
      monta: (g, k) => {
        const c1 = k("cor1"), c2 = k("cor2"), preto = k(PRETO), verm = k("#ef4444"), azul = k("#3b82f6"), amar = k("#ffd166"), branco = k("#ffffff");
        caixa(g, 0, 0, 1, 9, 15, 19, c1); // gaveteiro
        for (const [y0, y1] of [[1, 7], [8, 14]]) {
          caixa(g, 1, y0, 18, 8, y1, 19, c2); // frente das gavetas
          caixa(g, 4, (y0 + y1) >> 1, 18, 6, ((y0 + y1) >> 1) + 1, 19, preto); // puxador
        }
        caixa(g, 28, 0, 1, 30, 15, 19, c1); // lateral da direita
        caixa(g, 9, 4, 1, 28, 12, 2, c1); // painel de trás
        caixa(g, 0, 15, 0, 30, 16, 20, c1); // tampo
        caixa(g, 1, 16, 3, 2, 20, 9, verm); // livros
        caixa(g, 2, 16, 3, 3, 21, 9, azul);
        caixa(g, 3, 16, 3, 4, 20, 9, c2);
        caixa(g, 13, 16, 3, 16, 17, 6, c2); // luminária: base, haste e lâmpada
        caixa(g, 14, 17, 4, 15, 21, 5, c2);
        caixa(g, 13, 21, 3, 16, 22, 6, amar);
        caixa(g, 19, 16, 10, 26, 17, 17, branco); // folha de caderno
      },
    }),
  ];
}

// ---------- mesa de centro com ramen: 20 × 10 cubos (1,0 × 0,5 m), tampo em 0,33 ----------
function mesaRamen(): Parte[] {
  const p = fabrica("mesa-centro-ramen", 20, 10);
  return [
    p("mesa", [20, 7, 10], 0, 0, 0, "cor1", {
      ty: 0.0471,
      rec: "madeira",
      forma: (g) => {
        caixa(g, 0, 0, 0, 20, 7, 10, 0);
        for (const x of [0, 18]) for (const z of [0, 8]) caixa(g, x, 0, z, x + 2, 6, z + 2, 1); // pernas
        caixa(g, 0, 6, 0, 20, 7, 10, 1); // tampo
      },
    }),
    p("tigela", [7, 5, 7], 2.55, 2.55, 0.33, "cor2", {
      t: 0.035,
      rec: "liso",
      forma: (g) => {
        caixa(g, 0, 0, 0, 7, 5, 7, 0);
        for (const [y, r] of [[0, 2.2], [1, 3], [2, 3.5]] as const) for (let z = 0; z < 7; z++) for (let x = 0; x < 7; x++) if ((x + 0.5 - 3.5) ** 2 + (z + 0.5 - 3.5) ** 2 <= r * r) poe(g, x, y, z, 1);
      },
      detalhe: (g, k) => {
        for (let z = 0; z < 7; z++) for (let x = 0; x < 7; x++) if ((x + 0.5 - 3.5) ** 2 + (z + 0.5 - 3.5) ** 2 <= 2.8 * 2.8) poe(g, x, 2, z, k("#e8b26a")); // macarrão
        caixa(g, 2, 3, 2, 4, 4, 4, k("#ffffff")); // ovo
        poe(g, 2, 3, 2, k("#ffd166"));
        caixa(g, 2, 3, 1, 6, 5, 2, k("#2f3b2f")); // alga
      },
    }),
    p("hashi-1", [1, 1, 13], 7.8, 2.4, 0.43, "#c89a6a", { t: 0.02, rec: "liso", r: [0, 20, 0] }),
    p("hashi-2", [1, 1, 13], 8.4, 2.4, 0.43, "#c89a6a", { t: 0.02, rec: "liso", r: [0, 20, 0] }),
  ];
}

// ---------- zabuton: almofada de 9 × 9 cubos (0,45 m), 8 cm de altura ----------
function zabuton(): Parte[] {
  const p = fabrica("zabuton", 10, 10);
  return [
    p("almofada", [9, 2, 9], 0.5, 0.5, 0, "cor1", {
      ty: 0.04,
      forma: (g) => cortarArestas(g, 1, ["x", "z"]),
      detalhe: (g, k) => {
        for (const [x, z] of [[0, 0], [8, 0], [0, 8], [8, 8]]) poe(g, x, 0, z, k("cor2")); // borlas nos cantos
        poe(g, 4, 1, 4, k("cor2")); // botão do meio
      },
    }),
  ];
}

// ---------- estante de mangás: 30 × 10 cubos (1,5 × 0,5 m), 1,6 m de altura ----------
function estante(): Parte[] {
  return [
    solido({
      id: "estante-mangas",
      n: [30, 32, 8],
      pegada: [30, 8],
      pos: [0, 0, 0],
      tons: [
        { cor: "cor1", rec: "madeira", com: [1] },
        { cor: "cor2", rec: "liso", com: [] },
      ],
      monta: (g, k) => {
        const c1 = k("cor1"), c2 = k("cor2");
        const lombadas = ["#ef4444", "#3b82f6", "#f59e0b", "#10b981", "#a855f7"].map((c) => k(c));
        caixa(g, 0, 0, 0, 2, 32, 8, c1); // laterais
        caixa(g, 28, 0, 0, 30, 32, 8, c1);
        caixa(g, 2, 0, 0, 28, 32, 1, c2); // fundo
        for (const y of [0, 10, 21, 31]) caixa(g, 2, y, 1, 28, y + 1, 8, c1); // prateleiras
        [[1, 10], [11, 21], [22, 31]].forEach(([y0, y1], fila) => {
          const sorteio = mulberry32(hash(`estante:${fila}`));
          let x = 2;
          while (x < 27) {
            const larg = 2 + Math.floor(sorteio() * 2);
            if (sorteio() < 0.12) {
              x += 1; // vão entre os livros
              continue;
            }
            const alt = Math.min(y1 - y0 - 1, 5 + Math.floor(sorteio() * 4));
            caixa(g, x, y0, 3, Math.min(x + larg, 27), y0 + alt, 7, lombadas[Math.floor(sorteio() * 5)]);
            x += larg;
          }
        });
      },
    }),
  ];
}

// ---------- vitrine de figures: 20 × 10 cubos (1,0 × 0,5 m), 1,8 m de altura ----------
function figure(slug: string, id: string, cx: number, y0: number, corpo: string, extra: string, chapeu: boolean): Parte {
  const p = fabrica(slug, 20, 10);
  return p(id, [6, chapeu ? 12 : 10, 6], 10 + (cx - 0.105) / T, 2.9, y0, corpo, {
    t: 0.035,
    rec: "liso",
    forma: (g, k) => {
      caixa(g, 0, 0, 0, 6, 12, 6, 0);
      caixa(g, 0, 0, 0, 6, 1, 6, k("#ffffff")); // base
      caixa(g, 1, 1, 1, 5, 5, 5, 1); // corpo
      caixa(g, 1, 5, 1, 5, 9, 5, k("#fcd5bf")); // cabeça
      caixa(g, 1, 8, 1, 5, 9, 5, k(extra)); // cabelo
      if (chapeu) {
        caixa(g, 0, 9, 0, 6, 10, 6, k(extra)); // aba
        caixa(g, 1, 10, 1, 5, 11, 5, k(extra));
        caixa(g, 2, 11, 2, 4, 12, 4, k(extra));
      }
      for (const x of [2, 4]) poe(g, x, 6, 4, k(ESCURO)); // olhos na frente
    },
  });
}

function vitrine(): Parte[] {
  const p = fabrica("vitrine-figures", 20, 10);
  return [
    p("estrutura", [20, 36, 10], 0, 0, 0, "cor1", {
      rec: "liso",
      forma: (g) => {
        caixa(g, 0, 0, 0, 20, 36, 10, 0);
        caixa(g, 0, 0, 1, 1, 36, 9, 1); // laterais
        caixa(g, 19, 0, 1, 20, 36, 9, 1);
        caixa(g, 0, 0, 0, 20, 1, 10, 1); // base e tampa
        caixa(g, 0, 35, 0, 20, 36, 10, 1);
        caixa(g, 1, 1, 0, 19, 35, 1, 1); // fundo
        for (const y of [9, 18, 27]) caixa(g, 1, y, 1, 19, y + 1, 9, 1); // prateleiras
      },
    }),
    p("luz", [16, 1, 1], 2, 8, 1.7, "#fff1a8", { rec: "liso", a: "luz" }),
    figure("vitrine-figures", "figure-1", -0.2, 0.05, PRETO, "#ff8c42", true),
    figure("vitrine-figures", "figure-2", 0.15, 0.5, "#6a4fc4", "#6a4fc4", true),
    figure("vitrine-figures", "figure-3", -0.1, 0.95, "#ffffff", "#4fb3e8", false),
    vidro([0, 0.9, 0.235], [0.9, 1.7, 0.01]),
  ];
}

// ---------- gashapon: 8 × 8 cubos de máquina (0,4 m), globo de vidro em cima ----------
function gashapon(): Parte[] {
  const p = fabrica("gashapon", 10, 10);
  const cap = (g: Grade, k: K, cores: string[]) => {
    [[1, 0, 1], [5, 0, 3], [3, 2, 6], [6, 2, 1], [2, 4, 3], [5, 4, 5]].forEach(([x, y, z], i) => caixa(g, x, y, z, x + 2, y + 2, z + 2, k(cores[i])));
  };
  return [
    p("maquina", [8, 14, 8], 1, 1, 0, "cor1", {
      rec: "liso",
      detalhe: (g, k) => {
        caixa(g, 1, 8, 7, 7, 11, 8, k("cor2")); // painel
        caixa(g, 3, 2, 7, 5, 4, 8, k("#1f2937")); // boca da cápsula
        caixa(g, 3, 5, 7, 5, 7, 8, k("cor2")); // botão
        poe(g, 4, 6, 7, k("#ffffff"));
      },
    }),
    vidro([0, 0.88, 0], [0.36, 0.36, 0.36]),
    p("capsulas", [10, 10, 10], 1.5, 1.5, 0.75, "#ef4444", {
      t: 0.035,
      rec: "liso",
      forma: (g, k) => {
        caixa(g, 0, 0, 0, 10, 10, 10, 0);
        cap(g, k, ["#ef4444", "#3b82f6", "#f59e0b", "#10b981", "#a855f7", "#ff6f91"]);
      },
    }),
    p("tampa", [8, 2, 8], 1, 1, 1.06, "cor1", {
      rec: "liso",
      forma: (g, k) => {
        caixa(g, 0, 1, 0, 8, 2, 8, 0);
        caixa(g, 3, 1, 3, 5, 2, 5, k("cor2"));
      },
    }),
  ];
}

// ---------- maquete de robô: 10 × 8 cubos de 3,5 cm sobre uma base preta ----------
function robo(): Parte[] {
  return [
    solido({
      id: "maquete-robo",
      t: 0.035,
      n: [10, 20, 8],
      pegada: [10, 10],
      pos: [1.5, 2.2, 0],
      tons: [
        { cor: "cor1", rec: "liso", com: [1] },
        { cor: "cor2", rec: "liso", com: [] },
        { cor: PRETO, rec: "liso", com: [] },
      ],
      monta: (g, k) => {
        const c1 = k("cor1"), c2 = k("cor2"), preto = k(PRETO);
        caixa(g, 0, 0, 0, 10, 1, 8, preto); // base
        caixa(g, 2, 1, 1, 5, 2, 6, c2); // pés
        caixa(g, 5, 1, 1, 8, 2, 6, c2);
        caixa(g, 2, 2, 2, 4, 7, 5, c1); // pernas
        caixa(g, 6, 2, 2, 8, 7, 5, c1);
        caixa(g, 2, 7, 1, 8, 13, 6, c1); // tronco
        caixa(g, 3, 9, 6, 7, 12, 7, c2); // painel do peito
        caixa(g, 0, 8, 2, 2, 13, 5, c1); // braços
        caixa(g, 8, 8, 2, 10, 13, 5, c1);
        caixa(g, 0, 13, 2, 2, 15, 5, c2); // ombreiras
        caixa(g, 8, 13, 2, 10, 15, 5, c2);
        caixa(g, 3, 13, 1, 7, 18, 6, c1); // cabeça
        caixa(g, 4, 18, 3, 5, 20, 4, c2); // antena
      },
    }),
    peca({ id: "maquete-robo:viseira", n: [4, 2, 1], pegada: [10, 10], pos: [3.6, 6.4, 0.525], t: 0.035, cor: "#4fb3e8", rec: "liso", a: "luz" }),
  ];
}

// ---------- PC com LED: 4 × 9 × 9 cubos (0,2 × 0,45 × 0,45 m) ----------
function pc(): Parte[] {
  const p = fabrica("pc-led", 10, 10);
  return [
    p("gabinete", [4, 9, 9], 3, 0.5, 0, "cor1", {
      rec: "liso",
      detalhe: (g, k) => {
        caixa(g, 0, 1, 8, 3, 8, 9, k(PRETO)); // grade da frente
        caixa(g, 3, 1, 1, 4, 8, 8, k("#1f2937")); // vidro da lateral
      },
    }),
    p("faixa", [1, 7, 1], 7, 8.5, 0.05, "cor2", { rec: "liso", a: "luz" }),
    p("ventoinha-1", [1, 3, 3], 7, 3.8, 0.35, "cor2", { t: 0.04, rec: "liso", a: "luz", forma: (g) => poe(g, 0, 1, 1, 0) }),
    p("ventoinha-2", [1, 3, 3], 7, 3.8, 0.12, "cor2", { t: 0.04, rec: "liso", a: "luz", forma: (g) => poe(g, 0, 1, 1, 0) }),
    p("botao", [1, 1, 1], 4.5, 9.5, 0.4, "cor2", { t: 0.03, rec: "liso", a: "luz" }),
  ];
}

// ---------- tapete de controle: 40 × 30 cubos (2,0 × 1,5 m), 2 cm de espessura ----------
function tapeteControle(): Parte[] {
  const p = fabrica("tapete-controle", 40, 30);
  return [
    p("base", [40, 1, 30], 0, 0, 0, "cor1", {
      ty: 0.02,
      rec: "liso",
      forma: (g, k) => {
        const [c2, verm, azul, amar, verde] = [k("cor2"), k("#ef4444"), k("#3b82f6"), k("#f59e0b"), k("#10b981")];
        caixa(g, 0, 0, 0, 40, 1, 30, 0);
        caixa(g, 2, 0, 2, 38, 1, 20, 1); // corpo
        cantos(g, [2, 0, 2, 38, 1, 20], ["-x", "+x", "-z", "+z"], 1);
        for (const [x0, x1] of [[3, 13], [27, 37]] as const) {
          caixa(g, x0, 0, 20, x1, 1, 24, 1); // cabos do controle, mais estreitos para baixo
          caixa(g, x0 + 1, 0, 24, x1 - 1, 1, 27, 1);
          caixa(g, x0 + 2, 0, 27, x1 - 2, 1, 29, 1);
        }
        caixa(g, 7, 0, 9, 14, 1, 12, c2); // cruzeta
        caixa(g, 9, 0, 7, 12, 1, 14, c2);
        caixa(g, 16, 0, 12, 19, 1, 13, c2); // select e start
        caixa(g, 21, 0, 12, 24, 1, 13, c2);
        for (const [x, z, c] of [[30, 7, verm], [34, 11, azul], [30, 15, amar], [26, 11, verde]] as const) // botões
          for (let zz = z - 2; zz <= z + 1; zz++) for (let xx = x - 2; xx <= x + 1; xx++) if ((xx + 0.5 - x) ** 2 + (zz + 0.5 - z) ** 2 <= 2.6) poe(g, xx, 0, zz, c);
      },
    }),
  ];
}

// ---------- luminária da lua: 8 × 5 cubos de haste e uma lua crescente que brilha ----------
function luminariaLua(): Parte[] {
  const p = fabrica("luminaria-lua", 10, 10);
  return [
    p("haste", [8, 21, 5], 2.5, 2.5, 0, "cor1", {
      rec: "liso",
      forma: (g) => {
        caixa(g, 0, 0, 0, 8, 21, 5, 0);
        caixa(g, 0, 0, 0, 5, 1, 5, 1); // base
        cantos(g, [0, 0, 0, 5, 1, 5], ["-x", "+x", "-z", "+z"], 1);
        caixa(g, 2, 1, 2, 3, 20, 3, 1); // haste
        caixa(g, 2, 20, 2, 7, 21, 3, 1); // braço
      },
    }),
    p("lua", [6, 8, 2], 4.5, 4, 1, "#fff1a8", {
      rec: "liso",
      a: "luz",
      forma: (g) => {
        caixa(g, 0, 0, 0, 6, 8, 2, 0);
        for (let y = 0; y < 8; y++) for (let x = 0; x < 6; x++)
          if ((x + 0.5 - 3) ** 2 + (y + 0.5 - 4) ** 2 <= 3.7 ** 2 && (x + 0.5 - 4.6) ** 2 + (y + 0.5 - 4) ** 2 > 3 ** 2) caixa(g, x, y, 0, x + 1, y + 1, 2, 1);
      },
    }),
  ];
}

// ---------- lanterna chochin: 7 × 12 × 7 cubos de lanterna que brilha sobre uma haste ----------
function lanterna(): Parte[] {
  const p = fabrica("lanterna-chochin", 10, 10);
  return [
    p("haste", [7, 17, 7], 1.5, 1.5, 0, PRETO, {
      rec: "liso",
      forma: (g) => {
        caixa(g, 0, 0, 0, 7, 17, 7, 0);
        caixa(g, 0, 0, 0, 7, 1, 7, 1); // base
        cantos(g, [0, 0, 0, 7, 1, 7], ["-x", "+x", "-z", "+z"], 1);
        caixa(g, 3, 1, 3, 4, 17, 4, 1); // haste
      },
    }),
    p("lanterna", [7, 12, 7], 1.5, 1.5, 0.8, "cor1", {
      rec: "liso",
      a: "luz",
      forma: (g) => {
        caixa(g, 0, 0, 0, 7, 12, 7, 0);
        elip(g, 3.5, 5.5, 3.5, 3.5, 4.6, 3.5, 1);
      },
      detalhe: (g, k) => {
        for (const y of [2, 9]) for (let z = 0; z < 7; z++) for (let x = 0; x < 7; x++) if (pega(g, x, y, z)) poe(g, x, y, z, k("cor1", -2)); // aros escuros
        poe(g, 3, 11, 3, k(PRETO)); // argola de cima
      },
    }),
  ];
}

// ---------- bonsai: 8 × 10 × 6 cubos (0,4 × 0,5 × 0,3 m) ----------
function bonsai(): Parte[] {
  return [
    solido({
      id: "bonsai",
      n: [8, 10, 6],
      pegada: [10, 10],
      pos: [1, 2, 0],
      tons: [
        { cor: "cor1", rec: "liso", com: [1] },
        { cor: "cor2", rec: "liso", com: [-1, 1] },
        { cor: "#6b4a3a", rec: "liso", com: [] },
      ],
      monta: (g, k) => {
        const vaso = k("cor1"), copa = k("cor2"), tronco = k("#6b4a3a"), terra = k("#5a3b2a");
        caixa(g, 0, 0, 0, 8, 2, 6, vaso);
        cantos(g, [0, 0, 0, 8, 2, 6], ["-x", "+x", "-z", "+z"], vaso);
        caixa(g, 1, 1, 1, 7, 2, 5, terra);
        for (const [x, y] of [[4, 2], [4, 3], [5, 4], [4, 5], [4, 6]]) caixa(g, x, y, 2, x + 1, y + 1, 3, tronco);
        elip(g, 2.5, 7, 3, 2.4, 1.6, 2.4, copa);
        elip(g, 6, 5.5, 3.2, 2.1, 1.5, 2.2, copa);
        elip(g, 4, 8.6, 3, 1.9, 1.4, 1.9, copa);
      },
    }),
  ];
}

// ---------- maneki-neko: gato de 10 × 12 × 6 cubos de 3,5 cm ----------
function manekiNeko(): Parte[] {
  return [
    solido({
      id: "maneki-neko",
      t: 0.035,
      n: [10, 12, 6],
      pegada: [10, 10],
      pos: [1.5, 2.9, 0],
      tons: [
        { cor: "cor1", rec: "liso", com: [-1, 1] },
        { cor: "cor2", rec: "liso", com: [] },
      ],
      monta: (g, k) => {
        const c1 = k("cor1"), c2 = k("cor2");
        caixa(g, 1, 0, 1, 7, 5, 5, c1); // corpo
        cantos(g, [1, 0, 1, 7, 5, 5], ["-x", "+x", "-z", "+z"], c1);
        caixa(g, 1, 5, 1, 7, 6, 5, c2); // coleira
        caixa(g, 0, 6, 0, 8, 10, 6, c1); // cabeça
        cantos(g, [0, 6, 0, 8, 10, 6], ["+y", "-x", "+x"], c1);
        caixa(g, 1, 10, 2, 3, 12, 4, c1); // orelhas
        caixa(g, 5, 10, 2, 7, 12, 4, c1);
        caixa(g, 7, 4, 2, 10, 9, 4, c1); // pata levantada
        caixa(g, 3, 1, 5, 5, 4, 6, k("#ffd166")); // moeda na barriga
        for (const x of [2, 5]) caixa(g, x, 8, 5, x + 1, 9, 6, k(ESCURO)); // olhos
        poe(g, 3, 7, 5, k("#ff6f91")); // nariz
        poe(g, 4, 7, 5, k("#ff6f91"));
      },
    }),
  ];
}

// ---------- pôster: moldura de cubos (17 × 24) com a imagem do dono no meio ----------
function poster(): Parte[] {
  const p = fabrica("poster-anime", 17, 0);
  return [
    p("moldura", [17, 24, 1], 0, 0, 0.17, "cor1", {
      rec: "madeira",
      forma: (g) => {
        caixa(g, 0, 0, 0, 17, 24, 1, 0);
        caixa(g, 0, 0, 0, 17, 1, 1, 1);
        caixa(g, 0, 23, 0, 17, 24, 1, 1);
        caixa(g, 0, 0, 0, 1, 24, 1, 1);
        caixa(g, 16, 0, 0, 17, 24, 1, 1);
      },
    }),
    { f: "plano", p: [0, 0.75, 0.022], s: [0.74, 1.06, 0.01], c: "cor2", img: true },
  ];
}

// ---------- janela com noren: moldura de 26 × 24 cubos, céu e prédios, rod e cortina ----------
function janela(): Parte[] {
  const p = fabrica("janela-noren", 30, 0);
  const predios = (g: Grade, k: K) => {
    const cor = [k("#4a2f5e"), k("#3b2a4f")];
    let x = 0;
    let n = 0;
    while (x < 22) {
      const h = hash(`janela:${n}`);
      const larg = 3 + (h % 3);
      const alt = 3 + ((h >> 3) % 5);
      caixa(g, x, 0, 0, Math.min(x + larg, 22), alt, 1, cor[n % 2]);
      x += larg;
      n++;
    }
  };
  return [
    p("moldura", [26, 24, 2], 2, 0, 0.2, BRANCO, {
      rec: "liso",
      forma: (g) => {
        caixa(g, 0, 0, 0, 26, 24, 2, 0);
        caixa(g, 0, 0, 0, 26, 2, 2, 1);
        caixa(g, 0, 22, 0, 26, 24, 2, 1);
        caixa(g, 0, 0, 0, 2, 24, 2, 1);
        caixa(g, 24, 0, 0, 26, 24, 2, 1);
        caixa(g, 12, 0, 0, 14, 24, 2, 1); // divisória do meio
      },
    }),
    p("ceu", [22, 20, 1], 4, 0, 0.3, "#ffb38a", {
      rec: "liso",
      a: "luz",
      forma: (g, k) => {
        caixa(g, 0, 13, 0, 22, 20, 1, k("#c9798a")); // alto mais rosado
        caixa(g, 16, 14, 0, 19, 17, 1, k("#fff3c4")); // sol
      },
    }),
    p("predios", [22, 8, 1], 4, 0.5, 0.3, "#4a2f5e", {
      rec: "liso",
      forma: (g, k) => {
        caixa(g, 0, 0, 0, 22, 8, 1, 0);
        predios(g, k);
      },
    }),
    p("janelinhas", [22, 8, 1], 4, 0.6, 0.3, "#ffe08a", {
      rec: "liso",
      a: "luz",
      forma: (g) => {
        caixa(g, 0, 0, 0, 22, 8, 1, 0);
        for (const [x, y] of [[1, 1], [2, 3], [6, 1], [8, 2], [11, 1], [12, 4], [16, 2], [19, 1], [20, 3]]) poe(g, x, y, 0, 1);
      },
    }),
    p("vara", [28, 1, 1], 1, 0.5, 1.4, MADEIRA, { rec: "madeira" }),
    p("noren-e", [13, 9, 1], 1.5, 0.6, 1.0, "cor1", {
      rec: "tecido",
      detalhe: (g, k) => caixa(g, 0, 1, 0, 13, 2, 1, k("cor2")),
    }),
    p("noren-d", [13, 9, 1], 15.5, 0.6, 1.0, "cor1", {
      rec: "tecido",
      detalhe: (g, k) => caixa(g, 0, 1, 0, 13, 2, 1, k("cor2")),
    }),
  ];
}

// ---------- pilha de mangás: 6 livros de 5 × 1 × 4 cubos de 4 cm, um sobre o outro, girados ----------
function pilha(): Parte[] {
  const p = fabrica("pilha-mangas", 10, 10);
  const cores: [string, number][] = [["cor1", 3], ["cor2", -4], ["#ffd166", 5], ["#ffffff", -2], ["cor1", 4], ["cor2", -5]];
  return cores.map(([c, g], i) =>
    p(`livro-${i}`, [5, 1, 4], 3, 3.4, i * 0.04, c, {
      t: 0.04,
      rec: "liso",
      r: [0, g, 0],
      detalhe: (gr, k) => {
        for (let x = 0; x < 5; x++) poe(gr, x, 0, 0, k("#fff7e6")); // folhas do lado
      },
    }),
  );
}

// ---------- luminária de cogumelo: base e talo brancos, chapéu que brilha com pintas ----------
function cogumelo(): Parte[] {
  const p = fabrica("luminaria-cogumelo", 10, 10);
  return [
    p("talo", [6, 5, 6], 2.9, 2.9, 0, "#ffffff", {
      t: 0.035,
      rec: "liso",
      forma: (g) => {
        caixa(g, 0, 0, 0, 6, 5, 6, 0);
        caixa(g, 0, 0, 0, 6, 1, 6, 1);
        cantos(g, [0, 0, 0, 6, 1, 6], ["-x", "+x", "-z", "+z"], 1);
        caixa(g, 2, 1, 2, 4, 5, 4, 1);
      },
    }),
    p("chapeu", [9, 5, 9], 1.85, 1.85, 0.175, "cor1", {
      t: 0.035,
      rec: "liso",
      a: "luz",
      forma: (g) => {
        caixa(g, 0, 0, 0, 9, 5, 9, 0);
        elip(g, 4.5, 0, 4.5, 4.5, 4.9, 4.5, 1);
      },
      detalhe: (g, k) => {
        for (const [x, y, z] of [[2, 3, 4], [6, 2, 3], [4, 4, 6], [5, 3, 7], [3, 2, 1]]) if (pega(g, x, y, z)) poe(g, x, y, z, k("#ffffff"));
        poe(g, 4, 4, 4, k("#ffffff"));
      },
    }),
  ];
}

// ---------- figure de maga: chibi de 8 × 13 × 6 cubos de 3,5 cm, com chapéu de degraus e cajado ----------
function maga(): Parte[] {
  return [
    solido({
      id: "figure-maga",
      t: 0.035,
      n: [8, 13, 6],
      pegada: [10, 10],
      pos: [2.2, 2.9, 0],
      tons: [
        { cor: "cor1", rec: "liso", com: [] },
        { cor: "cor2", rec: "liso", com: [] },
        { cor: "#ffffff", rec: "liso", com: [] },
      ],
      monta: (g, k) => {
        const c1 = k("cor1"), c2 = k("cor2"), branco = k("#ffffff"), pele = k("#fcd5bf");
        caixa(g, 0, 0, 0, 6, 1, 6, branco); // base
        caixa(g, 1, 1, 1, 5, 5, 5, c1); // vestido
        caixa(g, 1, 5, 1, 5, 9, 5, pele); // cabeça
        caixa(g, 1, 8, 1, 5, 9, 5, c2); // franja
        caixa(g, 0, 9, 0, 6, 10, 6, c1); // aba do chapéu
        caixa(g, 1, 10, 1, 5, 11, 5, c1);
        caixa(g, 2, 11, 2, 4, 12, 4, c1);
        caixa(g, 3, 12, 3, 4, 13, 4, c1);
        for (const x of [2, 4]) poe(g, x, 6, 4, k(ESCURO)); // olhos
        caixa(g, 6, 1, 3, 7, 10, 4, k("#8a5d36")); // cajado
        caixa(g, 6, 10, 3, 8, 12, 4, k("#ffd166")); // estrela
      },
    }),
  ];
}

// ---------- despertador de gato: 10 × 10 × 4 cubos de 2 cm ----------
function despertador(): Parte[] {
  return [
    solido({
      id: "despertador-gato",
      t: 0.02,
      n: [10, 10, 4],
      pegada: [10, 10],
      pos: [3, 4.2, 0],
      tons: [
        { cor: "cor1", rec: "liso", com: [1] },
        { cor: "#ffffff", rec: "liso", com: [] },
      ],
      monta: (g, k) => {
        const c1 = k("cor1"), branco = k("#ffffff"), preto = k(PRETO), amar = k("#ffd166"), escuro = k(ESCURO);
        for (const x of [2, 6]) caixa(g, x, 0, 1, x + 2, 1, 3, preto); // pezinhos
        caixa(g, 1, 1, 0, 9, 8, 4, c1); // corpo
        caixa(g, 2, 2, 3, 8, 7, 4, branco); // mostrador
        caixa(g, 5, 4, 3, 6, 7, 4, escuro); // ponteiros
        caixa(g, 5, 4, 3, 7, 5, 4, escuro);
        caixa(g, 2, 8, 1, 4, 10, 3, c1); // orelhas
        caixa(g, 6, 8, 1, 8, 10, 3, c1);
        caixa(g, 0, 8, 0, 2, 10, 2, amar); // sinos
        caixa(g, 8, 8, 0, 10, 10, 2, amar);
      },
    }),
  ];
}

export const MOVEIS_VOXEL_F: Record<string, Parte[]> = {
  futon: futon(),
  "escrivaninha-estudos": escrivaninha(),
  "mesa-centro-ramen": mesaRamen(),
  zabuton: zabuton(),
  "estante-mangas": estante(),
  "vitrine-figures": vitrine(),
  gashapon: gashapon(),
  "maquete-robo": robo(),
  "pc-led": pc(),
  "tapete-controle": tapeteControle(),
  "luminaria-lua": luminariaLua(),
  "lanterna-chochin": lanterna(),
  bonsai: bonsai(),
  "maneki-neko": manekiNeko(),
  "poster-anime": poster(),
  "janela-noren": janela(),
  "pilha-mangas": pilha(),
  "luminaria-cogumelo": cogumelo(),
  "figure-maga": maga(),
  "despertador-gato": despertador(),
};
