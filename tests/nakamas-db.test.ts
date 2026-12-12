// Nakamas no perfil (docs/plano-quarto-amizades-retorno.md, fatia 8): só nível máximo, até 3, e o bloqueio tira na hora.
import { randomUUID } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { createPool, exec, setPool } from "~/server/db.server";
import { escolhaDeNakamas, fixarNakamas, nakamasDoPerfil } from "~/server/mundo/nakamas.server";
import { bloquear } from "~/server/social/bloqueio.server";

let server: Awaited<ReturnType<typeof createDB>>;

async function conta(username: string) {
  const id = randomUUID();
  await exec("INSERT INTO users (id, email, status, origin) VALUES (?, ?, 'ativo', 'novo')", [id, `${id}@example.com`]);
  await exec("INSERT INTO profiles (id, username, display_name) VALUES (?, ?, ?)", [id, username, username]);
  return id;
}

const laco = (x: string, y: string, level: number) => exec("INSERT INTO room_bonds (user_a, user_b, points, level, best_streak, stars) VALUES (?, ?, 80, ?, 40, 1)", [...(x < y ? [x, y] : [y, x]), level]);

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  setPool(createPool({ ...config, connectionLimit: 4 }));
}, 120_000);
afterAll(async () => {
  setPool(undefined);
  await server?.stop();
});

describe("nakamas", () => {
  it("fixa só Nakama, até 3; bloquear tira do perfil; esvaziar limpa", async () => {
    const eu = await conta("eu_n");
    const [a, b] = [await conta("a_n"), await conta("b_n")];
    const colega = await conta("colega_n");
    await laco(eu, a, 4);
    await laco(eu, b, 4);
    await laco(eu, colega, 1);
    expect((await escolhaDeNakamas(eu)).todos.map((n) => n.username).sort()).toEqual(["a_n", "b_n"]);
    expect(await fixarNakamas(eu, ["colega_n"])).toMatchObject({ ok: false });
    expect(await fixarNakamas(eu, ["a_n", "b_n", "x", "y"])).toMatchObject({ ok: false, erro: expect.stringContaining("máximo") });
    expect(await fixarNakamas(eu, ["b_n", "a_n"])).toMatchObject({ ok: true, nakamas: [{ username: "b_n", estrelas: 1, recorde: 40 }, { username: "a_n" }] });
    await bloquear(eu, b);
    expect((await nakamasDoPerfil(eu)).map((n) => n.username)).toEqual(["a_n"]);
    expect(await fixarNakamas(eu, [])).toEqual({ ok: true, nakamas: [] });
  });
});
