// Vitrine da semana (docs/plano-quarto-amizades-retorno.md, fatia 7): o sorteio puro e a compra fora da semana.
import { randomUUID } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { KIT_MOVEIS } from "~/lib/mundo/kit-moveis";
import { fimDaSemana, semanaSeguinte, sortearVitrine } from "~/lib/mundo/vitrine-semana";
import { clearCache } from "~/server/cache.server";
import { createPool, exec, setPool } from "~/server/db.server";
import { comprarMovel, idsDaVitrine, vitrineDaLoja, moveisDoTrilho } from "~/server/mundo/loja-quarto.server";

describe("sorteio", () => {
  const ids = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  it("é o mesmo na semana, troca na seguinte e passa por todos", () => {
    const a = sortearVitrine(ids, "2026-12-07", 4);
    expect(sortearVitrine(ids, "2026-12-07", 4)).toEqual(a);
    expect(a).toHaveLength(4);
    expect(sortearVitrine(ids, semanaSeguinte("2026-12-07"), 4)).not.toEqual(a);
    const vistos = new Set(["2026-12-07", "2026-12-14", "2026-12-21", "2026-12-28", "2027-01-04"].flatMap((s) => sortearVitrine(ids, s, 4)));
    expect(vistos.size).toBe(10);
    expect(sortearVitrine([1, 2], "2026-12-07", 4).sort()).toEqual([1, 2]);
    expect(sortearVitrine([], "2026-12-07", 4)).toEqual([]);
    expect(fimDaSemana("2026-12-07").toISOString()).toBe("2026-12-14T03:00:00.000Z");
  });
});

describe("com banco", () => {
  let server: Awaited<ReturnType<typeof createDB>>;
  beforeAll(async () => {
    server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
    const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
    await migrate(config, () => {});
    setPool(createPool({ ...config, connectionLimit: 4 }));
    clearCache();
  }, 120_000);
  afterAll(async () => {
    setPool(undefined);
    await server?.stop();
  });

  it("móvel da vitrine só se compra na semana dele e sai da loja fixa", async () => {
    const eu = randomUUID();
    await exec("INSERT INTO users (id, email, status, origin) VALUES (?, ?, 'ativo', 'novo')", [eu, "v@example.com"]);
    await exec("INSERT INTO wallets (user_id, ap_coins) VALUES (?, 5000)", [eu]);
    const k = KIT_MOVEIS.find((m) => m.placement === "chao" && !m.small)!;
    const ids: number[] = [];
    for (let i = 0; i < 6; i++) {
      const { insertId } = await exec(
        "INSERT INTO world_items (slug, name, kind, category, placement, w, d, h, free_colors, model, price, currency, status, starter, weekly_only, sort_order) VALUES (?, ?, 'movel', ?, 'chao', ?, ?, ?, 0, ?, 100, 'coins', 'active', 0, 1, 1)",
        [`semana-${i}`, `Semana ${i}`, k.category, k.w, k.d, k.h, JSON.stringify(k.model)],
      );
      ids.push(Number(insertId));
    }
    const desta = await idsDaVitrine();
    expect(desta).toHaveLength(4);
    const fora = ids.find((id) => !desta.includes(id))!;
    expect((await vitrineDaLoja()).map((m) => [m.id, m.semana])).toEqual(desta.map((id) => [id, true]));
    expect(await comprarMovel(eu, fora, "pedido-fora-1", 100)).toMatchObject({ ok: false, msg: expect.stringContaining("vitrine") });
    expect(await comprarMovel(eu, desta[0], "pedido-dentro-1", 100)).toMatchObject({ ok: true, saldo: 4900 });
    expect((await moveisDoTrilho()).map((m) => [m.id, m.aviso]).sort()).toEqual(desta.map((id) => [id, "só até domingo"]).sort());
  });
});
