// Formato dos itens do mundo otaku (móveis, objetos de parede e, na entrega 2, roupas): uma lista de partes com formas
// arredondadas, descrita em JSON e montada no navegador. docs/plano-quarto-otaku.md, "O formato JSON".
// Puro (sem three): o servidor usa para validar, o 3D para desenhar.
import { z } from "zod";

export const FORMAS = ["caixa", "capsula", "esfera", "toro", "cone", "cilindro", "perfil", "forma", "plano"] as const;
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

export const parteSchema = z
  .object({
    f: z.enum(FORMAS),
    p: vec3,
    s: z.tuple([tamanho, tamanho, tamanho]),
    r: z.tuple([z.number(), z.number(), z.number()]).optional(), // graus
    rr: z.number().min(0).max(1.5).optional(),
    pts: z.array(z.tuple([z.number().min(0).max(3), z.number().min(-3).max(3)])).min(2).max(16).optional(),
    d: z.enum(DESENHOS).optional(),
    c: cor,
    a: z.enum(ACABAMENTOS).optional(),
    sc: z.literal(false).optional(),
    img: z.literal(true).optional(),
    osso: z.enum(OSSOS).optional(),
  })
  .superRefine((p, ctx) => {
    if (p.f === "perfil" && !p.pts) ctx.addIssue({ code: "custom", message: "Perfil precisa dos pontos (pts)." });
    if (p.f === "forma" && !p.d) ctx.addIssue({ code: "custom", message: "Forma precisa do desenho (d)." });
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

export const modeloSchema = z.object({
  v: z.literal(1),
  partes: z.array(parteSchema).min(1).max(80),
  variantes: z.array(varianteSchema).min(1).max(6),
  pontos: z.array(pontoSchema).max(8).optional(),
  esconde: z.array(z.enum(PARTES_DO_CORPO)).optional(),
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

/** Caixa envolvente (aproximada: a da caixa girada de cada parte) do modelo inteiro, em metros. */
export function caixaDoModelo(m: Pick<Modelo, "partes">): Caixa {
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
export function foraDoTamanho(m: Pick<Modelo, "partes">, t: { w: number; d: number; h: number; placement: "chao" | "parede" }): string | null {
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
