// Quarto otaku: formato dos itens, grade e kit de móveis (docs/plano-quarto-otaku.md).
import { describe, expect, it } from "vitest";
import { caixaDoModelo, corDaParte, foraDoTamanho, lerModelo, type Modelo } from "~/lib/mundo/modelo";
import { bloqueadas, cabe, celulaDoPonto, pegada, primeiroLivre, type ItemGrade, type LugarGrade, type Peca } from "~/lib/mundo/grade";
import { KIT_MOVEIS } from "~/lib/mundo/kit-moveis";
import { CATEGORIAS_MOVEL, COLECOES } from "~/lib/mundo/categorias";

const base: Modelo = { v: 1, variantes: [{ nome: "A", cor1: "#ff0000" }], partes: [{ f: "caixa", p: [0, 0.2, 0], s: [0.4, 0.4, 0.4], rr: 0.05, c: "cor1" }] };

describe("modelo", () => {
  it("aceita um modelo válido (texto ou objeto)", () => {
    expect(lerModelo(base).ok).toBe(true);
    expect(lerModelo(JSON.stringify(base)).ok).toBe(true);
  });

  it("recusa JSON quebrado, partes demais, cor inválida e perfil sem pontos ou com 17", () => {
    expect(lerModelo("{").ok).toBe(false);
    expect(lerModelo({ ...base, partes: Array(81).fill(base.partes[0]) }).ok).toBe(false);
    expect(lerModelo({ ...base, partes: [{ ...base.partes[0], c: "vermelho" }] }).ok).toBe(false);
    expect(lerModelo({ ...base, partes: [{ f: "perfil", p: [0, 0, 0], s: [1, 1, 1], c: "#ffffff" }] }).ok).toBe(false);
    const pts = Array.from({ length: 17 }, (_, i) => [0.1, i * 0.01]);
    expect(lerModelo({ ...base, partes: [{ f: "perfil", p: [0, 0, 0], s: [1, 1, 1], c: "#ffffff", pts }] }).ok).toBe(false);
  });

  it("recusa arredondado acima do limite", () => {
    expect(lerModelo({ ...base, partes: [{ ...base.partes[0], rr: 2 }] }).ok).toBe(false);
  });

  it("caixa envolvente considera o giro", () => {
    const c = caixaDoModelo({ partes: [{ f: "capsula", p: [0, 0.5, 0], s: [0.1, 1, 0.1], r: [0, 0, 90], c: "#ffffff" }] });
    expect(c.max[0]).toBeCloseTo(0.5);
    expect(c.max[1]).toBeCloseTo(0.55);
  });

  it("cor da parte resolve cor1..cor3 com recuo", () => {
    const v = { nome: "x", cor1: "#111111", cor2: "#222222" };
    expect(corDaParte("cor3", v)).toBe("#222222");
    expect(corDaParte("#abcdef", v)).toBe("#abcdef");
  });

  it("acusa móvel fora do tamanho", () => {
    expect(foraDoTamanho(base, { w: 1, d: 1, h: 1, placement: "chao" })).toBeNull();
    expect(foraDoTamanho({ partes: [{ ...base.partes[0], s: [0.8, 0.4, 0.4] }] }, { w: 1, d: 1, h: 1, placement: "chao" })).toMatch(/largura/);
  });
});

