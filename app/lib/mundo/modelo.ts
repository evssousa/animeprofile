// Formato dos itens do mundo otaku (móveis, objetos de parede e, na entrega 2, roupas): uma lista de partes com formas
// arredondadas, descrita em JSON e montada no navegador. docs/plano-quarto-otaku.md, "O formato JSON".
// Puro (sem three): o servidor usa para validar, o 3D para desenhar.
import { z } from "zod";

// "cunha" (visual do QG) e "voxel" (voxel chibi) entraram no fim: a ordem não muda o que está salvo.
export const FORMAS = ["caixa", "capsula", "esfera", "toro", "cone", "cilindro", "perfil", "forma", "plano", "cunha", "voxel"] as const;
export type Forma = (typeof FORMAS)[number];

export const DESENHOS = ["estrela", "coracao", "gota", "lua", "nuvem", "folha", "onigiri", "petala", "raio"] as const;
export type Desenho = (typeof DESENHOS)[number];

export const ACABAMENTOS = ["toon", "brilho", "metal", "vidro", "luz"] as const;
export type Acabamento = (typeof ACABAMENTOS)[number];

export const OSSOS = ["raiz", "quadril", "tronco", "cabeca", "braco_e", "braco_d", "mao_e", "mao_d", "perna_e", "perna_d", "pe_e", "pe_d"] as const;
export type Osso = (typeof OSSOS)[number];

export const PARTES_DO_CORPO = ["cabeca", "tronco", "bracos", "pernas", "pes"] as const;
export type ParteDoCorpo = (typeof PARTES_DO_CORPO)[number];

export const CORES_NOMEADAS = ["cor1", "cor2", "cor3", "pele", "cabelo"] as const;

const HEX = /^#[0-9a-fA-F]{6}$/;
const cor = z.union([z.string().regex(HEX), z.enum(CORES_NOMEADAS)]);
const coord = z.number().min(-3).max(3);
const tamanho = z.number().min(0.005).max(3);
const vec3 = z.tuple([coord, coord, coord]);

/** Grade de cubinhos de uma parte "voxel". `d` é RLE: "<qtd opcional><char>"; "." vazio, "a".."h" = pal[0..7]. */
export const voxSchema = z.object({
  t: z.number().min(0.01).max(0.2), // lado do voxel (x e z)
  ty: z.number().min(0.005).max(0.2).optional(), // altura do voxel (sem: igual a t)
  n: z.tuple([z.number().int().min(1).max(48), z.number().int().min(1).max(48), z.number().int().min(1).max(48)]),
  pal: z.array(z.object({ c: cor, t: z.number().int().min(-3).max(3) })).min(1).max(8),
  d: z.string().max(40_000),
});
export type Vox = z.infer<typeof voxSchema>;

/** Expande o RLE para um Uint8Array (0 = vazio, 1..8 = paleta); null se o texto for inválido ou não tiver `total` voxels. */
export function expandirVoxels(d: string, total: number): Uint8Array | null {
  const out = new Uint8Array(total);
  let i = 0;
  let k = 0;
  while (k < d.length) {
    let q = 0;
    let temQ = false;
    while (k < d.length && d[k] >= "0" && d[k] <= "9") {
      q = q * 10 + (d.charCodeAt(k) - 48);
      temQ = true;
      k++;
      if (q > total) return null;
    }
    if (k >= d.length) return null;
    const ch = d[k++];
    const v = ch === "." ? 0 : ch >= "a" && ch <= "h" ? ch.charCodeAt(0) - 96 : -1;
    if (v < 0) return null;
    const n = temQ ? q : 1;
    if (n < 1 || i + n > total) return null;
    if (v) out.fill(v, i, i + n);
    i += n;
  }
  return i === total ? out : null;
}

/** Comprime índices (0 = vazio, 1..8 = paleta) no RLE do formato. */
export function comprimirVoxels(v: ArrayLike<number>): string {
  let out = "";
  let i = 0;
  while (i < v.length) {
    let j = i + 1;
    while (j < v.length && v[j] === v[i]) j++;
    const q = j - i;
    out += (q > 1 ? String(q) : "") + (v[i] === 0 ? "." : String.fromCharCode(96 + v[i]));
    i = j;
  }
  return out;
}

const mistura = (hex: string, alvo: string, k: number) => {
  const a = parseInt(hex.slice(1), 16);
  const b = parseInt(alvo.slice(1), 16);
  const c = (sh: number) => Math.round(((a >> sh) & 255) * (1 - k) + ((b >> sh) & 255) * k);
  return `#${((1 << 24) | (c(16) << 16) | (c(8) << 8) | c(0)).toString(16).slice(1)}`;
};

