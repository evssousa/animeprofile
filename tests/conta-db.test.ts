// Conta com banco de verdade: aparelhos (sessões) e troca de e-mail por link. O envio de e-mail é trocado por um falso.
import { createHash, randomUUID } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { createPool, exec, query, setPool } from "~/server/db.server";
import { hashPassword } from "~/server/auth/senha.server";

const enviados: { to: string; text: string }[] = [];
vi.mock("~/server/mail.server", () => ({
  sendMail: async (m: { to: string; text: string }) => {
    enviados.push({ to: m.to, text: m.text });
    return { ok: true };
  },
  mailConfigured: () => true,
}));

const { confirmarTrocaEmail, estadoTrocaEmail, listarAparelhos, pedirTrocaEmail, sairDoAparelho, sairDosOutros } = await import("~/server/perfil/conta.server");
let server: Awaited<ReturnType<typeof createDB>>;
const sha = (t: string) => createHash("sha256").update(t).digest("hex");

async function conta(email: string, senha = "senha-boa-123") {
  const id = randomUUID();
  await exec("INSERT INTO users (id, email, status, origin, released_at, password_hash) VALUES (?, ?, 'ativo', 'novo', NOW(3), ?)", [id, email, await hashPassword(senha)]);
  return id;
}
async function sessao(userId: string, ua = "Mozilla/5.0 (Windows NT 10.0) Chrome/120 Safari/537.36") {
  const id = sha(randomUUID());
  await exec("INSERT INTO sessions (id, user_id, expires_at, user_agent) VALUES (?, ?, UTC_TIMESTAMP(3) + INTERVAL 1 DAY, ?)", [id, userId, ua]);
  return id;
}
const tokenDoEmail = () => {
  const t = enviados.filter((e) => e.text.includes("?t=")).at(-1)!.text.match(/t=([A-Za-z0-9_-]+)/)![1];
  return t;
};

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

describe("aparelhos", () => {
  it("lista com o atual marcado; sair de um não derruba o atual; sair dos outros mantém o atual", async () => {
    const id = await conta("ap1@example.com");
    const atual = await sessao(id);
    const outra = await sessao(id, "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit Version/17 Mobile/15E148 Safari/604.1");
    const lista = await listarAparelhos(id, atual);
    expect(lista).toHaveLength(2);
    expect(lista.find((a) => a.atual)).toMatchObject({ navegador: "Chrome", sistema: "Windows" });
    // tentar sair do atual pela chave não faz nada
    expect(await sairDoAparelho(id, atual.slice(0, 12), atual)).toBe(false);
    expect(await sairDoAparelho(id, outra.slice(0, 12), atual)).toBe(true);
    expect(await listarAparelhos(id, atual)).toHaveLength(1);
    await sessao(id);
    expect(await sairDosOutros(id, atual)).toBe(1);
    expect((await listarAparelhos(id, atual))[0].atual).toBe(true);
  });
  it("não mexe nas sessões de outra conta", async () => {
    const a = await conta("ap2@example.com");
    const b = await conta("ap3@example.com");
    const sa = await sessao(a);
    const sb = await sessao(b);
    expect(await sairDoAparelho(a, sb.slice(0, 12), sa)).toBe(false);
    expect(await listarAparelhos(b, sb)).toHaveLength(1);
  });
});

describe("trocar e-mail", () => {
  it("fluxo completo: pede, confirma uma vez, troca, derruba as outras sessões", async () => {
    const id = await conta("velho@example.com");
    const atual = await sessao(id);
    await sessao(id);
    expect(await pedirTrocaEmail(id, "novo@example.com", "errada")).toEqual({ ok: false, erro: "Senha errada." });
    expect(await pedirTrocaEmail(id, "novo@example.com", "senha-boa-123")).toEqual({ ok: true, para: "novo@example.com" });
    expect(enviados.some((e) => e.to === "novo@example.com")).toBe(true);
    expect(enviados.some((e) => e.to === "velho@example.com")).toBe(true);
    const t = tokenDoEmail();
    expect((await query<{ email: string }>("SELECT email FROM users WHERE id = ?", [id]))[0].email).toBe("velho@example.com");
    expect(await estadoTrocaEmail(t)).toMatchObject({ estado: "ok", para: "novo@example.com" });
    expect(await confirmarTrocaEmail(t, atual)).toEqual({ ok: true, para: "novo@example.com" });
    expect((await query<{ email: string }>("SELECT email FROM users WHERE id = ?", [id]))[0].email).toBe("novo@example.com");
    expect((await listarAparelhos(id, atual)).length).toBe(1);
    expect(await confirmarTrocaEmail(t, atual)).toMatchObject({ ok: false });
  });
  it("recusa e-mail já em uso, igual ao atual e inválido", async () => {
    const id = await conta("a1@example.com");
    await conta("a2@example.com");
    expect(await pedirTrocaEmail(id, "a2@example.com", "senha-boa-123")).toEqual({ ok: false, erro: "Esse e-mail já está em uso." });
    expect(await pedirTrocaEmail(id, "A1@example.com", "senha-boa-123")).toEqual({ ok: false, erro: "Esse já é o seu e-mail." });
    expect(await pedirTrocaEmail(id, "sem-arroba", "senha-boa-123")).toMatchObject({ ok: false });
  });
  it("quem confirma depois que outra conta pegou o e-mail não consegue; limite de 3 pedidos por hora", async () => {
    const id = await conta("b1@example.com");
    await pedirTrocaEmail(id, "disputa@example.com", "senha-boa-123");
    const t = tokenDoEmail();
    await conta("disputa@example.com");
    expect(await confirmarTrocaEmail(t, null)).toMatchObject({ ok: false });
    expect((await query<{ email: string }>("SELECT email FROM users WHERE id = ?", [id]))[0].email).toBe("b1@example.com");
    await pedirTrocaEmail(id, "x1@example.com", "senha-boa-123");
    await pedirTrocaEmail(id, "x2@example.com", "senha-boa-123");
    expect(await pedirTrocaEmail(id, "x3@example.com", "senha-boa-123")).toEqual({ ok: false, erro: "Muitos pedidos. Tente de novo daqui a pouco." });
  });
  it("token inventado é inválido", async () => {
    expect(await estadoTrocaEmail("x".repeat(43))).toEqual({ estado: "invalido" });
  });
});
