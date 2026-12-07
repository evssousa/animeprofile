// Conta sem senha (Google ou importada): o login manda o link para criar a senha, só para o e-mail cadastrado e com limite.
import { randomUUID } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { createPool, exec, query, setPool } from "~/server/db.server";
import { gravarAbertura } from "~/server/auth/abertura.server";

const enviados: { to: string; text: string }[] = [];
vi.mock("~/server/mail.server", () => ({
  sendMail: async (m: { to: string; text: string }) => (enviados.push({ to: m.to, text: m.text }), { ok: true }),
  mailConfigured: () => true,
}));
const { entrarUsuario } = await import("~/server/auth/entrar.server");
let server: Awaited<ReturnType<typeof createDB>>;
const req = (ip = "1.1.1.1") => new Request("https://x.test/login", { headers: { "x-forwarded-for": ip, "user-agent": "t" } });

async function conta(email: string, google: boolean) {
  const id = randomUUID();
  await exec("INSERT INTO users (id, email, status, origin, released_at) VALUES (?, ?, 'ativo', 'novo', NOW(3))", [id, email]);
  await exec("INSERT INTO profiles (id, username, display_name) VALUES (?, ?, ?)", [id, `u${id.slice(0, 8)}`, email]);
  if (google) await exec("INSERT INTO user_identities (id, user_id, provider, provider_id) VALUES (?, ?, 'google', ?)", [randomUUID(), id, randomUUID()]);
  return id;
}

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

describe("login de conta sem senha", () => {
  it("conta do Google: envia o link ao e-mail cadastrado, mesmo sem digitar senha", async () => {
    await gravarAbertura("todos");
    await conta("gente@example.com", true);
    const r = await entrarUsuario(req(), "gente@example.com", "");
    expect(r).toMatchObject({ ok: false, erro: "senha_enviada", google: true });
    expect(enviados.at(-1)).toMatchObject({ to: "gente@example.com" });
    expect(enviados.at(-1)!.text).toContain("/redefinir-senha?t=");
  });
  it("por @usuário, o e-mail vai para o cadastrado (não para o digitado)", async () => {
    const id = await conta("outra@example.com", false);
    const [p] = await query<{ username: string }>("SELECT username FROM profiles WHERE id = ?", [id]);
    const r = await entrarUsuario(req("2.2.2.2"), `@${p.username}`, "qualquer");
    expect(r).toMatchObject({ ok: false, erro: "senha_enviada", google: false });
    expect(enviados.at(-1)!.to).toBe("outra@example.com");
  });
  it("limite de 3 e-mails por conta por hora", async () => {
    await conta("limite@example.com", true);
    const res = [];
    for (let i = 0; i < 4; i++) res.push((await entrarUsuario(req(`3.3.3.${i}`), "limite@example.com", "")) as { erro: string });
    expect(res.map((x) => x.erro)).toEqual(["senha_enviada", "senha_enviada", "senha_enviada", "senha_limite"]);
  });
  it("conta não liberada não recebe e-mail e a resposta é a genérica", async () => {
    await gravarAbertura("lista");
    const fora = await conta("fora@example.com", true);
    await exec("UPDATE users SET released_at = NULL WHERE id = ?", [fora]);
    const antes = enviados.length;
    expect(await entrarUsuario(req("4.4.4.4"), "fora@example.com", "")).toEqual({ ok: false, erro: "credenciais" });
    expect(enviados.length).toBe(antes);
  });
});
