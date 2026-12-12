// Laços do Quarto Otaku, regras puras (docs/plano-quarto-lacos-loja.md): níveis, liberações e a sequência de dias dos dois.
import { describe, expect, it } from "vitest";
import { diaAnterior, liberada, NIVEIS_LACO, nivelDoLaco, passoSequencia, pontosDaInteracao, progressoLaco, situacaoSequencia, type EstadoSequencia } from "~/lib/mundo/lacos";

const vazio: EstadoSequencia = { seq: 0, dia: null, ultA: null, ultB: null, melhor: 0 };

describe("níveis do laço", () => {
  it("sobe nos limites e para em Nakama", () => {
    expect(nivelDoLaco(0).id).toBe("conhecidos");
    expect(nivelDoLaco(4).id).toBe("conhecidos");
    expect(nivelDoLaco(5).id).toBe("colegas");
    expect(nivelDoLaco(15).id).toBe("parceiros");
    expect(nivelDoLaco(35).id).toBe("melhores");
    expect(nivelDoLaco(999).id).toBe("nakama");
    expect(NIVEIS_LACO.map((n) => n.min)).toEqual([0, 5, 15, 35, 70]);
  });
  it("progresso até o próximo", () => {
    expect(progressoLaco(10)).toMatchObject({ falta: 5, fracao: 0.5, proximo: { id: "parceiros" } });
    expect(progressoLaco(80)).toMatchObject({ proximo: null, falta: 0, fracao: 1 });
  });
  it("dança, batalha e coração liberam por nível; o resto desde o começo", () => {
    expect(liberada("abraco", 0)).toBe(true);
    expect(liberada("danca", 0)).toBe(false);
    expect(liberada("danca", 1)).toBe(true);
    expect(liberada("batalha", 1)).toBe(false);
    expect(liberada("batalha", 2)).toBe(true);
    expect(liberada("coracao", 2)).toBe(false);
    expect(liberada("coracao", 3)).toBe(true);
  });
  it("retribuir vale ponto em dobro", () => {
    expect(pontosDaInteracao(false)).toBe(1);
    expect(pontosDaInteracao(true)).toBe(2);
  });
});

describe("sequência de dias", () => {
  it("só conta o dia em que os dois mandaram", () => {
    let e = passoSequencia(vazio, "a", "2026-12-10");
    expect(e.seq).toBe(0);
    e = passoSequencia(e, "a", "2026-12-10");
    expect(e.seq).toBe(0);
    e = passoSequencia(e, "b", "2026-12-10");
    expect(e).toMatchObject({ seq: 1, dia: "2026-12-10", melhor: 1 });
    e = passoSequencia(e, "b", "2026-12-10"); // de novo no mesmo dia: nada muda
    expect(e.seq).toBe(1);
  });
  it("dia seguido soma; buraco recomeça em 1 e guarda a melhor", () => {
    let e = passoSequencia(passoSequencia(vazio, "a", "2026-12-10"), "b", "2026-12-10");
    e = passoSequencia(passoSequencia(e, "b", "2026-12-11"), "a", "2026-12-11");
    expect(e).toMatchObject({ seq: 2, dia: "2026-12-11", melhor: 2 });
    e = passoSequencia(passoSequencia(e, "a", "2026-12-13"), "b", "2026-12-13");
    expect(e).toMatchObject({ seq: 1, dia: "2026-12-13", melhor: 2 });
  });
  it("situação: viva hoje, em risco (fechou ontem) e quem falta", () => {
    const e: EstadoSequencia = { seq: 4, dia: "2026-12-10", ultA: "2026-12-11", ultB: "2026-12-10", melhor: 4 };
    expect(situacaoSequencia(e, "2026-12-10", true)).toMatchObject({ estado: "viva", dias: 4 });
    expect(situacaoSequencia(e, "2026-12-11", true)).toEqual({ dias: 4, estado: "risco", faltaEu: false, faltaOutro: true });
    expect(situacaoSequencia(e, "2026-12-11", false)).toEqual({ dias: 4, estado: "risco", faltaEu: true, faltaOutro: false });
    expect(situacaoSequencia(e, "2026-12-12", true)).toMatchObject({ estado: "nenhuma", dias: 0 });
  });
  it("dia anterior atravessa mês e ano", () => {
    expect(diaAnterior("2027-01-01")).toBe("2026-12-31");
    expect(diaAnterior("2026-03-01")).toBe("2026-02-28");
  });
});