/** Cor de um cubinho com o tom da paleta (−3 a +3): claro puxa para creme, escuro para roxo. */
export function corComTom(hex: string, t: number): string {
  if (!t) return hex;
  return t > 0 ? mistura(hex, "#fff1d6", 0.12 * t) : mistura(hex, "#2a2440", 0.14 * -t);
}

export const parteSchema = z
  .object({
    f: z.enum(FORMAS),
    p: vec3,
    s: z.tuple([tamanho, tamanho, tamanho]),
    r: z.tuple([z.number(), z.number(), z.number()]).optional(), // graus
    rr: z.number().min(0).max(1.5).optional(),
    /** Número de lados do cilindro e do cone (3 a 32; sem: 24, redondo). Ignorado nas outras formas. */
    n: z.number().int().min(3).max(32).optional(),
    pts: z.array(z.tuple([z.number().min(0).max(3), z.number().min(-3).max(3)])).min(2).max(16).optional(),
    d: z.enum(DESENHOS).optional(),
    c: cor,
    a: z.enum(ACABAMENTOS).optional(),
    /** Só na forma "voxel". */
    vox: voxSchema.optional(),
    sc: z.literal(false).optional(),
    img: z.literal(true).optional(),
    osso: z.enum(OSSOS).optional(),
  })
  .superRefine((p, ctx) => {
    if (p.f === "perfil" && !p.pts) ctx.addIssue({ code: "custom", message: "Perfil precisa dos pontos (pts)." });
    if (p.f === "forma" && !p.d) ctx.addIssue({ code: "custom", message: "Forma precisa do desenho (d)." });
    if (p.f === "voxel") {
      if (!p.vox) ctx.addIssue({ code: "custom", message: "Voxel precisa da grade (vox)." });
      else {
        const { t, ty, n, pal, d } = p.vox;
        const total = n[0] * n[1] * n[2];
        if (total > 24_000) ctx.addIssue({ code: "custom", message: "A grade passa de 24.000 cubinhos." });
        else {
          const v = expandirVoxels(d, total);
          if (!v) ctx.addIssue({ code: "custom", message: "Os cubinhos (d) não batem com o tamanho da grade." });
          else if (v.some((i) => i > pal.length)) ctx.addIssue({ code: "custom", message: "Cubinho com cor fora da paleta." });
        }
        const esperado = [n[0] * t, n[1] * (ty ?? t), n[2] * t];
        if (esperado.some((e, i) => Math.abs(e - p.s[i]) > 1e-6)) ctx.addIssue({ code: "custom", message: "O tamanho (s) não bate com a grade." });
      }
    }
    // "rr" maior que a metade do menor lado é aceito e reduzido ao desenhar (placas finas com cantos redondos).
  });
export type Parte = z.infer<typeof parteSchema>;

export const pontoSchema = z.object({
  tipo: z.enum(["sentar", "deitar", "usar"]),
  p: vec3,
  r: z.number(), // graus, para onde o boneco olha
  acao: z.record(z.string(), z.string()).optional(), // reservado ("portas" do mundo), ignorado por enquanto
});
export type Ponto = z.infer<typeof pontoSchema>;

export const varianteSchema = z.object({
  nome: z.string().trim().min(1).max(30),
  cor1: z.string().regex(HEX),
  cor2: z.string().regex(HEX).optional(),
  cor3: z.string().regex(HEX).optional(),
});
export type Variante = z.infer<typeof varianteSchema>;

/** Item feito de arquivo .glb (entrega 4): números conferidos no servidor e o encaixe no tamanho em células. */
export const glbSchema = z.object({
  tris: z.number().int().min(1).max(6000),
  bytes: z.number().int().min(1).max(300 * 1024),
  caixa: z.object({ min: vec3, max: vec3 }),
  escala: z.number().min(0.01).max(20),
  desloc: vec3,
  giro: z.number().int().min(0).max(3),
  contorno: z.boolean(),
});
export type Glb = z.infer<typeof glbSchema>;

