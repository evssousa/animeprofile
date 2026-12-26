// Regras puras da página Salvos.
import { describe, expect, it } from "vitest";
import { filtrarSalvos, resumoDaFila, type Salvo } from "~/lib/salvos";

const s = (id: string, tipo: Salvo["tipo"], titulo: string, quando: string, autor: string | null = null, lidaEm: string | null = null): Salvo => ({ id, tipo, titulo, resumo: "", autor, url: "/", imagem: null, quando, minutos: 4, lidaEm });
const itens = [s("1", "noticia", "Ação em Tóquio", "2026-12-01T00:00:00Z"), s("2", "artigo", "Guia", "2026-12-03T00:00:00Z"), s("3", "blog", "Receita", "2026-12-02T00:00:00Z", "ana"), s("4", "noticia", "Lida", "2026-12-04T00:00:00Z", null, "2026-12-05T00:00:00Z")];
const ids = (o: Partial<Parameters<typeof filtrarSalvos>[1]>) => filtrarSalvos(itens, { lista: "fila", tipo: null, busca: "", ordem: "recentes", ...o }).map((i) => i.id);

describe("salvos: regras", () => {
  it("separa a fila das lidas, filtra por tipo, busca sem acento (título e autor) e troca a ordem", () => {
    expect(ids({})).toEqual(["2", "3", "1"]);
    expect(ids({ ordem: "antigos" })).toEqual(["1", "3", "2"]);
    expect(ids({ lista: "lidas" })).toEqual(["4"]);
    expect(ids({ tipo: "artigo" })).toEqual(["2"]);
    expect(ids({ busca: "acao" })).toEqual(["1"]);
    expect(ids({ busca: "ANA" })).toEqual(["3"]);
  });
  it("resumo conta só o que falta ler", () => {
    expect(resumoDaFila(itens)).toBe("3 matérias esperando por você, uns 12 minutos de leitura.");
    expect(resumoDaFila([itens[0]])).toBe("1 matéria esperando por você, uns 4 minutos de leitura.");
    expect(resumoDaFila([itens[3]])).toContain("Fila em dia");
    expect(resumoDaFila([])).toContain("Guarde aqui");
  });
});
