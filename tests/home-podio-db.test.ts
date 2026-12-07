// Pódio da home com banco de verdade: só contas liberadas, ordem por XP do mês, no máximo 3.
import { randomUUID } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { createPool, exec, setPool } from "~/server/db.server";
import { podioDoMes } from "~/server/economia/podio.server";

let server: Awaited<ReturnType<typeof createDB>>;
const AGORA = new Date("2026-12-10T15:00:00Z");

async function conta(username: string, xp: number, o: { liberada?: boolean; mes?: string } = {}) {
  const id = randomUUID();
  await exec("INSERT INTO users (id, email, status, origin, released_at) VALUES (?, ?, 'ativo', 'novo', ?)", [id, `${id}@example.com`, o.liberada === false ? null : new Date()]);
  await exec("INSERT INTO profiles (id, username, display_name) VALUES (?, ?, ?)", [id, username, username]);
  await exec("INSERT INTO wallets (user_id, xp, level, monthly_xp, monthly_period_start) VALUES (?, ?, 3, ?, ?)", [id, xp, xp, o.mes ?? "2026-12-01"]);
}

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  Object.assign(process.env, { DB_NAME: server.dbName, DB_USER: server.username });
  setPool(createPool({ ...config, connectionLimit: 4 }));
}, 120_000);
afterAll(async () => {
  await server?.stop();
});

describe("podioDoMes", () => {
  it("vazio sem contas", async () => {
    expect(await podioDoMes(AGORA)).toEqual([]);
  });

  it("ordena por XP do mês, ignora não liberadas e de outro mês, e corta em 3", async () => {
    await conta("ana", 500);
    await conta("bia", 900);
    await conta("caio", 700);
    await conta("dani", 300);
    await conta("fantasma", 5000, { liberada: false });
    await conta("velho", 8000, { mes: "2026-11-01" });
    const p = await podioDoMes(AGORA);
    expect(p.map((x) => x.username)).toEqual(["bia", "caio", "ana"]);
    expect(p.map((x) => x.posicao)).toEqual([1, 2, 3]);
    expect(p[0].xp).toBe(900);
  });
});
