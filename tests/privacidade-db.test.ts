// Privacidade com banco de verdade: novidades e histórico, descadastro por link e a exportação completa sem segredos.
import { randomUUID } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { createPool, exec, query, setPool } from "~/server/db.server";
import { hashPassword } from "~/server/auth/senha.server";
import { exportarDados } from "~/server/perfil/perfil.server";
import { definirMarketing, descadastrarPorToken, lerPrivacidade } from "~/server/perfil/privacidade.server";

let server: Awaited<ReturnType<typeof createDB>>;

async function conta(email: string, username: string) {
  const id = randomUUID();
  await exec("INSERT INTO users (id, email, status, origin, released_at, password_hash) VALUES (?, ?, 'ativo', 'novo', NOW(3), ?)", [id, email, await hashPassword("senha-boa-123")]);
  await exec("INSERT INTO profiles (id, username, display_name) VALUES (?, ?, ?)", [id, username, username]);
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

describe("novidades e histórico", () => {
  it("ligar e desligar grava a opção e as duas linhas do histórico, mais novas primeiro", async () => {
    const id = await conta("pv1@example.com", "pv1");
    expect((await lerPrivacidade(id)).marketing).toBe(false);
    await definirMarketing(id, true);
    await definirMarketing(id, false);
    const d = await lerPrivacidade(id);
    expect(d.marketing).toBe(false);
    expect(d.consentimentos.map((c) => [c.purpose, c.granted])).toEqual([["marketing_email", false], ["marketing_email", true]]);
    expect(d.totalConsentimentos).toBe(2);
    expect((await lerPrivacidade(id, 1)).consentimentos).toHaveLength(1);
  });
  it("descadastro pelo link desliga as novidades da conta com aquele e-mail e registra a recusa", async () => {
    const id = await conta("pv2@example.com", "pv2");
    await definirMarketing(id, true);
    await exec("INSERT INTO email_unsubscribe_tokens (id, token, email) VALUES (?, 'tok-pv2-abcdef', 'pv2@example.com')", [randomUUID()]);
    expect(await descadastrarPorToken("tok-pv2-abcdef")).toBe(true);
    const d = await lerPrivacidade(id);
    expect(d.marketing).toBe(false);
    expect(d.consentimentos[0]).toMatchObject({ purpose: "marketing_email", granted: false });
    expect((await query<{ used_at: string | null }>("SELECT used_at FROM email_unsubscribe_tokens WHERE token = 'tok-pv2-abcdef'"))[0].used_at).not.toBeNull();
    expect(await descadastrarPorToken("nao-existe-123")).toBe(false);
  });
});

describe("exportação dos dados", () => {
  it("traz as seções e nunca senha, token nem id de sessão", async () => {
    const id = await conta("pv3@example.com", "pv3");
    const sessao = "a".repeat(64);
    await exec("INSERT INTO sessions (id, user_id, expires_at, ip_hash, user_agent) VALUES (?, ?, UTC_TIMESTAMP(3) + INTERVAL 1 DAY, 'hashhashhash1234', 'Chrome')", [sessao, id]);
    await definirMarketing(id, true);
    const dados = await exportarDados(id);
    expect(Object.keys(dados)).toEqual(expect.arrayContaining(["leia_me", "conta", "perfil", "carteira", "extrato", "comentarios", "salvos", "seguindo", "seguidores", "animes_favoritos", "checkins", "notificacoes", "aparelhos", "consentimentos"]));
    expect(dados.consentimentos).toHaveLength(1);
    const txt = JSON.stringify(dados);
    expect(txt).not.toContain("password");
    expect(txt).not.toContain("scrypt");
    expect(txt).not.toContain(sessao);
    expect(txt).not.toContain("hashhashhash1234");
    expect(dados.conta).toMatchObject({ email: "pv3@example.com" });
  });
});
