// Marcos e estrelas da sequência a dois (docs/plano-quarto-amizades-retorno.md, fatia 1).
import { describe, expect, it } from "vitest";
import { estrelasPara, MARCOS_SEQUENCIA, marcoAtingido, NIVEIS_LACO, passoSequencia } from "~/lib/mundo/lacos";

describe("marcos da sequência", () => {
  it("só conta na passagem pelo marco", () => {
    expect(MARCOS_SEQUENCIA).toEqual([3, 7, 14, 30]);
    expect(marcoAtingido(2, 3)).toBe(3);
    expect(marcoAtingido(6, 7)).toBe(7);
    expect(marcoAtingido(7, 7)).toBeNull();
    expect(marcoAtingido(10, 1)).toBeNull(); // quebrou e recomeçou
  });
  it("um buraco zera a sequência", () => {
    const e = passoSequencia({ seq: 6, dia: "2026-12-01", ultA: "2026-12-03", ultB: null, melhor: 6 }, "b", "2026-12-03");
    expect(e.seq).toBe(1);
    expect(marcoAtingido(6, e.seq)).toBeNull();
  });
  it("uma estrela a cada 30 dias, até 5", () => {
    expect([0, 29, 30, 61, 150, 900].map(estrelasPara)).toEqual([0, 0, 1, 2, 5, 5]);
  });
  it("o terceiro nível se chama Parceiros", () => {
    expect(NIVEIS_LACO[2].nome).toBe("Parceiros");
  });
});