export const modeloSchema = z
  .object({
    v: z.literal(1),
    partes: z.array(parteSchema).max(80),
    variantes: z.array(varianteSchema).min(1).max(6),
    pontos: z.array(pontoSchema).max(8).optional(),
    esconde: z.array(z.enum(PARTES_DO_CORPO)).optional(),
    glb: glbSchema.optional(),
  })
  .superRefine((m, ctx) => {
    if (!m.glb && m.partes.length === 0) ctx.addIssue({ code: "custom", path: ["partes"], message: "O item precisa de pelo menos uma parte." });
    if (m.glb && m.partes.length) ctx.addIssue({ code: "custom", path: ["partes"], message: "Item de arquivo 3D não tem partes." });
    if (m.glb && m.variantes.length !== 1) ctx.addIssue({ code: "custom", path: ["variantes"], message: "Item de arquivo 3D tem uma variante só." });
  });
export type Modelo = z.infer<typeof modeloSchema>;

/** Valida um modelo vindo do banco ou do editor. */
export function lerModelo(valor: unknown): { ok: true; modelo: Modelo } | { ok: false; erro: string } {
  let dado = valor;
  if (typeof valor === "string") {
    try {
      dado = JSON.parse(valor);
    } catch {
      return { ok: false, erro: "O modelo não é um JSON válido." };
    }
  }
  const r = modeloSchema.safeParse(dado);
  if (r.success) return { ok: true, modelo: r.data };
  const i = r.error.issues[0];
  return { ok: false, erro: `${i.path.join(".") || "modelo"}: ${i.message}` };
}

/** Cor final de uma parte, com a variante (e as cores livres do usuário, quando houver). */
export function corDaParte(c: string, v: Variante, extra: { pele?: string; cabelo?: string } = {}): string {
  switch (c) {
    case "cor1":
      return v.cor1;
    case "cor2":
      return v.cor2 ?? v.cor1;
    case "cor3":
      return v.cor3 ?? v.cor2 ?? v.cor1;
    case "pele":
      return extra.pele ?? "#f7c6a3";
    case "cabelo":
      return extra.cabelo ?? "#3a2a3a";
    default:
      return c;
  }
}

/** Triângulos que a parte gera (aproximado; voxel: faces expostas × 2). */
export function triangulosDaParte(p: Parte): number {
  switch (p.f) {
    case "caixa":
      return p.rr && p.rr > 0.002 ? 600 : 12;
    case "cunha":
      return 8;
    case "plano":
      return 2;
    case "cilindro":
      return p.n && !p.rr ? 4 * p.n : 600;
    case "cone":
      return p.n ? 3 * p.n : 400;
    case "esfera":
      return p.n ? 2 * p.n * Math.ceil(0.75 * p.n) : 600;
    case "voxel": {
      if (!p.vox) return 0;
      const [nx, ny, nz] = p.vox.n;
      const v = expandirVoxels(p.vox.d, nx * ny * nz);
      if (!v) return 0;
      const at = (x: number, y: number, z: number) => (x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz ? 0 : v[x + nx * (z + nz * y)]);
      let faces = 0;
      for (let y = 0; y < ny; y++)
        for (let z = 0; z < nz; z++)
          for (let x = 0; x < nx; x++) {
            if (!at(x, y, z)) continue;
            if (!at(x - 1, y, z)) faces++;
            if (!at(x + 1, y, z)) faces++;
            if (!at(x, y - 1, z)) faces++;
            if (!at(x, y + 1, z)) faces++;
            if (!at(x, y, z - 1)) faces++;
            if (!at(x, y, z + 1)) faces++;
          }
      return faces * 2;
    }
    default:
      return 600;
  }
}

export const triangulosEstimados = (partes: Parte[]) => partes.reduce((a, p) => a + triangulosDaParte(p), 0);

export type Caixa = { min: [number, number, number]; max: [number, number, number] };

/** Meia-extensão local de uma parte antes do giro (as formas usam `s` como tamanho total em x, y, z). */
function meia(p: Parte): [number, number, number] {
  if (p.f === "perfil" && p.pts) {
    const r = Math.max(...p.pts.map((q) => q[0]));
    const ys = p.pts.map((q) => q[1]);
    // perfil: raio e altura multiplicados por s; a altura vai de min a max dos pontos
    const hy = (Math.max(...ys) - Math.min(...ys)) / 2;
    return [r * p.s[0], hy * p.s[1], r * p.s[2]];
  }
  return [p.s[0] / 2, p.s[1] / 2, p.s[2] / 2];
}

/** Centro local de uma parte (o perfil pode não ser centrado na altura). */
function centroLocal(p: Parte): [number, number, number] {
  if (p.f === "perfil" && p.pts) {
    const ys = p.pts.map((q) => q[1]);
    return [0, ((Math.max(...ys) + Math.min(...ys)) / 2) * p.s[1], 0];
  }
  return [0, 0, 0];
}

const RAD = Math.PI / 180;

