// Porta única da carteira com banco de verdade: extrato, idempotência, concorrência, nível, saves, configuração ausente.
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { createPool, exec, query, setPool } from "~/server/db.server";
import { limparCacheConfig, mudancaGrande, salvarConfig, voltarValor, historicoConfig } from "~/server/economia/config.server";
import { SaldoInsuficiente, extrato, operacao } from "~/server/economia/carteira.server";

let server: Awaited<ReturnType<typeof createDB>>;
const U = "00000001-0000-4000-8000-000000000000";
const V = "00000002-0000-4000-8000-000000000000";

const carteira = async (id: string) => (await query<Record<string, number>>("SELECT * FROM wallets WHERE user_id = ?", [id]))[0];
const n = async (sql: string, p: unknown[] = []) => Number((await query<{ n: number }>(sql, p))[0].n);

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  setPool(createPool({ ...config, connectionLimit: 6 }));
  for (const [id, em] of [[U, "a@example.com"], [V, "b@example.com"]]) await exec("INSERT INTO users (id, email, status, origin) VALUES (?, ?, 'ativo', 'novo')", [id, em]);
  await exec("INSERT INTO level_rewards (level, coins, rubis, streak_saves) VALUES (2, 100, 0, 0), (3, 150, 0, 1), (4, 200, 0, 0)");
}, 120_000);
afterAll(async () => {
  await server?.stop();
});

