// CÓPIA CONGELADA do kit de vestíveis em blocos, publicado em 2026-12-01 (visual do QG). Só serve ao "Atualizar kit" (catalogo.server.ts),
// que reconhece como antigo tanto o kit v1 quanto este. Não editar. docs/plano-quarto-voxel-chibi.md, passo 15.
// Kit de 30 roupas e acessórios do boneco no visual do QG: tudo de blocos (caixas), cada parte presa a um osso, com
// coordenadas relativas a ele (pivôs em app/lib/mundo/avatar.ts). Nome, slot, coleção, preço, variantes e "esconde" vêm do
// kit antigo congelado (kit-vestiveis-v1.ts), para os looks e inventários salvos continuarem valendo; só as partes mudam.
// Importado pelo catálogo do painel (aba Roupas, "Importar kit" e "Atualizar kit"). Nada de logotipo, nome ou símbolo de
// anime real. docs/plano-quarto-visual-qg.md, "Kit de roupas em blocos".
import { KIT_VESTIVEIS_V1, type RoupaDoKit } from "./kit-vestiveis-v1";
import type { Osso, Parte } from "./modelo";

export type { RoupaDoKit };

type P = Omit<Parte, "osso">;
type V3 = [number, number, number];
const r3 = (n: number) => Math.round(n * 1000) / 1000;
const b = (p: V3, s: V3, c: string, extra: Partial<P> = {}): P => ({ f: "caixa", p, s, c, ...extra });

/** Prende as partes a um osso. */
function em(osso: Osso, ...partes: P[]): Parte[] {
  return partes.map((p) => ({ ...p, osso }));
}

/** O mesmo nos dois lados (braços, pernas, pés): no lado direito o x troca de sinal e o giro em y/z também. */
function par(base: "braco" | "perna" | "pe" | "mao", ...partes: P[]): Parte[] {
  const espelho = (p: P): P => ({ ...p, p: [r3(-p.p[0]), p.p[1], p.p[2]], ...(p.r ? { r: [p.r[0], -p.r[1], -p.r[2]] as V3 } : {}) });
  return [...em(`${base}_e` as Osso, ...partes), ...em(`${base}_d` as Osso, ...partes.map(espelho))];
}

/** Os dois lados de uma parte da cabeça ou do tronco (x e −x, com o giro espelhado). */
function dois(p: P): P[] {
  return [p, { ...p, p: [r3(-p.p[0]), p.p[1], p.p[2]], ...(p.r ? { r: [p.r[0], -p.r[1], -p.r[2]] as V3 } : {}) }];
}

const METAL = { a: "metal" as const };

// ---------- Cabeça: cubo de 0,40 com centro em y 0,22 (de 0,02 a 0,42), frente em z 0,20 ----------

/** Cabelo do QG: placa de cima (encostada no topo da cabeça) e placa de trás. */
const CIMA = b([0, 0.47, -0.01], [0.42, 0.1, 0.42], "cabelo");
const TRAS = b([0, 0.3, -0.17], [0.42, 0.26, 0.1], "cabelo");

// ---------- Tronco: de 0 a 0,60 (y), 0,44 × 0,26; roupa 1 cm maior em cada lado ----------

const TRONCO = (c: string) => b([0, 0.3, 0], [0.46, 0.62, 0.28], c);
const MANGA_CURTA = (c: string) => b([0, -0.08, 0], [0.17, 0.18, 0.2], c);
const MANGA_LONGA = (c: string) => b([0, -0.22, 0], [0.17, 0.45, 0.2], c);
const PERNA_LONGA = (c: string) => b([0, -0.27, 0], [0.22, 0.55, 0.24], c);

