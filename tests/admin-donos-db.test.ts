// "Quem tem": dar avisa e registra, não duplica; tirar desequipa; @ inexistente dá erro.
import { randomUUID } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { createPool, exec, query, setPool } from "~/server/db.server";
import { darItem, donosDe, tirarItem } from "~/server/admin/loja-donos.server";

let server: Awaited<ReturnType<typeof createDB>>;
const USER = randomUUID();
const ESPECIAL = randomUUID();
const n = async (sql: string) => Number((await query<{ n: number }>(sql))[0].n);

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  Object.assign(process.env, { DB_NAME: server.dbName, DB_USER: server.username });
  setPool(createPool({ ...config, connectionLimit: 4 }));
  await exec("INSERT INTO users (id, email, status, origin) VALUES (?, 'a@example.com', 'ativo', 'novo')", [USER]);
  await exec("INSERT INTO profiles (id, username, display_name) VALUES (?, 'ana', 'Ana')", [USER]);
  await exec("INSERT INTO profile_frames (id, label, anime, description, category, tier, price, currency, image_url) VALUES ('f1', 'Sakura', '', '', 'comum', 'raro', 1, 'coins', '/m.png')");
  await exec("INSERT INTO custom_emblem_templates (id, name) VALUES (?, 'Fundador')", [ESPECIAL]);
}, 120_000);
afterAll(async () => {
  await server?.stop();
});

describe("dar e tirar", () => {
  it("dá uma vez, avisa no sino e registra", async () => {
    expect(await darItem("moldura", "f1", "@ana")).toMatchObject({ ok: true });
    expect(await darItem("moldura", "f1", "ana")).toEqual({ ok: false, erro: "@ana já tem." });
    expect((await donosDe("moldura", "f1")).donos).toMatchObject([{ username: "ana", preco: 0, usando: false }]);
    expect(await n("SELECT COUNT(*) n FROM notifications WHERE type = 'presente:moldura:f1'")).toBe(1);
    expect(await n("SELECT COUNT(*) n FROM admin_log WHERE action = 'loja_dar'")).toBe(1);
    expect(await darItem("moldura", "f1", "ninguem")).toMatchObject({ ok: false });
  });

  it("tirar desequipa a moldura e o emblema personalizado", async () => {
    await darItem("especial", ESPECIAL, "ana");
    await exec("INSERT INTO user_equipped (user_id, equipped_frame_id, equipped_custom_emblem_ids) VALUES (?, 'f1', ?)", [USER, JSON.stringify([ESPECIAL])]);
    expect((await donosDe("especial", ESPECIAL)).donos[0].usando).toBe(true);
    expect(await tirarItem("moldura", "f1", "ana")).toMatchObject({ ok: true });
    expect(await tirarItem("especial", ESPECIAL, "ana")).toMatchObject({ ok: true });
    expect(await n("SELECT COUNT(*) n FROM user_equipped WHERE equipped_frame_id IS NULL AND JSON_LENGTH(equipped_custom_emblem_ids) = 0")).toBe(1);
    expect((await donosDe("moldura", "f1")).donos).toEqual([]);
    expect(await tirarItem("moldura", "f1", "ana")).toMatchObject({ ok: false });
  });
});
