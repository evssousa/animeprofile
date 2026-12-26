import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CHAVES, validarMudancas, type Config } from "~/lib/economia/config-chaves";
import { TIPOS_GERAIS } from "~/lib/economia/pacotes";
import { livresParaVenda, voltaMedia } from "~/lib/economia/venda";
import { diaBrasilia, inicioMes, inicioSemana, maxSaves } from "~/lib/economia/regras";

const sql = readFileSync("db/migrations/029_economia.sql", "utf8") + readFileSync("db/migrations/035_loja.sql", "utf8") + readFileSync("db/migrations/050_missoes.sql", "utf8") + readFileSync("db/migrations/054_social_marcos.sql", "utf8") + readFileSync("db/migrations/055_amigos_bloqueio.sql", "utf8") + readFileSync("db/migrations/057_bau_amizade.sql", "utf8") + readFileSync("db/migrations/058_vitrine_semana.sql", "utf8") + readFileSync("db/migrations/063_cadastro.sql", "utf8") + readFileSync("db/migrations/065_rubis_em_ap.sql", "utf8") + readFileSync("db/migrations/068_pacotes_por_raridade.sql", "utf8") + readFileSync("db/migrations/080_figurinhas_ciclo.sql", "utf8");
const padroes: Config = {};
/** Pacotes que saíram de venda (068 e o Clássico em 2026-12-25): as chaves ficam no banco, fora do painel. */
const APOSENTADAS = ["pacote.ap1", "pacote.ap10", "pacote.album1", "pacote.album3", "pacote.rubi5_raro", "pacote.rubi5_epico", "pacote.rubi_album1", "sorteio.rubi_album_raro", "sorteio.rubi_album_epico", "sorteio.rubi_album_lendario"];
for (const [, k, v] of sql.matchAll(/\('([a-z0-9_.]+)',\s*(\d+)\)/g)) padroes[k] = Number(v);
for (const k of APOSENTADAS) delete padroes[k];

describe("catálogo da configuração da economia", () => {
  it("toda chave do catálogo está nos INSERTs das migrations 029, 035, 050, 054, 055, 057, 058, 063, 065, 068 e 080 (e vice-versa)", () => {
    expect(Object.keys(padroes).sort()).toEqual(CHAVES.map((c) => c.key).sort());
  });
  it("os valores padrão respeitam os limites e as somas", () => {
    expect(validarMudancas(padroes, padroes)).toEqual([]);
  });
  it("recusa pesos que não somam 100, baú acima de 10000 e valor fora do limite", () => {
    expect(validarMudancas(padroes, { "sorteio.peso_comum": 70 }).join()).toContain("somar 100");
    expect(validarMudancas(padroes, { "bau.comum_bp": 9000 }).join()).toContain("baú");
    expect(validarMudancas(padroes, { "checkin.virada_hora": 24 }).length).toBe(1);
    expect(validarMudancas(padroes, { "destaque.desconto_min": 60, "destaque.desconto_max": 50 }).length).toBeGreaterThan(0);
    expect(validarMudancas(padroes, { "nao.existe": 1 }).length).toBe(1);
  });
});

describe("venda de repetidas", () => {
  it("com os preços padrão nenhum pacote devolve nem a metade do que custa", () => {
    for (const t of [...TIPOS_GERAIS, "album5"] as const) expect(voltaMedia(t, padroes)).toBeLessThan(padroes[`pacote.${t}`] / 2);
  });
  it("recusa preços com que daria para fabricar moeda, pela venda ou baixando o pacote", () => {
    expect(validarMudancas(padroes, { "venda.comum": 400 }).join()).toContain("Comum+");
    expect(validarMudancas(padroes, { "pacote.geral5_lendario": 4800 }).join()).toContain("Lendária");
    expect(validarMudancas(padroes, { "venda.comum": 30 })).toEqual([]);
  });
  it("a última cópia fica e a venda não passa dos fragmentos", () => {
    expect([livresParaVenda(1, 5), livresParaVenda(4, 1), livresParaVenda(4, 9), livresParaVenda(0, 0)]).toEqual([0, 1, 3, 0]);
  });
});

describe("datas de Brasília", () => {
  it("o dia civil usa o fuso de Brasília", () => {
    expect(diaBrasilia(new Date("2026-12-07T02:30:00Z"))).toBe("2026-12-06"); // 23h30 do dia 6 em Brasília
    expect(diaBrasilia(new Date("2026-12-07T03:00:00Z"))).toBe("2026-12-07");
  });
  it("semana começa na segunda e mês no dia 1", () => {
    expect(inicioSemana(new Date("2026-12-06T15:00:00Z"))).toBe("2026-11-30"); // domingo
    expect(inicioSemana(new Date("2026-12-07T15:00:00Z"))).toBe("2026-12-07"); // segunda
    expect(inicioMes(new Date("2026-12-31T15:00:00Z"))).toBe("2026-12-01");
  });
  it("máximo de saves: sem plano 1, plano vencido volta ao padrão", () => {
    const agora = new Date("2026-12-06T12:00:00Z");
    expect(maxSaves(null, null, agora, padroes)).toBe(1);
    expect(maxSaves("ouro", "2026-12-10 00:00:00.000", agora, padroes)).toBe(3);
    expect(maxSaves("prata", "2026-12-10 00:00:00.000", agora, padroes)).toBe(2);
    expect(maxSaves("ouro", "2026-12-01 00:00:00.000", agora, padroes)).toBe(1);
  });
});
