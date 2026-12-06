import { describe, expect, it } from "vitest";
import { ORDEM_FALLBACK, custoEvolucao, figurinhaDoDia, precoComDesconto, sortearRaridade } from "~/lib/economia/sorteio";

const pesos = { comum: 60, raro: 28, epico: 10, lendario: 2 };
const fixo = (n: number) => () => n;

describe("sorteio de raridade", () => {
  it("cai na raridade certa pelos pesos (0-59 comum, 60-87 raro, 88-97 épico, 98-99 lendário)", () => {
    const r = (x: number) => sortearRaridade(fixo(x), pesos);
    expect([r(0), r(59), r(60), r(87), r(88), r(97), r(98), r(99)]).toEqual(["comum", "comum", "raro", "raro", "epico", "epico", "lendario", "lendario"]);
  });
  it("a raridade mínima descarta as de baixo", () => {
    expect(sortearRaridade(fixo(0), pesos, "raro")).toBe("raro");
    expect(sortearRaridade(fixo(0), pesos, "epico")).toBe("epico");
    expect(sortearRaridade(fixo(11), pesos, "epico")).toBe("lendario");
  });
  it("o fallback tenta nesta ordem", () => {
    expect(ORDEM_FALLBACK.lendario).toEqual(["lendario", "epico", "raro", "comum"]);
    expect(ORDEM_FALLBACK.epico).toEqual(["epico", "raro", "comum", "lendario"]);
    expect(ORDEM_FALLBACK.raro).toEqual(["raro", "comum", "epico", "lendario"]);
    expect(ORDEM_FALLBACK.comum).toEqual(["comum", "raro", "epico", "lendario"]);
  });
});

describe("figurinha do dia e preços", () => {
  const ids = ["a1", "b2", "c3", "d4", "e5"];
  it("é estável no dia e pode mudar no dia seguinte", () => {
    expect(figurinhaDoDia(ids, "2026-12-06")).toBe(figurinhaDoDia([...ids].reverse(), "2026-12-06"));
    const dias = new Set(Array.from({ length: 12 }, (_, i) => figurinhaDoDia(ids, `2026-12-${String(i + 1).padStart(2, "0")}`)));
    expect(dias.size).toBeGreaterThan(1);
    expect(figurinhaDoDia([], "2026-12-06")).toBeNull();
  });
  it("desconto arredondado e nunca abaixo de 1", () => {
    expect(precoComDesconto(500, 35)).toBe(325);
    expect(precoComDesconto(1, 50)).toBe(1);
    expect(precoComDesconto(1400, 10)).toBe(1260);
  });
  it("custo de evolução por estrela e máximo 5", () => {
    const cfg = { "evolucao.custo_1": 3, "evolucao.custo_2": 10, "evolucao.custo_3": 25, "evolucao.custo_4": 50, "evolucao.custo_5": 100 };
    expect([0, 1, 2, 3, 4].map((e) => custoEvolucao(e, cfg))).toEqual([3, 10, 25, 50, 100]);
    expect(custoEvolucao(5, cfg)).toBeNull();
  });
});
