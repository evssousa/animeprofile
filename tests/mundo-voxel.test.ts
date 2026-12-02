// Forma "voxel" (grade de cubinhos): formato, RLE, ajudantes e custo. docs/plano-quarto-voxel-chibi.md, fatia A.
import { describe, expect, it } from "vitest";
import { comprimirVoxels, corComTom, expandirVoxels, lerModelo, parteSchema, triangulosEstimados } from "~/lib/mundo/modelo";
import { caixa, cortarArestas, esfera, grade, hash, mulberry32, parteVoxel, pega, receita, tonsDe } from "~/lib/mundo/voxel";

const VAR = [{ nome: "Padrão", cor1: "#ff0000" }];

describe("RLE dos cubinhos", () => {
  it("ida e volta", () => {
    const v = Uint8Array.from([0, 0, 0, 1, 1, 2, 3, 3, 3, 3, 0, 8]);
    const txt = comprimirVoxels(v);
    expect(txt).toBe("3.2ab4c.h");
    expect(Array.from(expandirVoxels(txt, v.length)!)).toEqual(Array.from(v));
  });
  it("recusa tamanho errado e caractere inválido", () => {
    expect(expandirVoxels("3a", 4)).toBeNull();
    expect(expandirVoxels("5a", 4)).toBeNull();
    expect(expandirVoxels("zz", 2)).toBeNull();
    expect(expandirVoxels("4", 4)).toBeNull();
  });
});

describe("parte voxel", () => {
  const g = grade(2, 2, 2);
  caixa(g, 0, 0, 0, 2, 2, 2, 1);
  const pal = [{ c: "cor1", t: 0 }];
  it("passa no esquema e no modelo", () => {
    const p = parteVoxel(g, { t: 0.05, centro: [0, 0.05, 0], pal });
    expect(parteSchema.safeParse(p).success).toBe(true);
    expect(lerModelo({ v: 1, partes: [p], variantes: VAR }).ok).toBe(true);
  });
  it("grade 2×2×2 cheia = 24 faces = 48 triângulos", () => {
    const p = parteVoxel(g, { t: 0.05, centro: [0, 0, 0], pal });
    expect(triangulosEstimados([p])).toBe(48);
  });
  it("recusa d com tamanho errado e s diferente de n·t", () => {
    const p = parteVoxel(g, { t: 0.05, centro: [0, 0, 0], pal });
    expect(parteSchema.safeParse({ ...p, vox: { ...p.vox!, d: "7a" } }).success).toBe(false);
    expect(parteSchema.safeParse({ ...p, s: [0.2, 0.1, 0.1] }).success).toBe(false);
    expect(parteSchema.safeParse({ ...p, vox: undefined }).success).toBe(false);
  });
  it("recusa cubinho fora da paleta", () => {
    const p = parteVoxel(g, { t: 0.05, centro: [0, 0, 0], pal });
    expect(parteSchema.safeParse({ ...p, vox: { ...p.vox!, d: "7ah" } }).success).toBe(false);
  });
});

describe("cores com tom", () => {
  it("tom 0 não muda; claro e escuro mudam para o lado certo", () => {
    expect(corComTom("#808080", 0)).toBe("#808080");
    expect(parseInt(corComTom("#808080", 2).slice(1, 3), 16)).toBeGreaterThan(0x80);
    expect(parseInt(corComTom("#808080", -2).slice(1, 3), 16)).toBeLessThan(0x80);
  });
});

describe("ajudantes", () => {
  it("cortarArestas tira 12·(n−2)+8 voxels de um cubo cheio", () => {
    for (const n of [3, 4, 6]) {
      const c = grade(n, n, n);
      caixa(c, 0, 0, 0, n, n, n, 1);
      cortarArestas(c, 1);
      expect(c.v.filter(Boolean).length).toBe(n ** 3 - (12 * (n - 2) + 8));
    }
  });
  it("esfera tem o centro cheio e o canto vazio", () => {
    const c = grade(7, 7, 7);
    esfera(c, 3.5, 3.5, 3.5, 3, 1);
    expect(pega(c, 3, 3, 3)).toBe(1);
    expect(pega(c, 0, 0, 0)).toBe(0);
  });
  it("mesma semente, mesmo texto (determinístico)", () => {
    const monta = () => {
      const c = grade(6, 3, 6);
      caixa(c, 0, 0, 0, 6, 3, 6, 1);
      const pal: { c: string; t: number }[] = [];
      const tons = tonsDe(pal, "#cc3344", [0, -1, 1]);
      c.v.fill(tons[0]);
      receita(c, "tecido", "sofa:almofada", tons[0], tons);
      return parteVoxel(c, { t: 0.05, centro: [0, 0, 0], pal }).vox!.d;
    };
    expect(monta()).toBe(monta());
    expect(new Set(monta().replace(/[0-9]/g, "")).size).toBeGreaterThan(1); // tons diferentes aplicados
    expect(hash("a")).toBe(hash("a"));
    expect(mulberry32(1)()).toBe(mulberry32(1)());
  });
});
