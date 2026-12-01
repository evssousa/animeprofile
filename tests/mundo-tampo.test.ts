// Quarto otaku: itens em cima de tampos (entrega 4, fatia A).
import { describe, expect, it } from "vitest";
import { bloqueadas, cabe, type ItemGrade } from "~/lib/mundo/grade";
import { conferirLayout, filtrarQueCabem, posicaoDaPeca, type PecaLugar } from "~/lib/mundo/lugar";
import { alturasSobre, baseEm, celulaDoMundoNoTampo, celulaLocalDoTampo, deCima, desgirarCelula, escreverCelulasTampo, girarCelula, lerCelulasTampo, levarOsDeCima, problemaDoTampo, tirarComOsDeCima } from "~/lib/mundo/tampo";
import { KIT_MOVEIS } from "~/lib/mundo/kit-moveis";
import { caixaDoModelo } from "~/lib/mundo/modelo";

// escrivaninha 3 × 2, tampo só nas células da frente e da direita (como no kit)
const mesa: ItemGrade = { id: 1, w: 3, d: 2, h: 2, placement: "chao", category: "mesa", surfaceH: 0.76, tampo: lerCelulasTampo("0,1;1,1;2,0;2,1", 3, 2) };
const gato: ItemGrade = { id: 2, w: 1, d: 1, h: 1, placement: "chao", category: "decoracao", small: true };
const cama: ItemGrade = { id: 3, w: 2, d: 4, h: 2, placement: "chao", category: "cama" };
const tapete: ItemGrade = { id: 4, w: 2, d: 2, h: 1, placement: "chao", category: "tapete", surfaceH: 0.1 };
const itens = new Map([[1, mesa], [2, gato], [3, cama], [4, tapete]]);
const lugar = { w: 10, d: 10, walls: [] as never[] };
const P = (item: number, surface: PecaLugar["surface"], x: number, y: number, rot = 0): PecaLugar => ({ item, surface, x, y, rot, variant: 0 });

describe("células do tampo", () => {
  it("lê e escreve (null = todas; vazio = nenhuma)", () => {
    expect(lerCelulasTampo(null, 2, 1)).toEqual([[0, 0], [1, 0]]);
    expect(lerCelulasTampo("", 2, 1)).toEqual([]);
    expect(lerCelulasTampo("1,0;5,5;1,0", 2, 1)).toEqual([[1, 0]]);
    expect(escreverCelulasTampo([[0, 0], [1, 0]], 2, 1)).toBeNull();
    expect(escreverCelulasTampo([[2, 1], [0, 1]], 3, 2)).toBe("0,1;2,1");
  });

  it("girar e desgirar voltam à mesma célula nos 4 giros", () => {
    for (let rot = 0; rot < 4; rot++)
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 2; j++) {
          const [dx, dy] = girarCelula(i, j, 3, 2, rot);
          expect(dx).toBeLessThan(rot % 2 ? 2 : 3);
          expect(dy).toBeLessThan(rot % 2 ? 3 : 2);
          expect(desgirarCelula(dx, dy, 3, 2, rot)).toEqual([i, j]);
        }
  });

  it("acha a base só nas células do tampo", () => {
    const pecas = [P(1, "chao", 2, 2)];
    expect(baseEm(pecas, itens, 2, 3)).toBe(0); // célula local 0,1
    expect(baseEm(pecas, itens, 2, 2)).toBeNull(); // célula local 0,0 está fora do tampo
    expect(baseEm(pecas, itens, 9, 9)).toBeNull();
    expect(celulaLocalDoTampo(pecas[0], mesa, 4, 2)).toEqual([2, 0]);
    expect(celulaDoMundoNoTampo(pecas[0], mesa, 2, 0)).toEqual({ x: 4, y: 2 });
  });
});

