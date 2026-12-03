// POST /quarto/foto (miolo `receberFotoDoQuarto`): 400 sem arquivo, 422 se não é imagem, grava em /media/mundo e no quarto, 429 se recente demais.
import { mkdtempSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createDB } from "mysql-memory-server";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { receberFotoDoQuarto } from "~/server/mundo/foto-quarto.server";
import { createPool, exec, query, setPool } from "~/server/db.server";
import { criarQuartoDoUsuario } from "~/server/mundo/usuario.server";

let server: Awaited<ReturnType<typeof createDB>>;
let dir = "";
const env = { ...process.env };
const U = "aaaaaaaa-0000-4000-8000-0000000000f1";

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), "quarto-foto-"));
  process.env.MEDIA_DIR = dir;
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  setPool(createPool({ ...config, connectionLimit: 4 }));
  await exec("INSERT INTO users (id, email) VALUES (?, 'f@x.com')", [U]);
  await exec("INSERT INTO profiles (id, username) VALUES (?, 'fulana')", [U]);
  await criarQuartoDoUsuario(U, null);
}, 120_000);

afterAll(async () => {
  process.env = env;
  setPool(undefined);
  await server?.stop();
  rmSync(dir, { recursive: true, force: true });
});

const pedido = async (arquivo?: Buffer) => {
  const f = new FormData();
  if (arquivo) f.set("arquivo", new File([new Uint8Array(arquivo)], "q.png"));
  return new Request("http://x/quarto/foto", { method: "POST", body: f });
};

describe("receberFotoDoQuarto", () => {
  it("sem arquivo = 400; arquivo que não é imagem = 422", async () => {
    expect((await receberFotoDoQuarto(await pedido(), U)).status).toBe(400);
    expect((await receberFotoDoQuarto(await pedido(Buffer.from("não sou imagem")), U)).status).toBe(422);
  });
  it("grava a foto em /media/mundo e no quarto; a segunda logo em seguida é 429", async () => {
    const png = await sharp({ create: { width: 120, height: 90, channels: 4, background: { r: 200, g: 60, b: 50, alpha: 0.5 } } }).png().toBuffer();
    const r = await receberFotoDoQuarto(await pedido(png), U);
    expect(r.status).toBe(200);
    const { url } = (await r.json()) as { url: string };
    expect(url).toMatch(/^\/media\/mundo\/[0-9a-f]{24}\.webp$/);
    expect(existsSync(join(dir, "mundo", url.split("/").pop()!))).toBe(true);
    const [q] = await query<{ thumb_url: string; thumb_at: string }>("SELECT thumb_url, thumb_at FROM places WHERE user_id = ? AND kind = 'quarto'", [U]);
    expect(q.thumb_url).toBe(url);
    expect(q.thumb_at).toBeTruthy();
    const outra = await sharp({ create: { width: 64, height: 64, channels: 3, background: "#123456" } }).png().toBuffer();
    expect((await receberFotoDoQuarto(await pedido(outra), U)).status).toBe(429);
  });
});
