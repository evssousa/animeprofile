// Conta com banco de verdade: aparelhos (sessões) e troca de e-mail por link. O envio de e-mail é trocado por um falso.
import { createHash, randomUUID } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { createPool, exec, query, setPool } from "~/server/db.server";
import { gravarAbertura } from "~/server/auth/abertura.server";
import { hashPassword } from "~/server/auth/senha.server";

const enviados: { to: string; text: string }[] = [];
vi.mock("~/server/mail.server", () => ({
  sendMail: async (m: { to: string; text: string }) => {
    enviados.push({ to: m.to, text: m.text });
    return { ok: true };
  },
  mailConfigured: () => true,
}));

const { anonimizarConta, anonimizarVencidas, cancelarExclusao, lerExclusao, pedirExclusao } = await import("~/server/perfil/privacidade.server");
const { perfilPublico } = await import("~/server/perfil/perfil.server");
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
  await gravarAbertura("todos");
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

describe("excluir a conta", () => {
  async function comPerfil(email: string, username: string) {
    const id = await conta(email);
    await exec("INSERT INTO profiles (id, username, display_name, bio, personal_bio, location, avatar_url, birthdate) VALUES (?, ?, ?, 'bio', 'sobre', 'Recife', '/media/perfil/x.webp', '2000-01-01')", [id, username, username]);
    await exec("INSERT INTO wallets (user_id, ap_coins, rubis, xp, level) VALUES (?, 50, 2, 10, 1)", [id]);
    await exec("INSERT INTO wallet_ledger (op_id, user_id, currency, delta, balance_after, source) VALUES (1, ?, 'ap', 50, 50, 'checkin')", [id]);
    return id;
  }
  it("frase errada, senha errada e conta da equipe são recusadas", async () => {
    const id = await comPerfil("ex1@example.com", "ex1");
    expect(await pedirExclusao(id, "senha-boa-123", "excluir x")).toMatchObject({ ok: false });
    expect(await pedirExclusao(id, "errada", "EXCLUIR")).toEqual({ ok: false, erro: "Senha errada." });
    await exec("INSERT INTO user_roles (user_id, role) VALUES (?, 'admin')", [id]);
    expect(await pedirExclusao(id, "senha-boa-123", "EXCLUIR")).toMatchObject({ ok: false });
    expect(await lerExclusao(id)).toBeNull();
    expect(await anonimizarConta(id, { forcar: true })).toBe(false);
  });
  it("pedir derruba as sessões, esconde o perfil e cancelar volta tudo", async () => {
    const id = await comPerfil("ex2@example.com", "ex2");
    await sessao(id);
    expect(await perfilPublico("ex2")).not.toBeNull();
    const r = await pedirExclusao(id, "senha-boa-123", "EXCLUIR");
    expect(r.ok).toBe(true);
    expect(await lerExclusao(id)).not.toBeNull();
    expect(await listarAparelhos(id, null)).toHaveLength(0);
    expect(await perfilPublico("ex2")).toBeNull();
    expect(await pedirExclusao(id, "senha-boa-123", "EXCLUIR")).toMatchObject({ ok: false });
    expect(await cancelarExclusao(id)).toBe(true);
    expect(await lerExclusao(id)).toBeNull();
    expect(await perfilPublico("ex2")).not.toBeNull();
  });
  it("só anonimiza quem venceu o prazo; depois não sobra e-mail, nome, @ nem foto, e o extrato fica", async () => {
    const id = await comPerfil("ex3@example.com", "ex3");
    const outro = await comPerfil("ex4@example.com", "ex4");
    await exec("INSERT INTO post_authors (id, kind, slug, name, avatar_url) VALUES (?, 'user', 'ex3', 'Nome Real', 'https://x/a.png')", [id]);
    await pedirExclusao(id, "senha-boa-123", "EXCLUIR");
    await pedirExclusao(outro, "senha-boa-123", "EXCLUIR");
    expect(await anonimizarVencidas()).toEqual({ anonimizadas: 0, falhas: 0 });
    await exec("UPDATE users SET deletion_due_at = UTC_TIMESTAMP(3) - INTERVAL 1 MINUTE WHERE id = ?", [id]);
    expect(await anonimizarVencidas()).toEqual({ anonimizadas: 1, falhas: 0 });
    const [u] = await query<{ email: string; status: string; password_hash: string | null }>("SELECT email, status, password_hash FROM users WHERE id = ?", [id]);
    expect(u).toMatchObject({ email: `excluido-${id}@invalid.local`, status: "excluido", password_hash: null });
    const [p] = await query<Record<string, unknown>>("SELECT username, display_name, bio, personal_bio, location, avatar_url, birthdate FROM profiles WHERE id = ?", [id]);
    expect(p).toMatchObject({ username: null, display_name: "Conta excluída", bio: null, personal_bio: null, location: null, avatar_url: null, birthdate: null });
    // a cópia do autor (usada nos comentários das matérias) também perde nome, @ e foto
    const [a] = await query<{ name: string; slug: string; avatar_url: string | null }>("SELECT name, slug, avatar_url FROM post_authors WHERE id = ?", [id]);
    expect(a).toMatchObject({ name: "Conta excluída", avatar_url: null });
    expect(a.slug).toMatch(/^excluido-/);
    expect((await query("SELECT * FROM wallet_ledger WHERE user_id = ?", [id])).length).toBe(1);
    expect((await query("SELECT * FROM user_consents WHERE user_id = ?", [id])).length).toBeGreaterThan(0);
    // o outro pedido continua pendente e intacto
    expect((await query<{ status: string }>("SELECT status FROM users WHERE id = ?", [outro]))[0].status).toBe("ativo");
    expect(await anonimizarConta(id)).toBe(false);
  });
});
