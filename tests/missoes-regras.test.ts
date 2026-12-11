import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Config } from "~/lib/economia/config-chaves";
import { EVENTOS, TIPOS_EVENTO } from "~/lib/missoes/eventos";
import {
  chaveDia,
  chavePeriodo,
  chaveRepeticao,
  chaveSemana,
  estadoDaMissao,
  ordenar,
  proximaViradaSemana,
  validarOrcamento,
  type MissaoCatalogo,
} from "~/lib/missoes/regras";
import { SISTEMA_IDS } from "~/lib/sistemas";

const sql = readFileSync("db/migrations/050_missoes.sql", "utf8");
const cfg: Config = {};
for (const [, k, v] of sql.matchAll(/\('(missoes\.[a-z_]+)',\s*(\d+)\)/g)) cfg[k] = Number(v);
const seed: (MissaoCatalogo & { ativaSql: number })[] = [
  ...sql.matchAll(/\('([a-z0-9_]+)', '([a-z_]+)', '(diaria|semanal|unica)', (\d+), (\d+), (\d+), '/g),
].map(([, code, event, period, target, coins, xp]) => ({ code, event, period, target: +target, coins: +coins, xp: +xp, ativa: true, ativaSql: 1 }));
// is_active de cada linha: o penúltimo número antes do legacy_code
for (const m of seed) {
  const linha = sql.split("\n").find((l) => l.includes(`('${m.code}',`))!;
  m.ativaSql = Number(/, (\d), (?:NULL|'[a-z0-9_]+')\)[,;]/.exec(linha)![1]);
  m.ativa = m.ativaSql === 1;
}

describe("virada diária e semanal (virada às 12h, Brasília)", () => {
  // Brasília = UTC−3: 12h00 de Brasília = 15h00Z.
  it("o dia lógico vira ao meio-dia", () => {
    expect(chaveDia(new Date("2026-12-09T14:59:00Z"), 12)).toBe("2026-12-08");
    expect(chaveDia(new Date("2026-12-09T15:00:00Z"), 12)).toBe("2026-12-09");
  });
  it("domingo às 11h59 ainda é a semana anterior; segunda 12h00 é a nova", () => {
    // 2026-12-06 é domingo; 2026-12-07 é segunda.
    expect(chaveSemana(new Date("2026-12-06T14:59:00Z"), 12)).toBe("S-2026-11-30");
    expect(chaveSemana(new Date("2026-12-06T18:00:00Z"), 12)).toBe("S-2026-11-30"); // domingo à tarde
    expect(chaveSemana(new Date("2026-12-07T14:59:00Z"), 12)).toBe("S-2026-11-30"); // segunda 11h59
    expect(chaveSemana(new Date("2026-12-07T15:00:00Z"), 12)).toBe("S-2026-12-07"); // segunda 12h00
    expect(chaveSemana(new Date("2026-12-13T14:59:00Z"), 12)).toBe("S-2026-12-07");
  });
  it("chavePeriodo", () => {
    const a = new Date("2026-12-09T20:00:00Z");
    expect(chavePeriodo("diaria", a, 12)).toBe("2026-12-09");
    expect(chavePeriodo("semanal", a, 12)).toBe("S-2026-12-07");
    expect(chavePeriodo("unica", a, 12)).toBe("unica");
  });
  it("proximaViradaSemana é a próxima segunda na hora da virada", () => {
    expect(proximaViradaSemana(new Date("2026-12-09T20:00:00Z"), 12)).toBe("2026-12-14T15:00:00.000Z");
    expect(proximaViradaSemana(new Date("2026-12-07T15:00:00Z"), 12)).toBe("2026-12-14T15:00:00.000Z"); // segunda 12h00
    expect(proximaViradaSemana(new Date("2026-12-07T14:59:00Z"), 12)).toBe("2026-12-07T15:00:00.000Z"); // segunda 11h59
    expect(proximaViradaSemana(new Date("2026-12-06T20:00:00Z"), 12)).toBe("2026-12-07T15:00:00.000Z"); // domingo
  });
});

describe("chaveRepeticao", () => {
  it("livre não tem chave; ref_dia e ref_sempre sim", () => {
    expect(chaveRepeticao("livre", "2026-12-09")).toBeNull();
    expect(chaveRepeticao("ref_dia", "2026-12-09", "post-1")).toBe("d:2026-12-09:post-1");
    expect(chaveRepeticao("ref_sempre", "2026-12-09", "post-1")).toBe("s:post-1");
  });
  it("recusa ref ausente ou com caracteres estranhos", () => {
    expect(() => chaveRepeticao("ref_dia", "2026-12-09")).toThrow();
    expect(() => chaveRepeticao("ref_sempre", "2026-12-09", "a b")).toThrow();
    expect(() => chaveRepeticao("ref_sempre", "2026-12-09", "x".repeat(65))).toThrow();
    expect(() => chaveRepeticao("ref_sempre", "2026-12-09", "'; drop")).toThrow();
  });
});

describe("estado e ordem", () => {
  it("estadoDaMissao", () => {
    expect(estadoDaMissao({ progresso: 0, meta: 2 })).toBe("andamento");
    expect(estadoDaMissao({ progresso: 2, meta: 2 })).toBe("pronta");
    expect(estadoDaMissao({ progresso: 1, meta: 2, concluida: true })).toBe("pronta");
    expect(estadoDaMissao({ progresso: 2, meta: 2, resgatada: true })).toBe("resgatada");
    expect(estadoDaMissao({ progresso: 0, meta: 2, bloqueio: "Sistema fechado" })).toBe("bloqueada");
  });
  it("ordenar: prontas, andamento, bloqueadas, resgatadas; dentro, por ordem", () => {
    const l = [
      { id: "a", estado: "resgatada", ordem: 1 },
      { id: "b", estado: "andamento", ordem: 20 },
      { id: "c", estado: "pronta", ordem: 30 },
      { id: "d", estado: "bloqueada", ordem: 5 },
      { id: "e", estado: "andamento", ordem: 10 },
      { id: "f", estado: "pronta", ordem: 3 },
    ] as const;
    expect(ordenar(l).map((x) => x.id)).toEqual(["f", "c", "e", "b", "d", "a"]);
    expect(l[0].id).toBe("a"); // não muda a lista original
  });
});

describe("migration 051 (mais missões)", () => {
  const sql51 = readFileSync("db/migrations/051_missoes_mais.sql", "utf8");
  const linhas = [...sql51.matchAll(/^\s*\('([a-z0-9_]+)', '([a-z_]+)', '(diaria|semanal|unica)', (\d+), (\d+), (\d+),/gm)].map((m) => ({ code: m[1], event: m[2], period: m[3], target: Number(m[4]), coins: Number(m[5]), xp: Number(m[6]), ativa: true }));
  it("25 missões novas; junto com o seed, passam no orçamento e não repetem código", () => {
    expect(linhas.length).toBe(25);
    expect(validarOrcamento([...seed, ...linhas], cfg)).toEqual([]);
  });
});

describe("migration 052 (interagir no Quarto Otaku)", () => {
  const sql52 = readFileSync("db/migrations/052_quarto_interacoes.sql", "utf8");
  const sql51 = readFileSync("db/migrations/051_missoes_mais.sql", "utf8");
  const ler = (s: string) => [...s.matchAll(/^\s*\('([a-z0-9_]+)', '([a-z_]+)', '(diaria|semanal|unica)', (\d+), (\d+), (\d+),/gm)].map((m) => ({ code: m[1], event: m[2], period: m[3], target: Number(m[4]), coins: Number(m[5]), xp: Number(m[6]), ativa: true }));
  it("3 missões de interagir; com o seed e a 051, passam no orçamento", () => {
    const novas = ler(sql52);
    expect(novas.map((m) => m.code)).toEqual(["d_interagir_2", "u_interagir_1", "u_interagir_25"]);
    for (const m of novas) expect(m.event).toBe("interagir_quarto");
    expect(validarOrcamento([...seed, ...ler(sql51), ...novas], cfg)).toEqual([]);
  });
});

describe("migration 053 (laços e loja do quarto)", () => {
  const sql53 = readFileSync("db/migrations/053_quarto_lacos_loja.sql", "utf8");
  const ler = (s: string) => [...s.matchAll(/^\s*\('([a-z0-9_]+)', '([a-z_]+)', '(diaria|semanal|unica)', (\d+), (\d+), (\d+),/gm)].map((m) => ({ code: m[1], event: m[2], period: m[3] }));
  it("3 missões únicas com eventos do catálogo (as diárias já estão no teto)", () => {
    const novas = ler(sql53);
    expect(novas.map((m) => m.code)).toEqual(["u_movel_1", "u_movel_5", "u_laco_3"]);
    for (const m of novas) {
      expect(m.period).toBe("unica");
      expect(EVENTOS.some((e) => e.tipo === m.event)).toBe(true);
    }
  });
});

describe("catálogo e orçamento (seed da migration 050)", () => {
  it("o seed foi lido: 19 missões e 7 chaves de configuração", () => {
    expect(seed.length).toBe(19);
    expect(Object.keys(cfg).length).toBe(7);
  });
  it("o seed passa no orçamento", () => {
    expect(validarOrcamento(seed, cfg)).toEqual([]);
  });
  it("1 AP acima do teto diário ou semanal falha", () => {
    const diarias = seed.filter((m) => m.ativa && m.period === "diaria").reduce((s, m) => s + m.coins, 0);
    const folga = cfg["missoes.teto_diario_ap"] - cfg["missoes.bonus_dia_coins"] - diarias;
    const acima = [...seed, { code: "d_extra", event: "check_in", period: "diaria", target: 1, coins: folga + 1, xp: 0, ativa: true, ativaSql: 1 }];
    expect(validarOrcamento(acima, cfg).join()).toContain("por dia");
    const noLimite = [...seed, { code: "d_extra", event: "check_in", period: "diaria", target: 1, coins: folga, xp: 0, ativa: true, ativaSql: 1 }];
    expect(validarOrcamento(noLimite, cfg)).toEqual([]);
    const semanais = seed.filter((m) => m.ativa && m.period === "semanal").reduce((s, m) => s + m.coins, 0);
    const sem = [...seed, { code: "s_extra", event: "check_in", period: "semanal", target: 1, coins: cfg["missoes.teto_semanal_ap"] - semanais + 1, xp: 0, ativa: true, ativaSql: 1 }];
    expect(validarOrcamento(sem, cfg).join()).toContain("semanais");
  });
  it("missão desligada não entra na soma", () => {
    const desligada = [...seed, { code: "d_grande", event: "check_in", period: "diaria", target: 1, coins: 99999, xp: 0, ativa: false, ativaSql: 0 }];
    expect(validarOrcamento(desligada, cfg)).toEqual([]);
  });
  it("tipo `valor` em diária falha; evento inexistente, meta 0 e código ruim também", () => {
    const base = { target: 1, coins: 0, xp: 0, ativa: true };
    expect(validarOrcamento([{ ...base, code: "d_nivel", event: "nivel", period: "diaria" }], cfg).join()).toContain("só pode ser única");
    expect(validarOrcamento([{ ...base, code: "d_xis", event: "nao_existe", period: "diaria" }], cfg).join()).toContain("não existe");
    expect(validarOrcamento([{ ...base, code: "d_zero", event: "check_in", period: "diaria", target: 0 }], cfg).join()).toContain("meta");
    expect(validarOrcamento([{ ...base, code: "Ruim!", event: "check_in", period: "diaria" }], cfg).join()).toContain("Código inválido");
    expect(validarOrcamento([{ ...base, code: "d_dup", event: "check_in", period: "diaria" }, { ...base, code: "d_dup", event: "check_in", period: "diaria" }], cfg).join()).toContain("repetido");
  });
  it("todo `event` do seed existe em EVENTOS e todo código segue o formato", () => {
    for (const m of seed) {
      expect(TIPOS_EVENTO as string[], m.code).toContain(m.event);
      expect(m.code).toMatch(/^[a-z0-9_]{3,40}$/);
    }
    expect(new Set(seed.map((m) => m.code)).size).toBe(seed.length);
  });
  it("tipos de evento: sistema existe, valor só em única no seed, cronômetro aponta para chave real", () => {
    expect(EVENTOS.length).toBe(20);
    for (const e of EVENTOS) {
      if (e.sistema) expect(SISTEMA_IDS as readonly string[], e.tipo).toContain(e.sistema);
      if ("cronometro" in e) expect(cfg[e.cronometro], e.tipo).toBeGreaterThan(0);
    }
    for (const m of seed) {
      const ev = EVENTOS.find((e) => e.tipo === m.event)!;
      if (ev.modo === "valor") expect(m.period, m.code).toBe("unica");
    }
  });
});
