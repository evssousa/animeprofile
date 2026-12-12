// Baú da amizade (docs/plano-quarto-amizades-retorno.md, fatia 5): só amigos contam, uma vez por dia, só com amigos aptos.
import { randomUUID } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { clearCache } from "~/server/cache.server";
import { createPool, exec, setPool } from "~/server/db.server";
import { saldoAp } from "~/server/mundo/loja-quarto.server";
import { abrirBau, estadoRodada } from "~/server/mundo/rodada.server";

let server: Awaited<ReturnType<typeof createDB>>;

async function conta(username: string, apta = true) {
  const id = randomUUID();
  await exec("INSERT INTO users (id, email, status, origin, created_at) VALUES (?, ?, 'ativo', 'novo', UTC_TIMESTAMP(3) - INTERVAL ? DAY)", [id, `${id}@example.com`, apta ? 10 : 0]);
  await exec("INSERT INTO profiles (id, username, display_name) VALUES (?, ?, ?)", [id, username, username]);
  if (apta) await exec("INSERT INTO wallets (user_id, xp) VALUES (?, 100000)", [id]);
  return id;
}

const amigos = (a: string, b: string) => exec("INSERT INTO user_follows (follower_id, following_id) VALUES (?, ?), (?, ?)", [a, b, b, a]);
const interagiu = (de: string, para: string) => exec("INSERT INTO room_interactions (from_user, to_user, kind) VALUES (?, ?, 'oi')", [de, para]);

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  Object.assign(process.env, { DB_NAME: server.dbName, DB_USER: server.username });
  setPool(createPool({ ...config, connectionLimit: 6 }));
  await exec("UPDATE system_config SET value = ? WHERE name = 'sistema.amigos'", [JSON.stringify({ admin: true, todos: true })]);
  clearCache();
}, 120_000);
afterAll(async () => {
  setPool(undefined);
  await server?.stop();
});

describe("baú da amizade", () => {
  it("só amigos contam; abre com 3, uma vez por dia", async () => {
    const eu = await conta("eu_r");
    const [a, b, c, estranho] = [await conta("a_r"), await conta("b_r"), await conta("c_r"), await conta("x_r")];
    for (const x of [a, b, c]) await amigos(eu, x);
    for (const x of [a, b, estranho]) await interagiu(eu, x);
    await interagiu(eu, a); // repetir a mesma pessoa não conta
    expect(await estadoRodada(eu)).toMatchObject({ meta: 3, aberto: false, semAp: null, amigos: [{ username: "a_r" }, { username: "b_r" }] });
    expect(await abrirBau(eu)).toMatchObject({ ok: false });

    await interagiu(eu, c);
    expect(await abrirBau(eu)).toEqual({ ok: true, ap: 15 });
    expect(await saldoAp(eu)).toBe(15);
    expect(await abrirBau(eu)).toMatchObject({ ok: false, erro: expect.stringContaining("já foi aberto") });
    expect(await estadoRodada(eu)).toMatchObject({ aberto: true, semana: { ganho: 15, teto: 150 } });
  });

  it("três contas novas não rendem baú", async () => {
    const eu = await conta("eu2_r");
    for (const nome of ["n1_r", "n2_r", "n3_r"]) {
      const x = await conta(nome, false);
      await amigos(eu, x);
      await interagiu(eu, x);
    }
    expect(await abrirBau(eu)).toMatchObject({ ok: false, erro: expect.stringContaining("muito novo") });
  });
});
