// Check-in com banco de verdade: prêmio do dia, uma vez por dia (inclusive simultâneo), sequência, saves, Premium e marcos.
import { randomUUID } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { createPool, exec, query, setPool } from "~/server/db.server";
import { comprarSave, estadoCheckin, fazerCheckin } from "~/server/economia/checkin.server";
import { ErroEconomia } from "~/server/economia/carteira.server";
import { clearCache } from "~/server/cache.server";

let server: Awaited<ReturnType<typeof createDB>>;
const SEM_BAU = () => 6000; // baú "bom": +10 XP, sem AP (mantém as contas de AP dos testes)
const dia = (d: number, hora = 18) => new Date(Date.UTC(2026, 11, d, hora)); // 18h UTC = 15h em Brasília (depois da virada de meio-dia)

async function conta(w: Record<string, string | number> = {}) {
  const id = randomUUID();
  await exec("INSERT INTO users (id, email, status, origin) VALUES (?, ?, 'ativo', 'novo')", [id, `${id}@example.com`]);
  const cols = ["user_id", ...Object.keys(w)];
  await exec(`INSERT INTO wallets (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`, [id, ...Object.values(w)]);
  return id;
}
const carteira = async (id: string) => (await query<Record<string, number | string | null>>("SELECT * FROM wallets WHERE user_id = ?", [id]))[0];

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  setPool(createPool({ ...config, connectionLimit: 6 }));
  await premium(true); // os testes de Premium e Rubis abaixo contam com o sistema ligado
}, 120_000);
afterAll(async () => {
  await server?.stop();
});

/** Liga ou desliga o sistema Premium (Rubis e plano só valem com ele ligado; docs/plano-rubis-em-ap.md). */
async function premium(ligado: boolean) {
  await exec("INSERT INTO system_config (name, value) VALUES ('sistema.premium', ?) ON DUPLICATE KEY UPDATE value = VALUES(value)", [JSON.stringify({ admin: ligado, todos: ligado })]);
  clearCache();
}

describe("Premium desligado", () => {
  it("sem plano, sem multiplicador; save e prêmio de nível em AP", async () => {
    await premium(false);
    try {
      const u = await conta({ ap_coins: 5000, rubis: 3, premium_plan: "ouro", premium_until: "2027-06-01 00:00:00.000" });
      const e = await estadoCheckin(u, dia(10));
      expect(e.premio).toMatchObject({ mult: 1, plano: null });
      expect(e).toMatchObject({ moedaSave: "ap", custoSave: 1000 });
      await comprarSave(u, randomUUID(), dia(10));
      expect(await carteira(u)).toMatchObject({ ap_coins: 4000, rubis: 3, bought_streak_saves: 1 });
    } finally {
      await premium(true);
    }
  });
});

