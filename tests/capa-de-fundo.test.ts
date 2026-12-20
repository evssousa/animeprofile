import { describe, expect, it } from "vitest";
import { podeEncher } from "~/social/render/imagem.server";

describe("podeEncher (capa de fundo inteiro das artes)", () => {
  it("imagem larga 16:9 no feed 4:5 não enche (cortaria as laterais)", () => {
    expect(podeEncher(1920, 1080, 1080, 1350, false)).toBe(false);
  });
  it("imagem quase no formato e grande o bastante enche", () => {
    expect(podeEncher(1200, 1400, 1080, 1350, false)).toBe(true);
  });
  it("imagem pequena no formato certo não enche (ficaria borrada)", () => {
    expect(podeEncher(500, 625, 1080, 1350, false)).toBe(false);
  });
  it("foco escolhido pelo dono enche mesmo cortando, se não ampliar demais", () => {
    expect(podeEncher(1920, 1080, 1080, 1350, true)).toBe(true);
    expect(podeEncher(762, 429, 1080, 1920, true)).toBe(false);
  });
});
