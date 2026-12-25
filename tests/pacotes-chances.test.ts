import { describe, expect, it } from "vitest";
import { chancesDoPacote } from "~/lib/economia/pacotes";

const pesos = { comum: 60, raro: 28, epico: 10, lendario: 2 };
describe("chances de cada pacote", () => {
  it("refaz a conta só com a raridade mínima e as melhores", () => {
    expect(chancesDoPacote(pesos, "comum")).toEqual(pesos);
    expect(chancesDoPacote(pesos, "raro")).toEqual({ comum: 0, raro: 70, epico: 25, lendario: 5 });
    expect(chancesDoPacote(pesos, "epico")).toEqual({ comum: 0, raro: 0, epico: 83.3, lendario: 16.7 });
    expect(chancesDoPacote(pesos, "lendario")).toEqual({ comum: 0, raro: 0, epico: 0, lendario: 100 });
  });
  it("sem peso nas que valem, sai a melhor (igual ao sorteio)", () => {
    expect(chancesDoPacote({ comum: 100, raro: 0, epico: 0, lendario: 0 }, "raro").lendario).toBe(100);
  });
});
