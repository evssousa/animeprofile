// A conta do admin no banco: criada uma vez, reaproveita a que já tem o mesmo e-mail, vira perfil visível mesmo com o site fechado.
import { randomUUID } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { createPool, exec, query, setPool } from "~/server/db.server";
import { gravarAbertura } from "~/server/auth/abertura.server";
import { contaDoAdmin, esquecerContaAdmin } from "~/server/auth/conta-admin.server";
import { perfilPublico } from "~/server/perfil/perfil.server";

let server: Awaited<ReturnType<typeof createDB>>;

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  Object.assign(process.env, { DB_NAME: server.dbName, DB_USER: server.username, ADMIN_EMAIL: "dono@example.com", ADMIN_USERNAME: "animeprofile", ADMIN_PASSWORD_HASH: "x", SESSION_SECRET: "s".repeat(40) });
  setPool(createPool({ ...config, connectionLimit: 4 }));
  await gravarAbertura("fechado");
}, 120_000);
afterAll(async () => {
  await server?.stop();
});

describe("conta do admin", () => {
  it("cria conta, perfil @animeprofile, carteira e papel; chamar de novo devolve a mesma", async () => {
    const a = (await contaDoAdmin())!;
    expect(a.username).toBe("animeprofile");
    esquecerContaAdmin();
    expect((await contaDoAdmin())!.userId).toBe(a.userId);
    const [c] = await query<{ n: number }>("SELECT (SELECT COUNT(*) FROM wallets WHERE user_id = ?) + (SELECT COUNT(*) FROM user_roles WHERE user_id = ? AND role = 'admin') n", [a.userId, a.userId]);
    expect(Number(c.n)).toBe(2);
  });

  it("com o site fechado, o perfil do admin aparece e o de outra conta não", async () => {
    const outro = randomUUID();
    await exec("INSERT INTO users (id, email, status, origin, released_at) VALUES (?, 'x@example.com', 'ativo', 'novo', NOW())", [outro]);
    await exec("INSERT INTO profiles (id, username, display_name) VALUES (?, 'outro', 'Outro')", [outro]);
    expect(await perfilPublico("animeprofile")).not.toBeNull();
    expect(await perfilPublico("outro")).toBeNull();
  });

  it("reaproveita a conta que já tem o e-mail do admin (ex.: importada) e dá o @ se faltar", async () => {
    await exec("DELETE FROM users WHERE email = 'dono@example.com'");
    esquecerContaAdmin();
    const id = randomUUID();
    await exec("INSERT INTO users (id, email, status, origin) VALUES (?, 'dono@example.com', 'ativo', 'supabase')", [id]);
    const a = (await contaDoAdmin())!;
    expect(a.userId).toBe(id);
    expect(a.username).toBe("animeprofile");
    const [u] = await query<{ released_at: string | null }>("SELECT released_at FROM users WHERE id = ?", [id]);
    expect(u.released_at).not.toBeNull();
  });
});
