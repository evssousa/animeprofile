// A importação do catálogo nunca apaga figurinha que alguém tem (nem o álbum dela).
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { createPool, exec, query, setPool } from "~/server/db.server";
import { importStickers } from "~/server/stickers/stickers.server";

let server: Awaited<ReturnType<typeof createDB>>;
const U = "00000001-0000-4000-8000-000000000000";
const A1 = "0000000a-0000-4000-8000-000000000001";
const A2 = "0000000a-0000-4000-8000-000000000002";
const agora = "2026-11-01T00:00:00Z";

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  setPool(createPool({ ...config, connectionLimit: 4 }));
  await exec("INSERT INTO users (id, email, status, origin) VALUES (?, 'a@example.com', 'ativo', 'novo')", [U]);
}, 120_000);
afterAll(async () => {
  await server?.stop();
});

const album = (id: string, slug: string) => ({ id, slug, name: slug, description: null, cover_url: null, anilist_id: null, sort_order: 1, available_from: null, available_until: null, created_at: agora, updated_at: agora });
const fig = (id: string, album_id: string) => ({ id, album_id, name: id, rarity: "comum", xp: 1, image_url: null, sort_order: 1, created_at: agora, updated_at: agora });

describe("importStickers", () => {
  it("o que saiu do antigo sai daqui, exceto figurinha com dono e o álbum dela", async () => {
    await importStickers({ sticker_albums: [album(A1, "um"), album(A2, "dois")], sticker_catalog: [fig("f1", A1), fig("f2", A1), fig("g1", A2)] });
    await exec("INSERT INTO user_stickers (user_id, sticker_id, count) VALUES (?, 'f2', 1)", [U]);
    // novo snapshot sem f1, f2, g1 nem o álbum dois
    const r = await importStickers({ sticker_albums: [album(A1, "um")], sticker_catalog: [] });
    const ids = (await query<{ id: string }>("SELECT id FROM sticker_catalog ORDER BY id")).map((x) => x.id);
    expect(ids).toEqual(["f2"]); // f1 e g1 saíram; f2 tem dono
    expect(r.foraDoAntigo).toContain("sticker_catalog:f2");
    expect((await query<{ id: string }>("SELECT id FROM sticker_albums")).map((x) => x.id)).toEqual([A1]); // o um fica (tem f2), o dois saiu
  });
});