describe("carteira: operação única", () => {
  it("credita, grava o extrato com o saldo depois e cria a carteira que faltava", async () => {
    const r = await operacao(U, "admin", "t:credito", async (ctx) => {
      await ctx.creditar("ap", 300, "admin");
      await ctx.creditar("rubi", 2, "admin");
      return { ok: true };
    });
    expect(r).toEqual({ resultado: { ok: true }, repetido: false });
    const w = await carteira(U);
    expect(w.ap_coins).toBe(300);
    expect(w.rubis).toBe(2);
    expect(w.total_coins_earned).toBe(300);
    expect(w.weekly_coins).toBe(300);
    const ex = await extrato(U);
    expect(ex.map((l) => [l.currency, l.delta, l.balance_after]).sort()).toEqual([["ap", 300, 300], ["rubi", 2, 2]]);
  });

  it("a mesma chave devolve o resultado guardado e não paga de novo", async () => {
    const regra = async (ctx: Parameters<Parameters<typeof operacao>[3]>[0]) => {
      await ctx.creditar("ap", 50, "admin");
      return { v: 1 };
    };
    await operacao(U, "admin", "t:repete", regra);
    const antes = (await carteira(U)).ap_coins;
    const r2 = await operacao(U, "admin", "t:repete", regra);
    expect(r2).toEqual({ resultado: { v: 1 }, repetido: true });
    expect((await carteira(U)).ap_coins).toBe(antes);
  });

  it("duas chamadas simultâneas com a mesma chave pagam uma vez e respondem igual", async () => {
    const regra = async (ctx: Parameters<Parameters<typeof operacao>[3]>[0]) => {
      await ctx.creditar("ap", 70, "admin");
      return { x: 7 };
    };
    const antes = (await carteira(U)).ap_coins;
    const [a, b] = await Promise.all([operacao(U, "admin", "t:simultanea", regra), operacao(U, "admin", "t:simultanea", regra)]);
    expect(a.resultado).toEqual(b.resultado);
    expect([a.repetido, b.repetido].sort()).toEqual([false, true]);
    expect((await carteira(U)).ap_coins).toBe(antes + 70);
  });

  it("saldo insuficiente desfaz tudo (nem a operação nem o extrato ficam)", async () => {
    const antes = await carteira(V);
    const ops = await n("SELECT COUNT(*) AS n FROM economy_ops");
    await expect(
      operacao(V, "admin", "t:sem-saldo", async (ctx) => {
        await ctx.creditar("ap", 10, "admin");
        await ctx.debitar("ap", 999, "admin");
      }),
    ).rejects.toBeInstanceOf(SaldoInsuficiente);
    expect(await carteira(V)).toEqual(antes);
    expect(await n("SELECT COUNT(*) AS n FROM economy_ops")).toBe(ops);
    expect(await n("SELECT COUNT(*) AS n FROM wallet_ledger WHERE user_id = ?", [V])).toBe(0);
  });

  it("duas compras simultâneas com saldo para uma: uma passa, a outra falha, saldo nunca negativo", async () => {
    await operacao(V, "admin", "t:v-credito", (ctx) => ctx.creditar("ap", 100, "admin"));
    const gasto = (k: string) => operacao(V, "admin", k, (ctx) => ctx.debitar("ap", 80, "admin"));
    const r = await Promise.allSettled([gasto("t:c1"), gasto("t:c2")]);
    expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(1);
    expect(r.filter((x) => x.status === "rejected")).toHaveLength(1);
    expect((await carteira(V)).ap_coins).toBe(20);
  });

  it("subir de nível paga a recompensa uma vez, avisa, e a última linha do extrato bate com a carteira", async () => {
    // nível 3 = ceil(200*(1.5^2-1)) = 250 XP
    await operacao(U, "admin", "t:xp1", (ctx) => ctx.creditar("xp", 260, "admin"));
    let w = await carteira(U);
    expect(w.level).toBe(3);
    expect(await n("SELECT COUNT(*) AS n FROM level_reward_claims WHERE user_id = ?", [U])).toBe(2);
    expect(w.streak_saves).toBe(1);
    const apAntes = w.ap_coins;
    await operacao(U, "admin", "t:xp2", (ctx) => ctx.creditar("xp", 5, "admin")); // continua no nível 3: nada novo
    w = await carteira(U);
    expect(w.ap_coins).toBe(apAntes);
    expect(await n("SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND type = 'level_reward'", [U])).toBe(2);
    const [ultimo] = await query<{ balance_after: number }>("SELECT balance_after FROM wallet_ledger WHERE user_id = ? AND currency = 'ap' ORDER BY id DESC LIMIT 1", [U]);
    expect(Number(ultimo.balance_after)).toBe(w.ap_coins);
  });

  it("não paga nível que já está em level_reward_claims (veio do site antigo)", async () => {
    await exec("INSERT INTO level_reward_claims (id, user_id, level, granted) VALUES (UUID(), ?, 2, '{}'), (UUID(), ?, 3, '{}'), (UUID(), ?, 4, '{}')", [V, V, V]);
    const antes = (await carteira(V)).ap_coins;
    await operacao(V, "admin", "t:v-xp", (ctx) => ctx.creditar("xp", 1000, "admin"));
    expect((await carteira(V)).ap_coins).toBe(antes);
  });

  it("save acima do máximo do plano se perde", async () => {
    await exec("UPDATE wallets SET streak_saves = 1, bought_streak_saves = 0 WHERE user_id = ?", [V]); // sem plano: máximo 1
    const r = await operacao(V, "admin", "t:save", (ctx) => ctx.darSave(2, "admin"));
    expect(r.resultado).toBe(0);
    expect((await carteira(V)).streak_saves).toBe(1);
  });

  it("configuração ausente: a operação não roda e nada é gravado", async () => {
    await exec("DELETE FROM economy_config WHERE `key` = 'pacote.album5'");
    limparCacheConfig();
    const ops = await n("SELECT COUNT(*) AS n FROM economy_ops");
    await expect(operacao(U, "admin", "t:sem-config", (ctx) => ctx.creditar("ap", 1, "admin"))).rejects.toThrow("Configuração ausente: pacote.album5");
    expect(await n("SELECT COUNT(*) AS n FROM economy_ops")).toBe(ops);
    await exec("INSERT INTO economy_config (`key`, value_int) VALUES ('pacote.album5', 2300)");
    limparCacheConfig();
  });

  it("salvarConfig grava só o que mudou, com histórico, e recusa pesos que não fecham", async () => {
    expect(await salvarConfig("admin", { "pacote.album5": 2350 })).toEqual({ ok: true, mudou: 1 });
    expect(await n("SELECT value_int AS n FROM economy_config WHERE `key` = 'pacote.album5'")).toBe(2350);
    expect(await n("SELECT COUNT(*) AS n FROM economy_config_log WHERE `key` = 'pacote.album5' AND old_value = 2300 AND new_value = 2350")).toBe(1);
    expect(await salvarConfig("admin", { "pacote.album5": 2350 })).toEqual({ ok: true, mudou: 0 });
    const r = await salvarConfig("admin", { "sorteio.peso_comum": 90 });
    expect(r.ok).toBe(false);
    expect(await n("SELECT value_int AS n FROM economy_config WHERE `key` = 'sorteio.peso_comum'")).toBe(60);
  });

  it("voltar desfaz uma mudança do histórico; mudança grande pede confirmação", async () => {
    await salvarConfig("admin", { "checkin.base_coins": 80 });
    const h = (await historicoConfig(5)).find((x) => x.key === "checkin.base_coins" && x.new_value === 80)!;
    expect(await voltarValor("admin", h.id)).toEqual({ ok: true, mudou: 1 });
    expect(await n("SELECT value_int AS n FROM economy_config WHERE `key` = 'checkin.base_coins'")).toBe(50);
    expect(mudancaGrande(50, 150)).toBe(true);
    expect(mudancaGrande(50, 0)).toBe(true);
    expect(mudancaGrande(50, 16)).toBe(true);
    expect(mudancaGrande(50, 60)).toBe(false);
  });
});
