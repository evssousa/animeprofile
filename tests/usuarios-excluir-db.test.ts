// Exclusão manual de contas pelo painel, com banco de verdade: apaga as vazias e pula as protegidas.
import { randomUUID } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { createPool, exec, query, setPool } from "~/server/db.server";
import { listar } from "~/server/admin/usuarios.server";
import { excluirContas } from "~/server/admin/usuarios-excluir.server";

let server: Awaited<ReturnType<typeof createDB>>;
async function conta(email: string, extra = "") {
  const id = randomUUID();
  await exec(`INSERT INTO users (id, email, status, origin, released_at${extra ? ", " + extra.split("=")[0] : ""}) VALUES (?, ?, 'ativo', 'novo', NOW(3)${extra ? ", " + extra.split("=")[1] : ""})`, [id, email]);
  await exec("INSERT INTO profiles (id, username, display_name) VALUES (?, ?, ?)", [id, `u${id.slice(0, 8)}`, email]);
  return id;
}
const existe = async (id: string) => (await query("SELECT 1 FROM users WHERE id = ?", [id])).length === 1;

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  Object.assign(process.env, { DB_NAME: server.dbName, DB_USER: server.username });
  setPool(createPool({ ...config, connectionLimit: 4 }));
}, 120_000);
afterAll(async () => {
  setPool(undefined);
  await server?.stop();
});

describe("filtros novos", () => {
  it("nunca_entrou e nivel_1", async () => {
    const nunca = await conta("nunca@example.com");
    const entrou = await conta("entrou@example.com", "last_login_at=NOW(3)");
    await exec("INSERT INTO wallets (user_id, level) VALUES (?, 5)", [entrou]);
    const a = await listar({ filtro: "nunca_entrou" });
    expect(a.linhas.map((l) => l.id)).toContain(nunca);
    expect(a.linhas.map((l) => l.id)).not.toContain(entrou);
    const b = await listar({ filtro: "nivel_1" });
    expect(b.linhas.map((l) => l.id)).toContain(nunca);
    expect(b.linhas.map((l) => l.id)).not.toContain(entrou);
  });
});

describe("excluirContas", () => {
  it("apaga as vazias e pula equipe e quem tem comentário", async () => {
    const vazia = await conta("vazia@example.com");
    await exec("INSERT INTO user_taste_prefs (user_id) VALUES (?)", [vazia]).catch(() => {});
    const staff = await conta("staff@example.com");
    await exec("INSERT INTO user_roles (user_id, role) VALUES (?, 'admin')", [staff]);
    const r = await excluirContas([vazia, staff, randomUUID()], "teste");
    expect(r.excluidas).toBe(1);
    expect(r.protegidas).toEqual([{ id: staff, motivo: "equipe" }]);
    expect(await existe(vazia)).toBe(false);
    expect(await existe(staff)).toBe(true);
    expect((await query("SELECT 1 FROM profiles WHERE id = ?", [vazia])).length).toBe(0);
    const [lg] = await query<{ detail: string }>("SELECT detail FROM admin_log WHERE action = 'exclusao_em_massa' ORDER BY id DESC LIMIT 1");
    expect(lg.detail).not.toContain("example.com");
  });
});
