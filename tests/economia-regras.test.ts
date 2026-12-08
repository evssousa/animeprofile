import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Config } from "~/lib/economia/config-chaves";
import { calcularSequencia, corteIso, inicioJornada, diaCheckin, diaDoCiclo, marcoDoDia, multiplicadorPremium, proximaVirada, recompensaDoDia, sequenciaVisivel, sortearBau } from "~/lib/economia/regras";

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
    const r = calcularSequencia({ ...base, ultimo: "2026-11-15", seq: 20, hoje: "2026-12-10", saves: 1 });
    expect(r).toMatchObject({ nova: 21, savesUsados: 0, savesDepois: 1, faltou: 0, perdeu: false });
  });
  it("sequência importada que já tinha quebrado antes do corte recomeça no 1, sem gastar save nem marcar perda", () => {
    const e = { ...base, ultimo: "2026-10-01", seq: 20, hoje: "2026-12-10", saves: 0 };
    expect(calcularSequencia(e)).toMatchObject({ nova: 1, savesUsados: 0, savesDepois: 0, perdeu: false, faltou: 0 });
    expect(sequenciaVisivel(e)).toBe(0);
    const cobre = { ...e, ultimo: "2026-11-12", saves: 3 }; // faltou 3 dias até o corte, 3 saves cobrem
    expect(calcularSequencia(cobre)).toMatchObject({ nova: 21, savesDepois: 3 });
    expect(sequenciaVisivel(cobre)).toBe(20);
  });
  it("início da jornada: nova, guardada ou já jogando", () => {
    expect(inicioJornada({ ...base, ultimo: null, seq: 0, hoje: "2026-12-10" })).toBe("nova");
    expect(inicioJornada({ ...base, ultimo: "2026-11-16", seq: 5, hoje: "2026-12-10" })).toBe("guardada");
    expect(inicioJornada({ ...base, ultimo: "2026-10-01", seq: 5, hoje: "2026-12-10" })).toBe("nova");
    expect(inicioJornada({ ...base, ultimo: "2026-12-07", seq: 5, hoje: "2026-12-10" })).toBeNull();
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

describe("baú do dia", () => {
  it("limites das faixas: 5999 comum, 6000 bom, 8499 bom, 8500 incomum, 9989 incomum, 9990 raro, 9997 raro, 9998 lendário", () => {
    const n = (r: number) => sortearBau(r, cfg).nivel;
    expect([n(0), n(5999), n(6000), n(8499), n(8500), n(9989), n(9990), n(9997), n(9998), n(9999)]).toEqual(["comum", "comum", "bom", "bom", "incomum", "incomum", "raro", "raro", "lendario", "lendario"]);
  });
  it("prêmios: comum 20 AP, bom 10 XP, incomum 15 AP + 8 XP, raro 200 AP, lendário 500 AP", () => {
    expect(sortearBau(0, cfg)).toMatchObject({ coins: 20, xp: 0 });
    expect(sortearBau(6000, cfg)).toMatchObject({ coins: 0, xp: 10 });
    expect(sortearBau(8500, cfg)).toMatchObject({ coins: 15, xp: 8 });
    expect(sortearBau(9990, cfg)).toMatchObject({ coins: 200 });
    expect(sortearBau(9999, cfg)).toMatchObject({ coins: 500 });
  });
});
