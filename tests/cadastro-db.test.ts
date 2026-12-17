// Cadastro de contas novas com banco de verdade (docs/plano-cadastro.md): interruptor, anti-robô, limites, confirmação e login.
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { emailCanonico } from "~/lib/cadastro";
import { hashPassword, login } from "~/server/admin/auth.server";
import { gravarAbertura } from "~/server/auth/abertura.server";
import { carimbo, conferirCarimbo } from "~/server/auth/anti-robo.server";
import { confirmarPedido, estadoPedido, pedirCadastro, reenviarCadastro, type PedidoCadastro } from "~/server/auth/cadastro.server";
import { entrarUsuario } from "~/server/auth/entrar.server";
import { clearCache } from "~/server/cache.server";
import { createPool, exec, query, setPool } from "~/server/db.server";
import { gravarSistema } from "~/server/sistemas/sistemas.server";

const envio = vi.hoisted(() => ({ ok: true, saidas: [] as { to: string; subject: string; text: string }[] }));
vi.mock("~/server/mail.server", () => ({
  mailConfigured: () => true,
  sendMail: async (m: { to: string; subject: string; text: string }) => {
    if (!envio.ok) return { ok: false, erro: "falhou" };
    envio.saidas.push(m);
    return { ok: true };
  },
}));
// Sem DNS de verdade nos testes.
vi.mock("~/server/auth/anti-robo.server", async (original) => ({ ...(await original<object>()), temMx: async (d: string) => d !== "semcaixa.example" }));

let server: Awaited<ReturnType<typeof createDB>>;
let cookieAdmin = "";
const req = (ip = "1.1.1.1", cookie = "") => new Request("https://animeprofile.com.br/cadastro", { method: "POST", headers: { "x-forwarded-for": ip, ...(cookie ? { cookie } : {}) } });
const SENHA = "uma-senha-boa-9";
const pedido = (mudanca: Partial<PedidoCadastro> = {}): PedidoCadastro => ({
  email: "ana@example.com", username: "ana_otaku", senha: SENHA, idade: true, marketing: false, isca: "", carimbo: carimbo(Date.now() - 10_000), turnstile: "", ref: "", redirect: "", ...mudanca,
});
const ultimoToken = () => /confirmar-conta\?t=([A-Za-z0-9_-]+)/.exec(envio.saidas.at(-1)!.text)![1];
const total = async (tabela: string) => Number((await query<{ n: number }>(`SELECT COUNT(*) n FROM ${tabela}`))[0].n);

beforeAll(async () => {
  const senhaAdmin = "uma senha bem comprida 123";
  Object.assign(process.env, { ADMIN_EMAIL: "dono@example.com", ADMIN_USERNAME: "dono", ADMIN_PASSWORD_HASH: await hashPassword(senhaAdmin), SESSION_SECRET: "s".repeat(40) });
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  setPool(createPool({ ...config, connectionLimit: 4 }));
  const r = await login(req(), "dono@example.com", senhaAdmin);
  if (!r.ok) throw new Error("login do admin falhou");
  cookieAdmin = r.cookies[0].split(";")[0];
}, 120_000);
afterAll(async () => {
  await server?.stop();
});
beforeEach(async () => {
  for (const t of ["signup_requests", "login_attempts", "email_log", "referrals", "referral_codes", "user_consents", "wallets", "profiles", "sessions", "users"]) await exec(`DELETE FROM ${t}`);
  Object.assign(envio, { ok: true, saidas: [] });
  clearCache();
  await gravarAbertura("todos");
  await gravarSistema("cadastro", "todos", true);
});

describe("interruptor", () => {
  it("fechado recusa; a prévia vale só para o admin; sem o login em Todos o público fica de fora", async () => {
    await gravarSistema("cadastro", "todos", false);
    await gravarSistema("cadastro", "admin", false);
    expect(await pedirCadastro(req(), pedido())).toEqual({ estado: "fechado" });
    await gravarSistema("cadastro", "admin", true);
    expect(await pedirCadastro(req(), pedido())).toEqual({ estado: "fechado" });
    expect(await pedirCadastro(req("1.1.1.1", cookieAdmin), pedido())).toEqual({ estado: "enviado" });
    await gravarSistema("cadastro", "todos", true);
    await gravarAbertura("lista");
    expect(await pedirCadastro(req("2.2.2.2"), pedido({ email: "bia@example.com", username: "bia" }))).toEqual({ estado: "fechado" });
  });
});