/** Caixa do arquivo .glb já com giro (× 90° em Y), escala e deslocamento. */
export function caixaDoGlb(g: Pick<Glb, "caixa" | "escala" | "desloc" | "giro">): Caixa {
  const { min: a, max: b } = g.caixa;
  const min: [number, number, number] = [Infinity, a[1] * g.escala + g.desloc[1], Infinity];
  const max: [number, number, number] = [-Infinity, b[1] * g.escala + g.desloc[1], -Infinity];
  const ang = (g.giro * Math.PI) / 2;
  const c = Math.round(Math.cos(ang));
  const s = Math.round(Math.sin(ang));
  for (const x of [a[0], b[0]])
    for (const z of [a[2], b[2]]) {
      // mesmo giro do three em Y: x' = x cos + z sen; z' = −x sen + z cos
      const rx = (x * c + z * s) * g.escala + g.desloc[0];
      const rz = (-x * s + z * c) * g.escala + g.desloc[2];
      min[0] = Math.min(min[0], rx);
      max[0] = Math.max(max[0], rx);
      min[2] = Math.min(min[2], rz);
      max[2] = Math.max(max[2], rz);
    }
  return { min, max };
}

/** Caixa envolvente (aproximada: a da caixa girada de cada parte) do modelo inteiro, em metros. */
export function caixaDoModelo(m: { partes: Parte[]; glb?: Glb }): Caixa {
  if (m.glb) return caixaDoGlb(m.glb);
  const min: [number, number, number] = [Infinity, Infinity, Infinity];
  const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  for (const p of m.partes) {
    const h = meia(p);
    const c = centroLocal(p);
    const [rx, ry, rz] = (p.r ?? [0, 0, 0]).map((g) => g * RAD);
    // matriz de rotação XYZ (a mesma ordem do three: Euler "XYZ")
    const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz);
    const M = [
      [cy * cz, -cy * sz, sy],
      [cx * sz + sx * sy * cz, cx * cz - sx * sy * sz, -sx * cy],
      [sx * sz - cx * sy * cz, sx * cz + cx * sy * sz, cx * cy],
    ];
    for (let i = 0; i < 3; i++) {
      const centro = p.p[i] + M[i][0] * c[0] + M[i][1] * c[1] + M[i][2] * c[2];
      const ext = Math.abs(M[i][0]) * h[0] + Math.abs(M[i][1]) * h[1] + Math.abs(M[i][2]) * h[2];
      min[i] = Math.min(min[i], centro - ext);
      max[i] = Math.max(max[i], centro + ext);
    }
  }
  return { min, max };
}

export const CELULA = 0.5; // metros
export const NIVEL_PAREDE = 0.25; // metros
export const FOLGA = 0.05;

/** Confere se o modelo de um móvel cabe no tamanho declarado (células). Devolve a mensagem do problema, ou null. */
export function foraDoTamanho(m: { partes: Parte[]; glb?: Glb }, t: { w: number; d: number; h: number; placement: "chao" | "parede" }): string | null {
  const c = caixaDoModelo(m);
  const lx = (t.w * CELULA) / 2 + FOLGA;
  if (c.min[0] < -lx || c.max[0] > lx) return `Passa da largura (${t.w} células).`;
  if (t.placement === "chao") {
    const lz = (t.d * CELULA) / 2 + FOLGA;
    if (c.min[2] < -lz || c.max[2] > lz) return `Passa da profundidade (${t.d} células).`;
    if (c.min[1] < -FOLGA) return "Fica abaixo do chão.";
    if (c.max[1] > t.h * CELULA + FOLGA) return `Passa da altura (${t.h} células).`;
  } else {
    // parede: z de 0 (encostado) para frente; altura em níveis de 0,25 m
    if (c.min[2] < -FOLGA) return "Entra na parede.";
    if (c.max[2] > t.d * CELULA + FOLGA) return `Sai demais da parede (${t.d} células).`;
    if (c.min[1] < -FOLGA || c.max[1] > t.h * NIVEL_PAREDE + FOLGA) return `Passa da altura (${t.h} níveis).`;
  }
  return null;
}

/** Quais das três cores do item aparecem nele (0 = Cor 1): o seletor só mostra as que mudam alguma coisa. */
export function coresUsadas(m: Pick<Modelo, "partes">): number[] {
  const vistas = new Set<string>();
  for (const p of m.partes) {
    if (p.vox) for (const x of p.vox.pal) vistas.add(x.c);
    else vistas.add(p.c);
  }
  return [0, 1, 2].filter((i) => vistas.has(`cor${i + 1}`));
}
