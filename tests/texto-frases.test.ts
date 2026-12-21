import { describe, expect, it } from "vitest";
import { frases, frasesInteiras } from "~/social/core/texto";

describe("frases", () => {
  it("não perde a frase com ! ou ? no meio (nome de obra)", () => {
    const t = "A A-1 Pictures revelou o trailer de Girl meets Rock!, nova adaptação da Shonen Jump+. O projeto marca uma nova fase.";
    expect(frases(t)).toEqual(["A A-1 Pictures revelou o trailer de Girl meets Rock!, nova adaptação da Shonen Jump+.", "O projeto marca uma nova fase."]);
    expect(frasesInteiras(t, 220).startsWith("A A-1 Pictures")).toBe(true);
  });
  it("separa frases comuns e mantém texto sem ponto final", () => {
    expect(frases("Oi. Tudo bem? Sim!")).toEqual(["Oi.", "Tudo bem?", "Sim!"]);
    expect(frases("Sem ponto final")).toEqual(["Sem ponto final"]);
  });
});