describe("anti-robô", () => {
  it("carimbo", () => {
    expect(conferirCarimbo(carimbo(Date.now() - 5000))).toBe("ok");
    expect(conferirCarimbo(carimbo())).toBe("rapido");
    expect(conferirCarimbo(carimbo(Date.now() - 3 * 3600_000))).toBe("velho");
    expect(conferirCarimbo("123.abc")).toBe("falso");
  });
  it("isca e pressa fingem sucesso sem gravar nem enviar", async () => {
    expect(await pedirCadastro(req(), pedido({ isca: "x" }))).toEqual({ estado: "enviado" });
    expect(await pedirCadastro(req(), pedido({ carimbo: carimbo() }))).toEqual({ estado: "enviado" });
    expect(await total("signup_requests")).toBe(0);
    expect(envio.saidas).toHaveLength(0);
  });
  it("domínio bloqueado (e subdomínio) e domínio sem caixa de e-mail", async () => {
    await exec("INSERT IGNORE INTO blocked_email_domains (domain) VALUES ('temporario.example')");
    for (const email of ["a@temporario.example", "a@x.temporario.example", "a@semcaixa.example"]) {
      expect(await pedirCadastro(req(), pedido({ email }))).toMatchObject({ estado: "campos", erros: { email: expect.any(String) } });
    }
  });
  it("e-mail que já tem conta (mesmo com +tag): resposta igual, aviso uma vez por hora e nenhum pedido", async () => {
    await exec("INSERT INTO users (id, email, email_canon, origin) VALUES ('00000001-0000-4000-8000-000000000000', 'ana@example.com', 'ana@example.com', 'supabase')");
    expect(await pedirCadastro(req(), pedido({ email: "ana+x@example.com" }))).toEqual({ estado: "enviado" });
    expect(await pedirCadastro(req(), pedido())).toEqual({ estado: "enviado" });
    expect(await total("signup_requests")).toBe(0);
    expect(envio.saidas).toHaveLength(1);
    expect(envio.saidas[0]).toMatchObject({ to: "ana@example.com", subject: expect.stringContaining("já tem conta") });
  });
  it("limites por rede, por e-mail e teto global", async () => {
    for (let i = 0; i < 3; i++) expect((await pedirCadastro(req(), pedido({ email: `p${i}@example.com`, username: `pessoa${i}` }))).estado).toBe("enviado");
    expect((await pedirCadastro(req(), pedido({ email: "p9@example.com", username: "pessoa9" }))).estado).toBe("limite");
    for (let i = 0; i < 3; i++) await pedirCadastro(req(`9.0.0.${i}`), pedido());
    expect((await pedirCadastro(req("9.0.0.9"), pedido())).estado).toBe("limite");
    await exec("UPDATE economy_config SET value_int = 1 WHERE `key` = 'cadastro.teto_hora'");
    const { limparCacheConfig } = await import("~/server/economia/config.server");
    limparCacheConfig();
    expect((await pedirCadastro(req("8.8.8.8"), pedido({ email: "z@example.com", username: "zeta" }))).estado).toBe("teto");
    await exec("UPDATE economy_config SET value_int = 30 WHERE `key` = 'cadastro.teto_hora'");
    limparCacheConfig();
  });
});

