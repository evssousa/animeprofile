import { describe, expect, it } from "vitest";
import { itensFaltando } from "~/components/perfil/FaixaDono";

const base = { avatar: null, capa: null, bio: null, animes: [] };
const anime = (posicao: number | null) => ({ id: 1, titulo: "A", capa: null, posicao, link: "/animes/1" });

describe("passos do perfil", () => {
  it("conta vazia: os quatro passos por fazer", () => {
    const r = itensFaltando(base);
    expect(r.feitos).toBe(0);
    expect(r.itens.map((i) => i.chave)).toEqual(["foto", "capa", "sobre", "top"]);
  });
  it("bio em branco não conta e favorito sem posição não é Top 5", () => {
    expect(itensFaltando({ ...base, bio: "  ", animes: [anime(null)] }).feitos).toBe(0);
    expect(itensFaltando({ ...base, avatar: "/a.webp", bio: " oi ", animes: [anime(1)] }).feitos).toBe(3);
  });
});
