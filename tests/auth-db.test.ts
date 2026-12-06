// Login dos usuários com banco de verdade: abertura (fechado/lista/todos), bcrypt do Supabase virando scrypt, sessão e links de senha.
import bcrypt from "bcryptjs";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { gravarAbertura } from "~/server/auth/abertura.server";
import { entrarUsuario } from "~/server/auth/entrar.server";
import { encerrarSessao, encerrarTodas, lerSessao } from "~/server/auth/sessao.server";
import { consumirToken, criarTokenSenha, estadoToken } from "~/server/auth/tokens.server";
import { createPool, exec, query, setPool } from "~/server/db.server";

let server: Awaited<ReturnType<typeof createDB>>;
const ID = "00000001-0000-4000-8000-000000000000";
const req = (cookie = "", ip = "1.1.1.1") => new Request("https://animeprofile.com.br/login", { method: "POST", headers: { "x-forwarded-for": ip, ...(cookie ? { cookie } : {}) } });
const cookieDe = (cookies: string[]) => cookies[0].split(";")[0];

beforeAll(async () => {
  process.env.SESSION_SECRET = "x".repeat(40);
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  setPool(createPool({ ...config, connectionLimit: 4 }));
  await exec("INSERT INTO users (id, email, password_hash, status, origin) VALUES (?, 'ana@example.com', ?, 'ativo', 'supabase')", [ID, await bcrypt.hash("senha-antiga-1", 4)]);
  await exec("INSERT INTO profiles (id, username, display_name) VALUES (?, 'ana', 'Ana')", [ID]);
}, 120_000);
afterAll(async () => {
  await server?.stop();
});

describe("login das contas do banco", () => {
  it("nasce fechado: senha certa não entra", async () => {
    expect(await entrarUsuario(req(), "ana@example.com", "senha-antiga-1")).toMatchObject({ ok: false, erro: "fechado" });
  });

  it("senha errada ou conta que não existe dão a mesma resposta", async () => {
    await gravarAbertura("todos");
    expect(await entrarUsuario(req(), "ana@example.com", "errada")).toEqual({ ok: false, erro: "credenciais" });
    expect(await entrarUsuario(req(), "ninguem@example.com", "qualquer")).toEqual({ ok: false, erro: "credenciais" });
  });

  it("modo lista: só entra quem foi liberado", async () => {
    await gravarAbertura("lista");
    expect(await entrarUsuario(req(), "ana@example.com", "senha-antiga-1")).toMatchObject({ ok: false, erro: "fora_da_lista" });
    await exec("UPDATE users SET released_at = UTC_TIMESTAMP(3) WHERE id = ?", [ID]);
    const r = await entrarUsuario(req(), "@Ana", "senha-antiga-1"); // por @usuário, sem distinguir maiúsculas
    expect(r.ok).toBe(true);
  });

  it("o hash bcrypt vira scrypt no primeiro login certo e a sessão vale", async () => {
    const [u] = await query<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = ?", [ID]);
    expect(u.password_hash.startsWith("scrypt:")).toBe(true);
    const r = await entrarUsuario(req(), "ana@example.com", "senha-antiga-1");
    if (!r.ok) throw new Error("não entrou");
    expect(r.precisaAceite).toBe(true);
    const cookie = cookieDe(r.cookies);
    expect(r.cookies[0]).toContain("HttpOnly");
    expect(await lerSessao(req(cookie))).toMatchObject({ userId: ID, username: "ana", nome: "Ana" });
    expect(await lerSessao(req())).toBeNull();
    // fechar derruba na hora, sem apagar a sessão
    await gravarAbertura("fechado");
    expect(await lerSessao(req(cookie))).toBeNull();
    await gravarAbertura("lista");
    expect(await lerSessao(req(cookie))).not.toBeNull();
    // sair apaga
    await encerrarSessao(req(cookie));
    expect(await lerSessao(req(cookie))).toBeNull();
  });

  it("suspensa não entra e perde as sessões", async () => {
    const r = await entrarUsuario(req(), "ana@example.com", "senha-antiga-1");
    if (!r.ok) throw new Error("não entrou");
    await exec("UPDATE users SET status = 'suspenso' WHERE id = ?", [ID]);
    expect(await lerSessao(req(cookieDe(r.cookies)))).toBeNull();
    expect(await entrarUsuario(req(), "ana@example.com", "senha-antiga-1")).toMatchObject({ ok: false, erro: "suspenso" });
    await exec("UPDATE users SET status = 'ativo' WHERE id = ?", [ID]);
    expect(await encerrarTodas(ID)).toBeGreaterThan(0);
  });

  it("bloqueia depois de 8 senhas erradas no mesmo identificador", async () => {
    for (let i = 0; i < 8; i++) await entrarUsuario(req("", `9.9.9.${i}`), "ana@example.com", `errada${i}`);
    expect(await entrarUsuario(req("", "8.8.8.8"), "ana@example.com", "senha-antiga-1")).toEqual({ ok: false, erro: "bloqueado" });
  });
});

describe("links de senha", () => {
  it("valem uma vez só e o novo invalida o anterior", async () => {
    const t1 = await criarTokenSenha(ID);
    expect((await estadoToken(t1)).estado).toBe("ok");
    const t2 = await criarTokenSenha(ID);
    expect((await estadoToken(t1)).estado).toBe("usado");
    expect(await consumirToken(t2)).toBe(true);
    expect(await consumirToken(t2)).toBe(false);
    expect((await estadoToken(t2)).estado).toBe("usado");
    expect((await estadoToken("lixo")).estado).toBe("invalido");
  });
});
