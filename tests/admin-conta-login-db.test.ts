// A conta do ADMIN_EMAIL entra no painel também com a senha do banco: só ela, só com o papel admin e só com a senha certa.
import { randomUUID } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { createPool, exec, setPool } from "~/server/db.server";
import { hashPassword } from "~/server/auth/senha.server";

let server: Awaited<ReturnType<typeof createDB>>;
const req = (ip: string) => new Request("https://x.test/login", { headers: { "x-forwarded-for": ip } });

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  Object.assign(process.env, {
    DB_NAME: server.dbName,
    DB_USER: server.username,
    ADMIN_EMAIL: "dono@example.com",
    SESSION_SECRET: "x".repeat(40),
    ADMIN_PASSWORD_HASH: await hashPassword("senha-das-variaveis"),
  });
  setPool(createPool({ ...config, connectionLimit: 4 }));
  const id = randomUUID();
  await exec("INSERT INTO users (id, email, status, origin, password_hash) VALUES (?, 'dono@example.com', 'ativo', 'novo', ?)", [id, await hashPassword("senha-do-banco-1")]);
  await exec("INSERT INTO user_roles (user_id, role) VALUES (?, 'admin')", [id]);
  const outro = randomUUID();
  await exec("INSERT INTO users (id, email, status, origin, password_hash) VALUES (?, 'outro@example.com', 'ativo', 'novo', ?)", [outro, await hashPassword("senha-do-banco-1")]);
  await exec("INSERT INTO user_roles (user_id, role) VALUES (?, 'admin')", [outro]);
}, 120_000);
afterAll(async () => {
  setPool(undefined);
  await server?.stop();
});

describe("loginAdminPelaConta", () => {
  it("entra com a senha do banco só para o e-mail do ADMIN_EMAIL", async () => {
    const { loginAdminPelaConta } = await import("~/server/auth/admin-conta.server");
    const ok = await loginAdminPelaConta(req("1.1.1.1"), "Dono@Example.com", "senha-do-banco-1");
    expect(ok.ok).toBe(true);
    expect(ok.ok && ok.cookies.length).toBe(2);
    expect(await loginAdminPelaConta(req("1.1.1.2"), "dono@example.com", "errada")).toEqual({ ok: false });
    expect(await loginAdminPelaConta(req("1.1.1.3"), "outro@example.com", "senha-do-banco-1")).toEqual({ ok: false }); // admin de papel, mas não é o ADMIN_EMAIL
    expect(await loginAdminPelaConta(req("1.1.1.4"), "dono@example.com", "")).toEqual({ ok: false });
  });
});