describe("regras", () => {
  it("valida tampo e item pequeno", () => {
    const base = { kind: "movel", placement: "chao", category: "mesa", w: 2, d: 2, h: 2, surfaceH: 0.42, surfaceCells: null, small: false };
    expect(problemaDoTampo(base)).toBeNull();
    expect(problemaDoTampo({ ...base, category: "tapete" })).toMatch(/Tapete/);
    expect(problemaDoTampo({ ...base, placement: "parede" })).toMatch(/chão/);
    expect(problemaDoTampo({ ...base, surfaceH: 1.5 })).toMatch(/Altura/);
    expect(problemaDoTampo({ ...base, surfaceCells: "" })).toMatch(/célula/);
    expect(problemaDoTampo({ ...base, surfaceH: null, small: true })).toMatch(/1 × 1/);
    expect(problemaDoTampo({ ...base, w: 1, d: 1, small: true })).toMatch(/não tem tampo/);
    expect(problemaDoTampo({ ...base, w: 1, d: 1, surfaceH: null, small: true })).toBeNull();
  });

  it("cabe: pequeno em célula livre do tampo; o resto não", () => {
    const pecas = [P(1, "chao", 2, 2), P(3, "chao", 6, 0), P(4, "chao", 0, 6)];
    expect(cabe(lugar, pecas, itens, P(2, "sobre", 2, 3))).toBe(true);
    expect(cabe(lugar, pecas, itens, P(3, "sobre", 2, 3))).toBe(false); // não é pequeno
    expect(cabe(lugar, pecas, itens, P(2, "sobre", 2, 2))).toBe(false); // fora das células do tampo
    expect(cabe(lugar, pecas, itens, P(2, "sobre", 6, 0))).toBe(false); // cama não tem tampo
    expect(cabe(lugar, pecas, itens, P(2, "sobre", 0, 6))).toBe(false); // tapete não é base
    expect(cabe(lugar, pecas, itens, P(2, "sobre", 9, 9))).toBe(false); // chão sem base
    expect(cabe(lugar, [...pecas, P(2, "sobre", 2, 3)], itens, P(2, "sobre", 2, 3))).toBe(false); // ocupada
    expect(cabe(lugar, [...pecas, P(2, "sobre", 2, 3)], itens, P(2, "sobre", 2, 3), 3)).toBe(true); // ela mesma
    expect(cabe(lugar, pecas, itens, P(2, "chao", 9, 9))).toBe(true); // pequeno no chão
    expect(cabe(lugar, [...pecas, P(2, "sobre", 2, 3)], itens, P(3, "chao", 0, 0))).toBe(true); // "sobre" não colide com chão
  });

  it("o boneco não liga para o que está em cima", () => {
    const b = bloqueadas([P(2, "sobre", 2, 3), P(2, "chao", 8, 8)], itens);
    expect([...b]).toEqual(["8,8"]);
  });
});

describe("levar e tirar os de cima", () => {
  const pecas = [P(1, "chao", 2, 2), P(2, "sobre", 2, 3), P(2, "sobre", 4, 2), P(2, "chao", 9, 9)];

  it("mover a base leva os de cima", () => {
    const r = levarOsDeCima(pecas, itens, 0, { ...pecas[0], x: 5, y: 5 });
    expect(r.map((p) => [p.x, p.y])).toEqual([[5, 5], [5, 6], [7, 5], [9, 9]]);
    expect(conferirLayout(lugar, r, itens)).toBeNull();
  });

  it("girar a base gira e reposiciona os de cima", () => {
    const r = levarOsDeCima(pecas, itens, 0, { ...pecas[0], rot: 1 });
    expect(r[0].rot).toBe(1);
    for (const k of [1, 2]) {
      expect(r[k].rot).toBe(1);
      expect(baseEm(r, itens, r[k].x, r[k].y)).toBe(0);
    }
    expect(conferirLayout(lugar, r, itens)).toBeNull();
  });

  it("tirar a base tira os de cima junto", () => {
    expect(deCima(pecas, itens, 0)).toEqual([1, 2]);
    const r = tirarComOsDeCima(pecas, itens, 0);
    expect(r.junto).toBe(2);
    expect(r.pecas).toEqual([pecas[3]]);
    expect(tirarComOsDeCima(pecas, itens, 1).junto).toBe(0);
  });

  it("altura e posição de quem está em cima", () => {
    const h = alturasSobre(pecas, itens);
    expect(h.get(1)).toBeCloseTo(0.76);
    expect(posicaoDaPeca(pecas[1], gato, 0.76).pos).toEqual([1.25, 0.76, 1.75]);
  });

  it("layout com o de cima antes da base no array é válido; encolher leva junto", () => {
    expect(conferirLayout(lugar, [pecas[1], pecas[0]], itens)).toBeNull();
    const longe = [P(1, "chao", 7, 7), P(2, "sobre", 7, 8), P(2, "chao", 0, 0)];
    const r = filtrarQueCabem({ ...lugar, w: 8, d: 8 }, longe, itens);
    expect(r.fora).toBe(2);
    expect(r.ficam).toEqual([longe[2]]);
  });
});

describe("kit com tampos e pequenos", () => {
  it("tampos e pequenos do kit seguem as regras", () => {
    const pequenos = KIT_MOVEIS.filter((k) => k.small);
    expect(pequenos.map((k) => k.slug).sort()).toEqual(["bonsai", "despertador-gato", "figure-maga", "luminaria-cogumelo", "maneki-neko", "pilha-mangas"]);
    for (const k of KIT_MOVEIS) {
      const dados = { kind: "movel", placement: k.placement, category: k.category, w: k.w, d: k.d, h: k.h, surfaceH: k.surfaceH ?? null, surfaceCells: k.surfaceCells ?? null, small: Boolean(k.small) };
      expect(problemaDoTampo(dados), k.slug).toBeNull();
      if (k.small) expect(caixaDoModelo(k.model).max[1], k.slug).toBeLessThanOrEqual(0.6);
      if (k.surfaceCells) expect(lerCelulasTampo(k.surfaceCells, k.w, k.d).length).toBe(k.surfaceCells.split(";").length);
    }
    expect(KIT_MOVEIS.filter((k) => k.surfaceH).map((k) => k.slug).sort()).toEqual(["escrivaninha-estudos", "estante-mangas", "kotatsu", "mesa-centro-ramen"]);
  });
});
