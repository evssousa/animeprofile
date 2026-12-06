import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Config } from "~/lib/economia/config-chaves";
import { calcularSequencia, corteIso, diaCheckin, diaDoCiclo, marcoDoDia, multiplicadorPremium, proximaVirada, recompensaDoDia, sequenciaVisivel } from "~/lib/economia/regras";

const cfg: Config = {};
for (const [, k, v] of readFileSync("db/migrations/029_economia.sql", "utf8").matchAll(/\('([a-z0-9_.]+)',\s*(\d+)\)/g)) cfg[k] = Number(v);

describe("dia lógico do check-in", () => {
  it("vira ao meio-dia de Brasília: 11:59 e 12:00 são dias diferentes", () => {
    expect(diaCheckin(new Date("2026-12-06T14:59:00Z"), 12)).toBe("2026-12-05"); // 11:59 em Brasília
    expect(diaCheckin(new Date("2026-12-06T15:00:00Z"), 12)).toBe("2026-12-06"); // 12:00
  });
  it("23:59 e 00:01 caem no mesmo dia lógico", () => {
    expect(diaCheckin(new Date("2026-12-07T02:59:00Z"), 12)).toBe("2026-12-06"); // 23:59
    expect(diaCheckin(new Date("2026-12-07T03:01:00Z"), 12)).toBe("2026-12-06"); // 00:01
  });
  it("a próxima virada é o meio-dia seguinte em Brasília", () => {
    expect(proximaVirada(new Date("2026-12-06T18:00:00Z"), 12)).toBe("2026-12-07T15:00:00.000Z");
    expect(proximaVirada(new Date("2026-12-06T10:00:00Z"), 12)).toBe("2026-12-06T15:00:00.000Z");
  });
});

describe("prêmio e ciclo", () => {
  it("dia 31 vira 1; dia 1 = 60/30; dia 30 = 350/175", () => {
    expect(diaDoCiclo(30)).toBe(30);
    expect(diaDoCiclo(31)).toBe(1);
    expect(diaDoCiclo(365)).toBe(5);
    expect(recompensaDoDia(1, cfg)).toEqual({ coins: 60, xp: 30 });
    expect(recompensaDoDia(30, cfg)).toEqual({ coins: 350, xp: 175 });
  });
  it("Premium multiplica só se estiver ativo; Ouro 3×", () => {
    const agora = new Date("2026-12-06T12:00:00Z");
    expect(multiplicadorPremium(null, null, agora, cfg)).toBe(1);
    expect(multiplicadorPremium("ouro", "2026-12-20 00:00:00.000", agora, cfg)).toBe(3);
    expect(multiplicadorPremium("bronze", "2026-12-20 00:00:00.000", agora, cfg)).toBe(1.5);
    expect(multiplicadorPremium("ouro", "2026-12-01 00:00:00.000", agora, cfg)).toBe(1);
    expect(Math.floor(60 * 1.5)).toBe(90);
  });
  it("marcos: save nos dias 7/14/21 só no Premium, 500 no dia 30, 5000 em 365", () => {
    expect(marcoDoDia(7, 7, true, cfg).save).toBe(true);
    expect(marcoDoDia(7, 7, false, cfg).save).toBe(false);
    expect(marcoDoDia(30, 30, false, cfg).coins30).toBe(500);
    expect(marcoDoDia(5, 365, false, cfg)).toMatchObject({ ano: true, coinsAno: 5000 });
  });
});

describe("sequência", () => {
  const base = { saves: 0, comprados: 0, corte: corteIso(20261116), maxSeq: 365 };
  it("primeiro check-in = 1; ontem → +1", () => {
    expect(calcularSequencia({ ...base, ultimo: null, seq: 0, hoje: "2026-12-10" }).nova).toBe(1);
    expect(calcularSequencia({ ...base, ultimo: "2026-12-09", seq: 4, hoje: "2026-12-10" }).nova).toBe(5);
  });
  it("faltou 2 dias com 2 saves: continua e gasta os grátis antes dos comprados", () => {
    const r = calcularSequencia({ ...base, ultimo: "2026-12-07", seq: 4, hoje: "2026-12-10", saves: 1, comprados: 1 });
    expect(r).toMatchObject({ nova: 5, savesUsados: 2, savesDepois: 0, compradosDepois: 0, perdeu: false });
  });
  it("faltou 2 dias com 1 save: perde tudo e volta ao 1", () => {
    const r = calcularSequencia({ ...base, ultimo: "2026-12-07", seq: 4, hoje: "2026-12-10", saves: 1 });
    expect(r).toMatchObject({ nova: 1, savesDepois: 0, perdeu: true });
  });
  it("quem parou até o corte da importação continua sem gastar save", () => {
    const r = calcularSequencia({ ...base, ultimo: "2026-11-10", seq: 20, hoje: "2026-12-10", saves: 1 });
    expect(r).toMatchObject({ nova: 21, savesUsados: 0, savesDepois: 1 });
  });
  it("passou de 365 volta a 1", () => {
    expect(calcularSequencia({ ...base, ultimo: "2026-12-09", seq: 365, hoje: "2026-12-10" }).nova).toBe(1);
  });
  it("sequência visível: 0 quando já se perdeu de vez", () => {
    expect(sequenciaVisivel({ ...base, ultimo: "2026-12-09", seq: 8, hoje: "2026-12-10" })).toBe(8);
    expect(sequenciaVisivel({ ...base, ultimo: "2026-12-01", seq: 8, hoje: "2026-12-10" })).toBe(0);
    expect(sequenciaVisivel({ ...base, ultimo: "2026-12-07", seq: 8, hoje: "2026-12-10", saves: 2 })).toBe(8);
  });
});