describe("check-in", () => {
  it("o primeiro paga o dia 1 (60 AP, 30 XP), grava a linha, o extrato e a carteira", async () => {
    const u = await conta();
    const r = await fazerCheckin(u, dia(10), SEM_BAU);
    expect(r.resultado).toMatchObject({ sequencia: 1, diaCiclo: 1, coins: 60, xp: 30, saveGanho: 0 });
    const w = await carteira(u);
    expect(w).toMatchObject({ ap_coins: 60, xp: 40, streak_days: 1, last_check_in: "2026-12-10" });
    const [ci] = await query<{ coins_earned: number; streak_day: number; op_id: number | null }>("SELECT coins_earned, streak_day, op_id FROM check_ins WHERE user_id = ?", [u]);
    expect(Number(ci.coins_earned)).toBe(60);
    expect(ci.op_id).not.toBeNull();
    const est = await estadoCheckin(u, dia(10));
    expect(est.jaFeito).toBe(true);
    expect(est.sequencia).toBe(1);
  });

  it("o baú entra no extrato e em check_ins, sem multiplicador Premium", async () => {
    const u = await conta({ premium_plan: "ouro", premium_until: "2027-01-01 00:00:00.000" });
    const r = await fazerCheckin(u, dia(10), () => 9999); // lendário: +500 AP
    expect(r.resultado.bau).toMatchObject({ nivel: "lendario", coins: 500 });
    expect(Number((await carteira(u)).ap_coins)).toBe(180 + 500);
    const [ci] = await query<{ chest_tier: string; chest_coins: number }>("SELECT chest_tier, chest_coins FROM check_ins WHERE user_id = ?", [u]);
    expect(ci).toMatchObject({ chest_tier: "lendario" });
    expect(Number(ci.chest_coins)).toBe(500);
    expect(Number((await query<{ n: number }>("SELECT COUNT(*) n FROM wallet_ledger WHERE user_id = ? AND source = 'checkin_bau'", [u]))[0].n)).toBe(1);
  });

  it("repetir no mesmo dia lógico não paga de novo", async () => {
    const u = await conta();
    await fazerCheckin(u, dia(10), SEM_BAU);
    const r = await fazerCheckin(u, dia(10, 20), SEM_BAU);
    expect(r.repetido).toBe(true);
    expect(Number((await carteira(u)).ap_coins)).toBe(60);
  });

  it("duas chamadas simultâneas = um pagamento e respostas iguais", async () => {
    const u = await conta();
    const [a, b] = await Promise.all([fazerCheckin(u, dia(10), SEM_BAU), fazerCheckin(u, dia(10), SEM_BAU)]);
    expect(a.resultado).toEqual(b.resultado);
    expect(Number((await carteira(u)).ap_coins)).toBe(60);
    expect(Number((await query<{ n: number }>("SELECT COUNT(*) n FROM check_ins WHERE user_id = ?", [u]))[0].n)).toBe(1);
  });

  it("no dia seguinte a sequência sobe; antes do meio-dia ainda é o dia de ontem", async () => {
    const u = await conta();
    await fazerCheckin(u, dia(10), SEM_BAU);
    const manha = await fazerCheckin(u, dia(11, 14), SEM_BAU); // 11h em Brasília do dia 11: ainda é o dia lógico 10
    expect(manha.repetido).toBe(true);
    const r = await fazerCheckin(u, dia(11, 18), SEM_BAU);
    expect(r.resultado).toMatchObject({ sequencia: 2, coins: 70, xp: 35 });
  });

  it("faltou 2 dias com 2 saves: continua e gasta os saves; sem saves: recomeça", async () => {
    const com = await conta({ streak_days: 4, last_check_in: "2026-12-07", streak_saves: 1, bought_streak_saves: 1 });
    const r = await fazerCheckin(com, dia(10), SEM_BAU);
    expect(r.resultado).toMatchObject({ sequencia: 5, savesUsados: 2, perdeu: false });
    expect(await carteira(com)).toMatchObject({ streak_saves: 0, bought_streak_saves: 0 });
    const sem = await conta({ streak_days: 4, last_check_in: "2026-12-07", streak_saves: 1 });
    const r2 = await fazerCheckin(sem, dia(10), SEM_BAU);
    expect(r2.resultado).toMatchObject({ sequencia: 1, perdeu: true });
    expect(await carteira(sem)).toMatchObject({ streak_saves: 0, streak_days: 1 });
  });

  it("Premium Ouro multiplica os AP Coins (3×) e não o XP", async () => {
    const u = await conta({ premium_plan: "ouro", premium_until: "2027-01-01 00:00:00.000" });
    const r = await fazerCheckin(u, dia(10), SEM_BAU);
    expect(r.resultado).toMatchObject({ coins: 180, xp: 30, mult: 3 });
  });

  it("dia 30 do ciclo paga +500 e avisa; dia 7 dá save só no Premium", async () => {
    const u = await conta({ streak_days: 29, last_check_in: "2026-12-09" });
    const r = await fazerCheckin(u, dia(10), SEM_BAU);
    expect(r.resultado).toMatchObject({ diaCiclo: 30, coins: 350, marcoCoins: 500 });
    expect(Number((await carteira(u)).ap_coins)).toBe(850);
    expect(Number((await query<{ n: number }>("SELECT COUNT(*) n FROM notifications WHERE user_id = ? AND type = 'checkin_marco'", [u]))[0].n)).toBe(1);
    const premium = await conta({ streak_days: 6, last_check_in: "2026-12-09", premium_plan: "prata", premium_until: "2027-01-01 00:00:00.000" });
    expect((await fazerCheckin(premium, dia(10), SEM_BAU)).resultado.saveGanho).toBe(1);
    const comum = await conta({ streak_days: 6, last_check_in: "2026-12-09" });
    expect((await fazerCheckin(comum, dia(10), SEM_BAU)).resultado.saveGanho).toBe(0);
  });

  it("quem parou antes do corte da importação não perde a sequência", async () => {
    const u = await conta({ streak_days: 20, last_check_in: "2026-11-15" });
    const est = await estadoCheckin(u, dia(10));
    expect(est).toMatchObject({ inicio: "guardada", faltou: 0, sequencia: 20, diaCiclo: 21 });
    expect(est.saves.perderia).toBe(false);
    const r = await fazerCheckin(u, dia(10), SEM_BAU);
    expect(r.resultado).toMatchObject({ sequencia: 21, perdeu: false, savesUsados: 0 });
  });

  it("conta nova: início 'nova', sem dias fora, dia 1; sequência antiga já quebrada antes do corte também recomeça sem perder saves", async () => {
    const nova = await conta();
    expect(await estadoCheckin(nova, dia(10))).toMatchObject({ inicio: "nova", faltou: 0, sequencia: 0, diaCiclo: 1 });
    const quebrada = await conta({ streak_days: 20, last_check_in: "2026-10-01", streak_saves: 1 });
    expect(await estadoCheckin(quebrada, dia(10))).toMatchObject({ inicio: "nova", faltou: 0, sequencia: 0, diaCiclo: 1 });
    const r = await fazerCheckin(quebrada, dia(10), SEM_BAU);
    expect(r.resultado).toMatchObject({ sequencia: 1, perdeu: false, savesUsados: 0 });
    expect(await carteira(quebrada)).toMatchObject({ streak_saves: 1 });
  });

  it("metas e ganchos: amanhã, marco, baú de hoje, ordem do dia e saves que salvam", async () => {
    const u = await conta({ streak_days: 28, last_check_in: "2026-12-09", ap_coins: 100 });
    const antes = await estadoCheckin(u, dia(10));
    expect(antes.amanha).toMatchObject({ diaCiclo: 30, coins: 350 });
    expect(antes.metas.marco).toMatchObject({ dia: 30, faltam: 1 });
    expect(antes.metas.pacote.alvo).toBe(1000);
    expect(antes.hojeBau).toBeNull();
    const meio = await conta({ streak_days: 11, last_check_in: "2026-12-09" });
    expect((await estadoCheckin(meio, dia(10))).metas.marco).toMatchObject({ dia: 30, faltam: 18 });
    const prata = await conta({ streak_days: 11, last_check_in: "2026-12-09", premium_plan: "prata", premium_until: "2027-01-01 00:00:00.000" });
    expect((await estadoCheckin(prata, dia(10))).metas.marco).toMatchObject({ dia: 14, save: true, faltam: 2 });
    const r = await fazerCheckin(u, dia(10), SEM_BAU);
    expect(r.resultado.ordem).toBeGreaterThanOrEqual(1);
    const depois = await estadoCheckin(u, dia(10));
    expect(depois.hojeBau).toMatchObject({ nivel: "bom", xp: 10 });
    expect(depois.metas.marco).toMatchObject({ dia: 30 });
    expect(depois.resgatesHoje).toBeGreaterThanOrEqual(1);
    const outro = await conta();
    const r2 = await fazerCheckin(outro, dia(10), SEM_BAU);
    expect(r2.resultado.ordem).toBe(r.resultado.ordem + 1);
    // faltou 2 dias, tem 1 save, máximo do plano sem Premium é 1: não dá para salvar; com Prata (máx. 2) falta 1
    const prataRisco = await conta({ streak_days: 5, last_check_in: "2026-12-07", streak_saves: 1, premium_plan: "prata", premium_until: "2027-01-01 00:00:00.000" });
    expect((await estadoCheckin(prataRisco, dia(10))).saves).toMatchObject({ perderia: true, salvavel: 1 });
    const semPlano = await conta({ streak_days: 5, last_check_in: "2026-12-07", streak_saves: 1 });
    expect((await estadoCheckin(semPlano, dia(10))).saves).toMatchObject({ perderia: true, salvavel: null });
  });

  it("comprar save: sem Rubis falha sem mudar nada; com Rubi compra; no máximo recusa", async () => {
    const u = await conta();
    await expect(comprarSave(u, randomUUID(), dia(10))).rejects.toBeInstanceOf(ErroEconomia);
    await exec("UPDATE wallets SET rubis = 3 WHERE user_id = ?", [u]);
    const pedido = randomUUID();
    await comprarSave(u, pedido, dia(10));
    expect(await carteira(u)).toMatchObject({ rubis: 2, bought_streak_saves: 1 });
    expect((await comprarSave(u, pedido, dia(10))).repetido).toBe(true); // mesmo pedido: não cobra de novo
    expect(Number((await carteira(u)).rubis)).toBe(2);
    await expect(comprarSave(u, randomUUID(), dia(10))).rejects.toThrow("máximo de saves"); // sem plano o máximo é 1
  });
});