describe("confirmar", () => {
  it("cria a conta completa e a pessoa entra depois", async () => {
    await exec("INSERT INTO users (id, email, origin) VALUES ('00000002-0000-4000-8000-000000000000', 'dono-do-convite@example.com', 'supabase')");
    await exec("INSERT INTO referral_codes (user_id, code) VALUES ('00000002-0000-4000-8000-000000000000', 'ABC123')");
    await pedirCadastro(req(), pedido({ marketing: true, ref: "abc123", redirect: "/figurinhas" }));
    const token = ultimoToken();

    expect(await entrarUsuario(req(), "ana@example.com", SENHA)).toMatchObject({ ok: false, erro: "nao_confirmado" });
    expect(await entrarUsuario(req(), "ana@example.com", "errada-123")).toEqual({ ok: false, erro: "credenciais" });
    expect(await estadoPedido(token)).toMatchObject({ estado: "ok", username: "ana_otaku", email: "an***@example.com" });

    const r = await confirmarPedido(req(), token);
    expect(r).toMatchObject({ estado: "ok", trocouUsername: false, redirect: "/figurinhas" });
    const [u] = await query<Record<string, unknown>>("SELECT * FROM users WHERE email = 'ana@example.com'");
    expect(u).toMatchObject({ origin: "novo", status: "ativo", email_canon: "ana@example.com" });
    expect(u.email_confirmed_at).toBeTruthy();
    expect(u.terms_version).toBeTruthy();
    expect(await query("SELECT 1 FROM profiles WHERE id = ? AND username = 'ana_otaku'", [u.id])).toHaveLength(1);
    expect(await query("SELECT 1 FROM wallets WHERE user_id = ?", [u.id])).toHaveLength(1);
    expect(await query("SELECT 1 FROM user_consents WHERE user_id = ?", [u.id])).toHaveLength(4);
    expect(await query("SELECT 1 FROM referrals WHERE referred_user_id = ? AND status = 'pending'", [u.id])).toHaveLength(1);
    expect((await entrarUsuario(req(), "@ana_otaku", SENHA)).ok).toBe(true);
    expect(await confirmarPedido(req(), token)).toEqual({ estado: "usado" });
  });

  it("link vencido e inválido", async () => {
    await pedirCadastro(req(), pedido());
    await exec("UPDATE signup_requests SET expires_at = UTC_TIMESTAMP(3) - INTERVAL 1 MINUTE");
    expect(await confirmarPedido(req(), ultimoToken())).toEqual({ estado: "vencido" });
    expect(await estadoPedido("nada")).toEqual({ estado: "invalido" });
  });

  it("@ tomado no meio do caminho vira uma sugestão", async () => {
    await pedirCadastro(req(), pedido());
    const token = ultimoToken();
    await pedirCadastro(req("2.2.2.2"), pedido({ email: "bia@example.com" }));
    expect((await confirmarPedido(req(), ultimoToken())).estado).toBe("ok");
    expect(await confirmarPedido(req(), token)).toMatchObject({ estado: "ok", trocouUsername: true });
    expect(await query("SELECT username FROM profiles WHERE username = 'ana_otaku2'")).toHaveLength(1);
    expect(await pedirCadastro(req("3.3.3.3"), pedido({ email: "c@example.com" }))).toMatchObject({ estado: "campos", sugestao: "ana_otaku3" });
  });

  it("reenviar troca o link; falha de SMTP não perde o pedido", async () => {
    envio.ok = false;
    expect(await pedirCadastro(req(), pedido())).toEqual({ estado: "erro_email" });
    envio.ok = true;
    expect(await reenviarCadastro(req(), "ana@example.com")).toEqual({ estado: "enviado" });
    const primeiro = ultimoToken();
    await reenviarCadastro(req(), "ana@example.com");
    expect(await estadoPedido(primeiro)).toEqual({ estado: "invalido" });
    expect((await estadoPedido(ultimoToken())).estado).toBe("ok");
    expect(await reenviarCadastro(req("5.5.5.5"), "ninguem@example.com")).toEqual({ estado: "enviado" });
    expect(envio.saidas).toHaveLength(2);
  });
});

describe("migration 063", () => {
  it("o canônico do SQL bate com o do código", async () => {
    const { readFileSync } = await import("node:fs");
    const caso = /UPDATE users SET email_canon = (CASE[\s\S]*?END) WHERE/.exec(readFileSync("db/migrations/063_cadastro.sql", "utf8"))![1];
    for (const email of ["a.na+x@gmail.com", "A.B@GoogleMail.com", "a.na+promo@example.com", "bia@hotmail.com", "c+d+e@uol.com.br", "semtag@proton.me"]) {
      const [r] = await query<{ c: string }>(`SELECT ${caso} AS c FROM (SELECT CAST(? AS CHAR) AS email) t`, [email]);
      expect([email, r.c]).toEqual([email, emailCanonico(email)]);
    }
  });
});

describe("painel", () => {
  it("mostra pedidos e contas, cancela pendentes e cuida dos domínios", async () => {
    const { bloquearDominio, cadastrosResumo, cancelarPendentes, liberarDominio } = await import("~/server/admin/cadastros.server");
    await pedirCadastro(req(), pedido({ email: "joao8812@example.com" }));
    expect((await confirmarPedido(req(), ultimoToken())).estado).toBe("ok");
    await pedirCadastro(req("2.2.2.2"), pedido({ email: "bia@example.com", username: "bia_b" }));
    const pendente = ultimoToken();
    expect(await cadastrosResumo()).toMatchObject({ pedidos: 2, contas: 1, confirmaram: 50, pendentes: 1, recentes: [{ username: "ana_otaku", email: "jo***@example.com", nomeGerado: true }] });
    expect(await cancelarPendentes()).toBe(1);
    expect(await estadoPedido(pendente)).toEqual({ estado: "vencido" });

    expect((await bloquearDominio("gmail.com")).ok).toBe(false);
    expect((await bloquearDominio("sem ponto")).ok).toBe(false);
    expect(await bloquearDominio("x@Lixo.example")).toEqual({ ok: true, dominio: "lixo.example" });
    expect((await cadastrosResumo("lixo")).dominios).toEqual(["lixo.example"]);
    await liberarDominio("lixo.example");
    expect((await cadastrosResumo("lixo")).dominios).toEqual([]);
  });
});