const PARTES: Record<string, Parte[]> = {
  // ----- cabelos -----
  "cabelo-curto-espetado": em(
    "cabeca",
    CIMA,
    TRAS,
    b([-0.1, 0.58, -0.08], [0.1, 0.12, 0.1], "cabelo"),
    b([0.1, 0.59, -0.08], [0.1, 0.14, 0.1], "cabelo"),
    b([-0.1, 0.56, 0.08], [0.1, 0.08, 0.1], "cabelo"),
    b([0.1, 0.57, 0.08], [0.1, 0.1, 0.1], "cabelo"),
    b([0, 0.39, 0.205], [0.42, 0.04, 0.03], "cabelo"),
  ),
  "cabelo-longo-liso": em("cabeca", CIMA, b([0, 0.12, -0.18], [0.42, 0.62, 0.1], "cabelo"), ...dois(b([0.215, 0.18, 0.02], [0.04, 0.4, 0.3], "cabelo"))),
  "cabelo-maria-chiquinha": em(
    "cabeca",
    CIMA,
    TRAS,
    ...dois(b([0.27, 0.22, -0.05], [0.12, 0.34, 0.12], "cabelo")),
    ...dois(b([0.24, 0.38, -0.05], [0.07, 0.07, 0.07], "cor1")),
  ),
  "cabelo-coque-hashi": em(
    "cabeca",
    CIMA,
    TRAS,
    b([0, 0.58, -0.12], [0.18, 0.14, 0.16], "cabelo"),
    ...dois(b([0.05, 0.63, -0.12], [0.02, 0.02, 0.32], "cor1", { r: [0, 30, 0] })),
  ),
  "cabelo-franja-reta": em(
    "cabeca",
    CIMA,
    b([0, 0.37, 0.205], [0.42, 0.08, 0.03], "cabelo"),
    ...dois(b([0.215, 0.16, 0.06], [0.04, 0.3, 0.2], "cabelo")),
    b([0, 0.08, -0.18], [0.42, 0.7, 0.1], "cabelo"),
  ),
  "cabelo-rabo-de-cavalo": em(
    "cabeca",
    CIMA,
    TRAS,
    b([0, 0.42, -0.24], [0.08, 0.08, 0.06], "cor1"),
    b([0, 0.2, -0.29], [0.1, 0.4, 0.1], "cabelo", { r: [-15, 0, 0] }),
  ),
  "cabelo-cacheado-volumoso": em(
    "cabeca",
    b([0, 0.46, -0.02], [0.5, 0.14, 0.5], "cabelo"),
    TRAS,
    ...dois(b([0.25, 0.3, -0.02], [0.14, 0.14, 0.14], "cabelo")),
    ...dois(b([0.25, 0.16, -0.08], [0.14, 0.14, 0.14], "cabelo")),
    b([-0.1, 0.24, -0.25], [0.14, 0.14, 0.14], "cabelo"),
    b([0.1, 0.36, -0.25], [0.14, 0.14, 0.14], "cabelo"),
  ),
  // ----- cabeça -----
  "orelhas-de-gato": em("cabeca", ...dois(b([0.13, 0.55, 0], [0.1, 0.12, 0.06], "cor1")), ...dois(b([0.13, 0.54, 0.035], [0.05, 0.07, 0.01], "cor2"))),
  "headphone-de-gato": em(
    "cabeca",
    b([0, 0.545, 0], [0.48, 0.05, 0.08], "cor1"),
    ...dois(b([0.245, 0.4, 0], [0.03, 0.28, 0.05], "cor1")),
    ...dois(b([0.24, 0.22, 0], [0.06, 0.15, 0.15], "cor1")),
    ...dois(b([0.12, 0.6, 0], [0.07, 0.08, 0.05], "cor2")),
  ),
  "laco-grande": em(
    "cabeca",
    b([0.04, 0.56, 0], [0.18, 0.15, 0.06], "cor1", { r: [0, 0, 25] }),
    b([0.22, 0.56, 0], [0.18, 0.15, 0.06], "cor1", { r: [0, 0, -25] }),
    b([0.13, 0.56, 0.01], [0.06, 0.08, 0.07], "cor1"),
  ),
  "chapeu-de-bruxa": em(
    "cabeca",
    b([0, 0.53, 0], [0.62, 0.03, 0.62], "cor1"),
    b([0, 0.605, 0], [0.34, 0.12, 0.34], "cor1"),
    b([0, 0.725, -0.01], [0.26, 0.12, 0.26], "cor1"),
    b([0, 0.845, -0.03], [0.18, 0.12, 0.18], "cor1"),
    b([0, 0.955, -0.07], [0.1, 0.12, 0.1], "cor1", { r: [-15, 0, 0] }),
    b([0, 0.57, 0], [0.35, 0.04, 0.35], "cor2"),
    b([0, 0.57, 0.176], [0.07, 0.05, 0.01], "cor3"),
  ),
  "faixa-ninja": em(
    "cabeca",
    b([0, 0.36, 0], [0.42, 0.07, 0.42], "cor1"),
    b([0, 0.36, 0.212], [0.16, 0.05, 0.01], "cor2", METAL),
    ...dois(b([0.04, 0.29, -0.225], [0.05, 0.18, 0.02], "cor1")),
  ),
  // ----- rosto (olhos nas linhas 6–8 do rosto: y 0,27 a 0,20; colunas 4–5 e 10–11: x ±0,075) -----
  "oculos-redondos": em(
    "cabeca",
    ...dois(b([0.075, 0.29, 0.206], [0.11, 0.02, 0.02], "cor1")),
    ...dois(b([0.075, 0.2, 0.206], [0.11, 0.02, 0.02], "cor1")),
    ...dois(b([0.02, 0.245, 0.206], [0.02, 0.1, 0.02], "cor1")),
    ...dois(b([0.13, 0.245, 0.206], [0.02, 0.1, 0.02], "cor1")),
    ...dois(b([0.205, 0.26, 0.1], [0.01, 0.02, 0.2], "cor1")),
  ),
  "tapa-olho": em("cabeca", b([0.075, 0.235, 0.207], [0.11, 0.11, 0.02], "cor1"), b([0, 0.31, 0], [0.42, 0.02, 0.42], "cor1", { r: [0, 0, -12] })),
  mascara: em("cabeca", b([0, 0.12, 0.207], [0.34, 0.14, 0.02], "cor1"), ...dois(b([0.205, 0.16, 0.1], [0.01, 0.02, 0.2], "cor2"))),
  // ----- cima -----
  camiseta: [...em("tronco", TRONCO("cor1"), b([0, 0.57, 0.142], [0.14, 0.06, 0.005], "cor2")), ...par("braco", MANGA_CURTA("cor1"))],
  "moletom-orelhinhas": [
    ...em(
      "tronco",
      TRONCO("cor1"),
      b([0, 0.12, 0.142], [0.26, 0.12, 0.01], "cor2"),
      b([0, 0.64, -0.12], [0.4, 0.1, 0.12], "cor1"),
      ...dois(b([0.12, 0.72, -0.12], [0.07, 0.07, 0.04], "cor1")),
    ),
    ...par("braco", MANGA_LONGA("cor1"), b([0, -0.43, 0], [0.175, 0.03, 0.205], "cor2")),
  ],
  "uniforme-marinheiro": [
    ...em(
      "tronco",
      TRONCO("cor1"),
      b([0, 0.52, -0.145], [0.4, 0.18, 0.01], "cor2"),
      b([0, 0.615, -0.04], [0.4, 0.012, 0.18], "cor2"),
      ...dois(b([0.06, 0.5, 0.142], [0.04, 0.18, 0.01], "cor2", { r: [0, 0, -25] })),
      b([0, 0.42, 0.15], [0.12, 0.08, 0.03], "cor3"),
    ),
    ...par("braco", MANGA_CURTA("cor1"), b([0, -0.165, 0], [0.175, 0.03, 0.205], "cor2")),
  ],
  gakuran: [
    ...em("tronco", TRONCO("cor1"), b([0, 0.63, 0], [0.26, 0.06, 0.24], "cor1"), ...[0.48, 0.36, 0.24, 0.12].map((y) => b([0, y, 0.142], [0.03, 0.03, 0.01], "cor2", METAL))),
    ...par("braco", MANGA_LONGA("cor1")),
  ],
  haori: [
    ...em(
      "tronco",
      b([0, 0.3, 0], [0.45, 0.61, 0.27], "cor3"),
      ...dois(b([0.13, 0.25, 0.145], [0.2, 0.7, 0.01], "cor1")),
      b([0, 0.25, -0.145], [0.46, 0.7, 0.01], "cor1"),
      ...dois(b([0.235, 0.25, 0], [0.01, 0.7, 0.3], "cor1")),
      ...dois(b([0.13, -0.08, 0.152], [0.2, 0.04, 0.01], "cor2")),
      b([0, -0.08, -0.152], [0.46, 0.04, 0.01], "cor2"),
    ),
    ...par("braco", b([0, -0.21, 0], [0.22, 0.46, 0.24], "cor1")),
  ],
  // ----- baixo (quadril em 0,68; pernas de 0 a −0,54) -----
  "saia-pregueada": em(
    "quadril",
    b([0, -0.06, 0], [0.48, 0.24, 0.3], "cor1"),
    ...[-0.18, -0.06, 0.06, 0.18].map((x) => b([x, -0.06, 0.152], [0.02, 0.24, 0.01], "cor2")),
    b([0, 0.07, 0], [0.47, 0.03, 0.29], "cor1"),
  ),
  shorts: [...em("quadril", b([0, 0.02, 0], [0.46, 0.06, 0.28], "cor2")), ...par("perna", b([0, -0.09, 0], [0.22, 0.18, 0.24], "cor1"))],
  calca: [...em("quadril", b([0, 0.02, 0], [0.46, 0.06, 0.28], "cor1")), ...par("perna", PERNA_LONGA("cor1"), b([0, -0.52, 0], [0.225, 0.04, 0.245], "cor2"))],
  // ----- inteiro -----
  yukata: [
    ...em(
      "tronco",
      TRONCO("cor1"),
      ...dois(b([0.05, 0.47, 0.142], [0.035, 0.26, 0.01], "cor2", { r: [0, 0, -25] })),
      b([0, 0.1, 0], [0.47, 0.12, 0.29], "cor3"),
    ),
    ...par("braco", b([0, -0.22, 0], [0.22, 0.44, 0.24], "cor1")),
    ...par("perna", b([0, -0.27, 0], [0.23, 0.54, 0.25], "cor1")),
  ],
  "traje-piloto-mecha": [
    ...em("tronco", TRONCO("cor1"), b([0, 0.4, 0.15], [0.36, 0.22, 0.04], "cor2")),
    ...par("braco", b([0, -0.22, 0], [0.17, 0.46, 0.2], "cor1"), b([0, 0.02, 0], [0.2, 0.06, 0.22], "cor2")),
    ...par("perna", b([0, -0.27, 0], [0.22, 0.56, 0.24], "cor1"), b([0, -0.3, 0.125], [0.16, 0.06, 0.02], "cor3")),
  ],
  // ----- calçados (pé de −0,14 a 0; frente em z 0,15) -----
  tenis: par("pe", b([0, -0.06, 0.02], [0.22, 0.12, 0.27], "cor1"), b([0, -0.13, 0.02], [0.225, 0.02, 0.275], "cor2"), b([0, -0.09, 0.15], [0.2, 0.06, 0.02], "cor2")),
  // cano mais largo que a perna da calça e do traje (0,22 × 0,24), para não brigar com ela
  botas: par("pe", b([0, -0.07, 0.02], [0.23, 0.14, 0.28], "cor1"), b([0, 0.1, 0], [0.25, 0.2, 0.27], "cor1"), b([0, 0.19, 0], [0.26, 0.04, 0.28], "cor2")),
  geta: par(
    "pe",
    b([0, -0.045, 0.02], [0.21, 0.09, 0.26], "cor3"),
    b([0, -0.105, 0.02], [0.22, 0.03, 0.3], "cor1"),
    b([0, -0.13, 0.11], [0.2, 0.02, 0.04], "cor1"),
    b([0, -0.13, -0.07], [0.2, 0.02, 0.04], "cor1"),
    b([0, -0.005, 0.06], [0.215, 0.012, 0.04], "cor2"),
  ),
  // ----- pescoço e costas -----
  "cachecol-longo": em("tronco", b([0, 0.6, 0], [0.48, 0.08, 0.3], "cor1"), b([0.1, 0.42, 0.155], [0.1, 0.3, 0.03], "cor1"), b([0.1, 0.255, 0.155], [0.1, 0.03, 0.03], "cor2")),
  randoseru: em(
    "tronco",
    b([0, 0.34, -0.21], [0.34, 0.36, 0.16], "cor1"),
    b([0, 0.42, -0.295], [0.35, 0.22, 0.01], "cor1"),
    b([0, 0.315, -0.296], [0.35, 0.02, 0.01], "cor2"),
    b([0, 0.34, -0.302], [0.06, 0.04, 0.01], "cor3", METAL),
    ...dois(b([0.12, 0.38, 0.142], [0.04, 0.36, 0.01], "cor2")),
    ...dois(b([0.12, 0.605, 0], [0.04, 0.01, 0.28], "cor2")),
  ),
};

export const KIT_VESTIVEIS_BLOCOS: RoupaDoKit[] = KIT_VESTIVEIS_V1.map((r) => {
  const partes = PARTES[r.slug];
  if (!partes) throw new Error(`kit-vestiveis: falta o desenho em blocos de ${r.slug}`);
  return { ...r, model: { ...r.model, partes } };
});
