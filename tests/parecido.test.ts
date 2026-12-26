import { describe, expect, it } from "vitest";
import { erros, maisParecido, simples } from "~/lib/parecido";

const NOMES = ["Shingeki no Kyojin", "Attack on Titan", "Jujutsu Kaisen 2nd Season", "ONE PIECE", "NARUTO", "Sousou no Frieren", "Frieren: Beyond Journey's End", "Bleach"];

describe("você quis dizer", () => {
  it("tira acento, pontuação e maiúscula", () => expect(simples("  Pokémon: Só  VOCÊ! ")).toBe("pokemon so voce"));
  it("conta letras vizinhas trocadas como um erro só", () => {
    expect(erros("peice", "piece", 3)).toBe(1);
    expect(erros("abc", "xyzabc", 2)).toBe(3);
  });
  it.each([["one peice", "ONE PIECE"], ["jujustu kaisen", "Jujutsu Kaisen"], ["narutp", "NARUTO"], ["atack on titan", "Attack on Titan"], ["freiren", "Frieren"], ["bleech", "Bleach"]])("%s vira %s", (q, certo) => expect(maisParecido(q, NOMES)).toBe(certo));
  it.each(["xyzxyz", "on", "bolo de cenoura"])("não chuta para %s", (q) => expect(maisParecido(q, NOMES)).toBeNull());
});