describe("grade", () => {
  const itens = new Map<number, ItemGrade>([
    [1, { id: 1, w: 2, d: 1, h: 1, placement: "chao", category: "mesa" }],
    [2, { id: 2, w: 2, d: 2, h: 1, placement: "chao", category: "tapete" }],
    [3, { id: 3, w: 2, d: 1, h: 4, placement: "parede", category: "poster" }],
  ]);
  const lugar: LugarGrade = { w: 4, d: 4, walls: ["parede_fundo", "parede_esq"] };

  it("giro troca largura e profundidade", () => {
    expect(pegada({ w: 2, d: 1 }, 1)).toEqual({ w: 1, d: 2 });
  });

  it("não sai do lugar nem sobrepõe; tapete só colide com tapete", () => {
    const pecas: Peca[] = [{ item: 1, surface: "chao", x: 0, y: 0, rot: 0 }];
    expect(cabe(lugar, pecas, itens, { item: 1, surface: "chao", x: 3, y: 0, rot: 0 })).toBe(false);
    expect(cabe(lugar, pecas, itens, { item: 1, surface: "chao", x: 1, y: 0, rot: 0 })).toBe(false);
    expect(cabe(lugar, pecas, itens, { item: 1, surface: "chao", x: 2, y: 0, rot: 0 })).toBe(true);
    expect(cabe(lugar, pecas, itens, { item: 2, surface: "chao", x: 0, y: 0, rot: 0 })).toBe(true);
    expect(cabe(lugar, [...pecas, { item: 2, surface: "chao", x: 0, y: 0, rot: 0 }], itens, { item: 2, surface: "chao", x: 1, y: 1, rot: 0 })).toBe(false);
  });

  it("parede: só nas paredes do lugar e dentro da altura", () => {
    expect(cabe(lugar, [], itens, { item: 3, surface: "parede_fundo", x: 0, y: 7, rot: 0 })).toBe(true);
    expect(cabe(lugar, [], itens, { item: 3, surface: "parede_fundo", x: 0, y: 8, rot: 0 })).toBe(false);
    expect(cabe({ ...lugar, walls: ["parede_fundo"] }, [], itens, { item: 3, surface: "parede_esq", x: 0, y: 2, rot: 0 })).toBe(false);
    expect(cabe(lugar, [], itens, { item: 3, surface: "chao", x: 0, y: 0, rot: 0 })).toBe(false);
  });

  it("primeiro livre e células bloqueadas", () => {
    const pecas: Peca[] = [{ item: 1, surface: "chao", x: 0, y: 0, rot: 0 }, { item: 2, surface: "chao", x: 2, y: 2, rot: 0 }];
    expect(primeiroLivre(lugar, pecas, itens, 1)).toMatchObject({ x: 2, y: 0 });
    const b = bloqueadas(pecas, itens);
    expect(b.has("0,0")).toBe(true);
    expect(b.has("2,2")).toBe(false);
  });

  it("ponto de interação cai na célula certa com o giro", () => {
    const item: ItemGrade = { id: 9, w: 2, d: 2, h: 1, placement: "chao", category: "mesa" };
    const peca: Peca = { item: 9, surface: "chao", x: 2, y: 2, rot: 0 };
    expect(celulaDoPonto(peca, item, [0, 0, 0.66])).toEqual({ x: 3, y: 4 });
    expect(celulaDoPonto({ ...peca, rot: 1 }, item, [0, 0, 0.66])).toEqual({ x: 4, y: 3 });
  });
});

describe("kit de móveis", () => {
  it("tem 28 itens com slug único, válidos e dentro do tamanho", () => {
    expect(KIT_MOVEIS).toHaveLength(28);
    expect(new Set(KIT_MOVEIS.map((i) => i.slug)).size).toBe(28);
    const cats = new Set<string>(CATEGORIAS_MOVEL.map((c) => c.id));
    const cols = new Set<string>(COLECOES.map((c) => c.id));
    for (const i of KIT_MOVEIS) {
      const r = lerModelo(i.model);
      expect(r.ok ? "" : `${i.slug}: ${r.erro}`).toBe("");
      expect(foraDoTamanho(i.model, i) ? `${i.slug}: ${foraDoTamanho(i.model, i)}` : null).toBeNull();
      expect(cats.has(i.category)).toBe(true);
      if (i.collection) expect(cols.has(i.collection)).toBe(true);
      expect(i.model.variantes.length).toBeGreaterThanOrEqual(2);
    }
  });
});

describe("formas do visual do QG", () => {
  const base = { v: 1, variantes: [{ nome: "A", cor1: "#ffffff" }] };
  it("cunha é válida e ocupa a caixa", () => {
    const r = lerModelo(JSON.stringify({ ...base, partes: [{ f: "cunha", p: [0, 0.1, 0], s: [0.3, 0.2, 0.4], c: "cor1" }] }));
    expect(r.ok).toBe(true);
    if (r.ok) expect(caixaDoModelo(r.modelo)).toEqual({ min: [-0.15, 0, -0.2], max: [0.15, 0.2, 0.2] });
  });
  it("número de lados: 3 a 32", () => {
    expect(lerModelo(JSON.stringify({ ...base, partes: [{ f: "cilindro", p: [0, 0, 0], s: [0.2, 0.2, 0.2], c: "cor1", n: 8 }] })).ok).toBe(true);
    expect(lerModelo(JSON.stringify({ ...base, partes: [{ f: "cilindro", p: [0, 0, 0], s: [0.2, 0.2, 0.2], c: "cor1", n: 2 }] })).ok).toBe(false);
    expect(lerModelo(JSON.stringify({ ...base, partes: [{ f: "caixa", p: [0, 0, 0], s: [0.2, 0.2, 0.2], c: "cor1", n: 6 }] })).ok).toBe(true);
  });
});
