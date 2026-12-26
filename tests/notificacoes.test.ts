import { describe, expect, it } from "vitest";
import { agrupar, categoriaDe, partes, periodoDe, quandoFoi, separarPremio, textoDoGrupo, type Aviso } from "~/lib/notificacoes";

const AGORA = Date.parse("2026-12-25T15:00:00Z"); // meio-dia em Brasília, sexta
const a = (id: string, tipo: string, quando: string, x: Partial<Aviso> = {}): Aviso => ({ id, tipo, mensagem: "m", link: null, lida: false, quando, ...x });
const ator = (nome: string) => ({ nome, username: nome.toLowerCase(), retrato: null, relacao: "nenhuma" as const });

describe("avisos: regras puras", () => {
  it("separa o AP do texto sem perder o resto", () => {
    expect(separarPremio("Nível 16 alcançado! Você recebeu +160 AP Coins.")).toEqual({ texto: "Nível 16 alcançado!", ap: 160, extra: null });
    expect(separarPremio("Nível 5 alcançado! Você recebeu +50 coins · +2 rubis.")).toEqual({ texto: "Nível 5 alcançado!", ap: 50, extra: "+2 rubis" });
    expect(separarPremio("Ciclo de 30 dias completo! Bônus de +500 AP Coins.")).toMatchObject({ texto: "Ciclo de 30 dias completo!", ap: 500 });
    expect(separarPremio("Álbum “Bleach” completo! +300 AP Coins · +120 XP.")).toEqual({ texto: "Álbum “Bleach” completo!", ap: 300, extra: "+120 XP" });
    expect(separarPremio("365 dias seguidos! Você ganhou +5000 AP Coins e o emblema “Um ano de Anime Profile”.")).toMatchObject({ ap: 5000, extra: "Também ganhou o emblema “Um ano de Anime Profile”" });
    expect(separarPremio("Seu laço com Lia subiu para Nakama (+30 AP)")).toEqual({ texto: "Seu laço com Lia subiu para Nakama", ap: 30, extra: null });
    expect(separarPremio("7 dias seguidos com Lia! +50 AP")).toMatchObject({ texto: "7 dias seguidos com Lia!", ap: 50 });
    expect(separarPremio("Saiu o episódio 8 de Dandadan.")).toEqual({ texto: "Saiu o episódio 8 de Dandadan.", ap: null, extra: null });
  });
  it("negrito: nome, aspas (que saem) e quantidade; o texto continua inteiro", () => {
    const p = partes("Téo (o 1º) respondeu em “Notícia”", "Téo (o 1º)");
    expect(p.filter((x) => x.forte).map((x) => x.t)).toEqual(["Téo (o 1º)", "Notícia"]);
    expect(partes("Falta só 1 figurinha para completar “Bleach”.").map((x) => x.t).join("")).toBe("Falta só 1 figurinha para completar Bleach.");
  });
  it("datas pelo calendário de Brasília", () => {
    expect(periodoDe("2026-12-25T02:00:00Z", AGORA)).toBe("Ontem"); // 23h do dia 24 em Brasília
    expect(quandoFoi("2026-12-25T02:00:00Z", AGORA)).toBe("ontem, 23h00");
    expect(quandoFoi("2026-12-25T14:56:00Z", AGORA)).toBe("há 4 min");
    expect(quandoFoi("2026-12-23T15:00:00Z", AGORA)).toBe("quarta");
    expect(quandoFoi("2026-11-02T15:00:00Z", AGORA)).toBe("02/11/2026");
  });
  it("junta episódios do dia e visitas de pessoas diferentes; o resto fica separado", () => {
    const ep = (id: string, q: string) => a(id, `anime_release:${id}:8:X`, q, { anime: { titulo: "X", episodio: 8 } });
    const g = agrupar([
      ep("1", "2026-12-25T14:00:00Z"), a("n", "level_reward", "2026-12-25T13:30:00Z"), ep("2", "2026-12-25T13:00:00Z"), ep("3", "2026-12-24T13:00:00Z"),
      a("q1", "quarto_interacao:oi", "2026-12-25T12:00:00Z", { ator: ator("Lia"), lida: true }), a("q2", "quarto_interacao:abraco", "2026-12-25T11:00:00Z", { ator: ator("Caio") }),
      a("q2", "quarto_interacao:abraco", "2026-12-25T11:00:00Z", { ator: ator("Caio") }),
    ]);
    expect(g.map((x) => x.ids)).toEqual([["1", "2"], ["n"], ["3"], ["q1", "q2"]]);
    expect(g[3].lida).toBe(false);
    expect(textoDoGrupo(g[0].avisos)).toBe("2 episódios novos dos animes que você segue");
    expect(textoDoGrupo(g[3].avisos)).toBe("Lia e “Caio” passaram no seu quarto");
    expect(textoDoGrupo([...g[3].avisos, a("q3", "quarto_interacao:oi", "2026-12-25T10:00:00Z", { ator: ator("Duda") })])).toBe("Lia e mais 2 pessoas passaram no seu quarto");
  });
  it("lembretes iguais viram um só; prêmios iguais, não", () => {
    const g = agrupar([a("1", "streak_warning", "2026-12-25T14:00:00Z", { mensagem: "Em risco" }), a("2", "checkin_marco", "2026-12-24T14:00:00Z", { mensagem: "Ciclo de 30 dias completo! Bônus de +500 AP Coins." }), a("3", "streak_warning", "2026-12-20T14:00:00Z", { mensagem: "Em risco" }), a("4", "checkin_marco", "2026-11-24T14:00:00Z", { mensagem: "Ciclo de 30 dias completo! Bônus de +500 AP Coins." })]);
    expect(g.map((x) => x.ids)).toEqual([["1", "3"], ["2"], ["4"]]);
    expect(textoDoGrupo(g[0].avisos)).toBe("Em risco");
  });
  it("categoria pelo começo do tipo", () => {
    expect([categoriaDe("seguiu:x"), categoriaDe("anime_release:1:2:X"), categoriaDe("album_complete"), categoriaDe("room_launch")]).toEqual(["pessoas", "animes", "premios", null]);
  });
});
