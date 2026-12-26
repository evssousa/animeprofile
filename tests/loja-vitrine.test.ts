import { describe, expect, it } from "vitest";
import { ABA_TIPO, ORDEM_TIPOS, SLUG_TIPO, TIPO_DA_AREA } from "~/lib/loja/areas";
import { TIPOS, type ItemLoja } from "~/lib/loja/regras";
import { secaoDe, secoesDe } from "~/lib/loja/vitrine";

const item = (p: Partial<ItemLoja>): ItemLoja => ({ tipo: "moldura", id: "a", nome: "A", sub: "Naruto", categoria: "comum", preco: 100, moeda: "coins", ativo: true, visual: {}, ...p });
const linha = (preco: number, p: Partial<ItemLoja>) => ({ preco, item: item({ id: `i${preco}`, ...p }) });

describe("vitrine da Loja", () => {
  it("todo tipo tem lugar no menu, uma vez só, com nome próprio", () => {
    expect([...ORDEM_TIPOS].sort()).toEqual([...TIPOS].sort());
    expect(new Set(TIPOS.map((t) => ABA_TIPO[t])).size).toBe(TIPOS.length);
    expect(new Set(Object.values(SLUG_TIPO)).size).toBe(TIPOS.length);
    for (const t of Object.values(TIPO_DA_AREA)) expect(TIPOS).toContain(t);
  });
  it("moldura se divide em animada, de anime, fofa e de recompensa", () => {
    expect(secaoDe(item({ categoria: "animada" }))).toBe("Animadas");
    expect(secaoDe(item({}))).toBe("De anime");
    expect(secaoDe(item({ sub: "Estilo fofo" }))).toBe("Fofas e aventura");
    expect(secaoDe(item({ categoria: "evento", nivel: 20 }))).toBe("De recompensa");
  });
  it("destaque primeiro, recompensa por último e do mais barato ao mais caro", () => {
    const s = secoesDe([linha(0, { categoria: "evento", nivel: 20 }), linha(50, { sub: "Estilo fofo" }), linha(300, {}), linha(200, {}), linha(900, { categoria: "animada" }), linha(950, { categoria: "animada" }), linha(980, { categoria: "animada" })]);
    expect(s.map((x) => x.titulo)).toEqual(["Animadas", "De anime", "Fofas e aventura", "De recompensa"]);
    expect(s[1].linhas.map((l) => l.preco)).toEqual([200, 300]);
  });
  it("com poucos itens não divide, só ordena pelo preço", () => {
    const s = secoesDe([linha(9, {}), linha(3, { categoria: "animada" })]);
    expect(s.map((x) => [x.titulo, x.linhas.map((l) => l.preco)])).toEqual([["", [3, 9]]]);
    expect(secoesDe([])).toEqual([]);
  });
  it("comentários: animados na frente e simples no fim", () => {
    const c = (chave: string, preco: number) => linha(preco, { tipo: "comentario", visual: { chave } });
    expect(secoesDe([c("barra", 1), c("neon", 2), c("arco", 3), c("manga", 4), c("barra", 5), c("barra", 6), c("barra", 7)]).map((x) => x.titulo)).toEqual(["Animados", "Mangá e anime", "Neon", "Simples"]);
  });
});
