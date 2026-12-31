// Regras da página /conquistas, sem banco. docs/plano-conquistas.md.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { proximaJanela, type EventoCalendario } from "~/lib/perfil/eventos";
import { sistemaDaConquista, TIPOS_OCULTOS } from "~/lib/perfil/conquistas";
import { ACOES_EVENTO } from "~/server/perfil/entrega-conquistas.server";
import { acaoDoEvento, comoGanhar, escolherPerto, estados, falta, textosDoEvento, traco, type MedalhaVista } from "~/lib/perfil/trilhas";

const m = (x: Partial<MedalhaVista>): MedalhaVista => ({ id: "x", nome: "X", como: "", raridade: "comum", icone: null, meta: 10, valor: 0, estado: "proxima", ganhaEm: null, reliquia: false, acao: { rotulo: "Ir", to: "/noticias" }, tipo: "posts_read", ...x });
const ev = (slug: string, sm: number, sd: number, em = sm, ed = sd): EventoCalendario => ({ slug, start_month: sm, start_day: sd, end_month: em, end_day: ed, activity: "check_in", threshold: 1 });

describe("trilhas", () => {
  it("só o primeiro degrau que falta é o próximo; nas avulsas, todos", () => {
    const l = [{ tem: true, valor: 5, meta: 1 }, { tem: false, valor: 12, meta: 10 }, { tem: false, valor: 12, meta: 50 }, { tem: false, valor: 12, meta: 100 }];
    expect(estados(l, false)).toEqual(["tem", "pronta", "proxima", "longe"]);
    expect(estados(l, true)).toEqual(["tem", "pronta", "proxima", "proxima"]);
  });
  it("traço conta do degrau anterior; contas diferentes, do zero", () => {
    expect(traco(m({ meta: 50, estado: "tem" }), m({ meta: 100, valor: 75 }))).toBe(50);
    expect(traco(m({ meta: 1, estado: "tem", tipo: "sticker_evolution" }), m({ meta: 10, valor: 7, tipo: "stickers_3_stars" }))).toBe(70);
    expect(traco(m({}), m({ estado: "longe", valor: 9 }))).toBe(0);
  });
  it("textos", () => {
    expect(falta(m({ valor: 9 }))).toBe("falta 1");
    expect(falta(m({ meta: 100_000 }))).toBe("faltam 100.000");
    expect(comoGanhar("posts_read", 1, "")).toBe("Leia a sua primeira notícia.");
    expect(comoGanhar("level_reached", 1, "Chegou lá")).toBe("Chegou lá");
    expect(comoGanhar("tipo_novo", 3, "Do banco")).toBe("Do banco");
  });
  it("faixa de cima: as mais adiantadas; sem três delas, os primeiros passos", () => {
    const a = [m({ id: "a", valor: 4 }), m({ id: "b", valor: 9 }), m({ id: "c", valor: 6 }), m({ id: "d", valor: 5 }), m({ id: "e", estado: "tem" })];
    expect(escolherPerto(a, true)).toMatchObject({ comeco: false, medalhas: [{ id: "b" }, { id: "c" }, { id: "d" }] });
    const b = [m({ id: "p", tipo: "profile_updated", meta: 1 }), m({ id: "z", tipo: "likes_given" }), m({ id: "f", tipo: "stickers_collected", meta: 1 }), m({ id: "n", tipo: "posts_read", meta: 1 })];
    expect(escolherPerto(b, true).medalhas.map((x) => x.id)).toEqual(["n", "f", "p"]);
  });
});

describe("emblemas de data", () => {
  it("tarefa e sistema de cada um combinam com a migration", () => {
    const sql = readFileSync("db/migrations/095_tarefas_emblemas.sql", "utf8");
    const DO: Record<string, string | null> = { anime_favorite: "animes-listas", sticker_pack: "figurinhas", comment: "comentarios", room_interact: "quarto", quiz: "quiz", follow: "amigos", post_read: null };
    const linhas = [...sql.matchAll(/activity = '(\w+)', threshold = \d+ WHERE slug = '(\w+)'/g)];
    expect(linhas).toHaveLength(9);
    for (const [, acao, slug] of linhas) {
      expect(ACOES_EVENTO[acao], slug).toBeTypeOf("function");
      expect(acaoDoEvento(acao), slug).not.toBeNull();
      expect(sistemaDaConquista(`event:${slug}`), slug).toBe(DO[acao]);
      expect(TIPOS_OCULTOS as readonly string[]).not.toContain(`event:${slug}`);
    }
  });
});

describe("próxima data", () => {
  it("deste ano, valendo ou do ano que vem", () => {
    expect(proximaJanela(ev("x", 12, 31), "2026-12-30").inicio).toBe("2026-12-31");
    expect(proximaJanela(ev("x", 1, 1), "2026-12-30").inicio).toBe("2027-01-01");
    expect(proximaJanela(ev("golden", 4, 29, 5, 5), "2027-05-02")).toEqual({ inicio: "2027-04-29", fim: "2027-05-05" });
    expect(proximaJanela(ev("dia_maes_otaku", 5, 10), "2026-12-30").inicio).toBe("2027-05-09");
  });
  it("textos do dia, da véspera e do período", () => {
    const j = { inicio: "2026-12-31", fim: "2026-12-31" };
    expect(textosDoEvento(j, "2026-12-30", "check_in", 1)).toEqual({ como: "Faça o check-in em 31 de dezembro.", data: "31/12", quando: "Amanhã", em: 1 });
    expect(textosDoEvento(j, "2026-12-31", "check_in", 1).quando).toBe("É hoje");
    expect(textosDoEvento({ inicio: "2027-04-29", fim: "2027-05-05" }, "2027-05-01", "check_in", 7)).toEqual({ como: "Faça 7 check-ins de 29 de abril a 5 de maio.", data: "29/04 a 05/05", quando: "Até 05/05", em: 0 });
    expect(textosDoEvento({ inicio: "2027-01-01", fim: "2027-01-01" }, "2026-12-30", "check_in", 1).como).toBe("Faça o check-in em 1º de janeiro.");
  });
});
