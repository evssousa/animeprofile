import { describe, expect, it } from "vitest";
import { itensFaltando } from "~/components/perfil/FaixaDono";

const zero = { tem: 0, total: 0 };
const raridades = { comum: zero, raro: zero, epico: zero, lendario: zero };
const base = { avatar: null, capa: null, bio: null, vitrine: [], figurinhas: { total: 0, catalogo: 0, raridades, albuns: [] } };

describe("complete seu perfil", () => {
  it("conta vazia: nada feito e sem item de figurinha", () => {
    const r = itensFaltando(base);
    expect(r.feitos).toBe(0);
    expect(r.itens.map((i) => i.chave)).toEqual(["foto", "capa", "sobre"]);
  });
  it("com figurinhas aparece 'Fixe uma figurinha' e vira feito quando há fixada", () => {
    const sem = itensFaltando({ ...base, figurinhas: { total: 3, catalogo: 10, raridades, albuns: [] } });
    expect(sem.itens.at(-1)).toMatchObject({ chave: "fixar", feito: false });
    const com = itensFaltando({ ...base, avatar: "/a.webp", bio: " oi ", figurinhas: { total: 3, catalogo: 10, raridades, albuns: [] }, vitrine: [{ id: "x", nome: "X", raridade: "comum", thumb: null, albumSlug: null, albumNome: null, estrelas: 0, fixada: true, numero: 1 }] });
    expect(com.feitos).toBe(3);
  });
});
