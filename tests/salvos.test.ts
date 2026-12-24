// Regras puras da página Salvos.
import { describe, expect, it } from "vitest";
import { agruparSalvos, filtrarSalvos, periodoDe, type Salvo } from "~/lib/salvos";

const s = (id: string, tipo: Salvo["tipo"], titulo: string, quando: string, autor: string | null = null): Salvo => ({ id, tipo, titulo, resumo: "", autor, url: "/", imagem: null, quando });
const itens = [s("1", "noticia", "Ação em Tóquio", "2026-12-01T00:00:00Z"), s("2", "artigo", "Guia", "2026-12-03T00:00:00Z"), s("3", "blog", "Receita", "2026-12-02T00:00:00Z", "ana")];
const ids = (o: Partial<Parameters<typeof filtrarSalvos>[1]>) => filtrarSalvos(itens, { aba: "tudo", busca: "", ordem: "recentes", ...o }).map((i) => i.id);

describe("salvos: regras", () => {
  it("filtra por aba, busca sem acento (título e autor) e troca a ordem", () => {
    expect(ids({})).toEqual(["2", "3", "1"]);
    expect(ids({ ordem: "antigos" })).toEqual(["1", "3", "2"]);
    expect(ids({ aba: "artigo" })).toEqual(["2"]);
    expect(ids({ busca: "acao" })).toEqual(["1"]);
    expect(ids({ busca: "ANA" })).toEqual(["3"]);
  });
  it("período conta os dias de Brasília", () => {
    const agora = new Date("2026-12-24T12:00:00Z");
    expect(periodoDe("2026-12-24T03:00:00Z", agora)).toBe("Hoje");
    expect(periodoDe("2026-12-24T02:59:00Z", agora)).toBe("Esta semana"); // ainda dia 23 em Brasília
    expect(periodoDe("2026-12-10T12:00:00Z", agora)).toBe("Este mês");
    expect(periodoDe("2026-10-10T12:00:00Z", agora)).toBe("Mais antigos");
  });
  it("agrupa vizinhos do mesmo período", () => {
    expect(agruparSalvos([{ periodo: "Hoje" }, { periodo: "Hoje" }, { periodo: "Este mês" }]).map((g) => [g.periodo, g.itens.length])).toEqual([["Hoje", 2], ["Este mês", 1]]);
  });
});
