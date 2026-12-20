import { describe, expect, it } from "vitest";
import { ampliacao, janelaDoRecorte } from "~/social/render/imagem.server";

describe("janelaDoRecorte (capa de fundo inteiro das artes)", () => {
  it("sem ponto de atenção fica no centro", () => {
    expect(janelaDoRecorte(2400, 1080, null)).toBe(660);
  });
  it("ponto de atenção dentro da janela central não desloca", () => {
    expect(janelaDoRecorte(2400, 1080, 1200)).toBe(660);
  });
  it("ponto de atenção fora desloca só o mínimo, com folga", () => {
    expect(janelaDoRecorte(2400, 1080, 1800)).toBe(1800 - 1080 + 130);
  });
  it("o deslocamento para em 20% da janela (o personagem do meio não sai do quadro)", () => {
    expect(janelaDoRecorte(2400, 1080, 2390)).toBe(660 + 216);
    expect(janelaDoRecorte(2400, 1080, 10)).toBe(660 - 216);
  });
  it("nunca passa das bordas da imagem", () => {
    expect(janelaDoRecorte(1200, 1080, 1190)).toBe(120);
  });
  it("ampliação de uma capa pequena no feed", () => {
    expect(ampliacao(762, 429, 1080, 1350)).toBeCloseTo(3.15, 1);
  });
});
