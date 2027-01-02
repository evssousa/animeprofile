import { describe, expect, it } from "vitest";
import { emOrdemCrescente, mover, nomeDoArquivo } from "~/lib/figurinhas-ordem";

const ordem = (...l: string[]) => emOrdemCrescente(l, (x) => x);

describe("ordem das figurinhas no painel", () => {
  it("segue o número do arquivo, no fim ou no começo, mesmo com nomes diferentes", () => {
    expect(ordem("10.png", "2.png", "1.png")).toEqual(["1.png", "2.png", "10.png"]);
    expect(ordem("yuji_03.png", "gojo (10).png", "nobara-1.webp")).toEqual(["nobara-1.webp", "yuji_03.png", "gojo (10).png"]);
    expect(ordem("10 - Gojo.png", "2 - Yuji.png")).toEqual(["2 - Yuji.png", "10 - Gojo.png"]);
  });
  it("sem número em todos, vai pelo nome", () => {
    expect(ordem("Yuji.png", "Ênio.png", "gojo 10.png", "gojo 2.png")).toEqual(["Ênio.png", "gojo 2.png", "gojo 10.png", "Yuji.png"]);
  });
  it("tira o número do nome", () => {
    expect(["satoru-gojo_01.png", "01 - satoru gojo.png", "satoru gojo (3).jpg", "07.png"].map(nomeDoArquivo)).toEqual(["Satoru Gojo", "Satoru Gojo", "Satoru Gojo", ""]);
  });
  it("mover empurra as do meio e não passa das pontas", () => {
    expect(mover(["a", "b", "c", "d"], 3, 0)).toEqual(["d", "a", "b", "c"]);
    expect(mover(["a", "b", "c", "d"], 0, 2)).toEqual(["b", "c", "a", "d"]);
    expect(mover(["a", "b"], 0, 9)).toEqual(["b", "a"]);
  });
});
