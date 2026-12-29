// De qual anúncio veio cada cadastro e o funil de cada peça, com banco de verdade (docs/plano-divulgacao-instagram.md, fatia 1).
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { lerCampanha } from "~/lib/campanha";
import { BIO, linkDaPeca, PECAS, pecaDe, valorDaVisita } from "~/lib/divulgacao/catalogo";
import { gravarAbertura } from "~/server/auth/abertura.server";
import { carimbo } from "~/server/auth/anti-robo.server";
import { confirmarPedido, pedirCadastro, type PedidoCadastro } from "~/server/auth/cadastro.server";
import { clearCache } from "~/server/cache.server";
import { createPool, exec, query, setPool } from "~/server/db.server";
import { resultados, somarGasto } from "~/server/divulgacao/resultados.server";
import { gravarSistema } from "~/server/sistemas/sistemas.server";
import { origemDe } from "~/visitas/core/origem";

const envio = vi.hoisted(() => ({ saidas: [] as { text: string }[] }));
vi.mock("~/server/mail.server", () => ({
  mailConfigured: () => true,
  sendMail: async (m: { text: string }) => {
    envio.saidas.push(m);
    return { ok: true };
  },
}));
vi.mock("~/server/auth/anti-robo.server", async (original) => ({ ...(await original<object>()), temMx: async () => true }));

let server: Awaited<ReturnType<typeof createDB>>;
const req = () => new Request("https://animeprofile.com.br/cadastro", { method: "POST", headers: { "x-forwarded-for": "1.1.1.1" } });
const pedido = (campanha?: string, n = "ana"): PedidoCadastro => ({
  email: `${n}@example.com`, username: `${n}_otaku`, senha: "uma-senha-boa-9", idade: true, marketing: false, isca: "", carimbo: carimbo(Date.now() - 10_000), turnstile: "", ref: "", redirect: "", campanha,
});
const confirmar = () => confirmarPedido(req(), /confirmar-conta\?t=([A-Za-z0-9_-]+)/.exec(envio.saidas.at(-1)!.text)![1]);
const linha = async (codigo: string, periodo: 7 | 28 | 0 = 0) => (await resultados(periodo)).find((l) => l.codigo === codigo)!;

beforeAll(async () => {
  Object.assign(process.env, { SESSION_SECRET: "s".repeat(40) });
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  setPool(createPool({ ...config, connectionLimit: 4 }));
}, 120_000);
afterAll(async () => {
  await server?.stop();
});
beforeEach(async () => {
  for (const t of ["signup_requests", "campaign_signups", "promo_pieces", "visit_dims", "login_attempts", "email_log", "wallets", "profiles", "sessions", "users"]) await exec(`DELETE FROM ${t}`);
  envio.saidas = [];
  clearCache();
  await gravarAbertura("todos");
  await gravarSistema("cadastro", "todos", true);
});

describe("link e código", () => {
  it("lê só códigos bem formados do endereço", () => {
    expect(lerCampanha("?utm_campaign=Quarto-F1&x=1")).toBe("quarto-f1");
    for (const ruim of ["", "?utm_campaign=", "?utm_campaign=a", "?utm_campaign=<b>", `?utm_campaign=${"a".repeat(41)}`]) expect(lerCampanha(ruim)).toBeNull();
  });
  it("o link de cada peça volta para o mesmo valor que a contagem de visitas grava", () => {
    for (const p of [...PECAS, BIO]) {
      const u = new URL(linkDaPeca(p));
      expect(lerCampanha(u.search)).toBe(p.codigo);
      expect(pecaDe(p.codigo)).toBe(p);
      const utm = ["utm_source", "utm_medium", "utm_campaign"].map((k) => u.searchParams.get(k)).join("|");
      expect(origemDe(null, utm, []).valor).toBe(valorDaVisita(p));
    }
  });
});

describe("cadastro com origem", () => {
  it("código do catálogo é guardado, contado e copiado para a conta", async () => {
    expect(await pedirCadastro(req(), pedido("quarto-f1"))).toEqual({ estado: "enviado" });
    expect((await confirmar()).estado).toBe("ok");
    expect(await query("SELECT signup_campaign AS c FROM users")).toEqual([{ c: "quarto-f1" }]);
    expect(await linha("quarto-f1")).toMatchObject({ pedidos: 1, contas: 1, usaram: 0, voltaram: 0, custoCents: null });
  });
  it("código desconhecido é ignorado, e sem código o cadastro funciona", async () => {
    await pedirCadastro(req(), pedido("inventado"));
    expect((await confirmar()).estado).toBe("ok");
    await pedirCadastro(req(), pedido(undefined, "bia"));
    expect((await confirmar()).estado).toBe("ok");
    expect(await query("SELECT signup_campaign AS c FROM users")).toEqual([{ c: null }, { c: null }]);
    expect(await query("SELECT * FROM campaign_signups")).toEqual([]);
  });
  it("falha na contagem não derruba o pedido", async () => {
    await exec("RENAME TABLE campaign_signups TO campaign_signups_fora");
    const erro = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      expect(await pedirCadastro(req(), pedido("quarto-f1"))).toEqual({ estado: "enviado" });
      expect((await confirmar()).estado).toBe("ok");
    } finally {
      erro.mockRestore();
      await exec("RENAME TABLE campaign_signups_fora TO campaign_signups");
    }
  });
});

describe("funil e gasto", () => {
  it("entradas, uso, volta e custo por conta", async () => {
    await pedirCadastro(req(), pedido("quarto-r1"));
    await confirmar();
    const [{ id }] = await query<{ id: string }>("SELECT id FROM users");
    await exec("UPDATE users SET created_at = created_at - INTERVAL 3 DAY WHERE id = ?", [id]);
    await exec("INSERT INTO check_ins (id, user_id, check_in_date) VALUES ('c1', ?, DATE(UTC_TIMESTAMP() - INTERVAL 3 HOUR))", [id]);
    await exec("INSERT INTO visit_dims (day, dim, value, n) VALUES (DATE(UTC_TIMESTAMP() - INTERVAL 3 HOUR), 'campanha', 'instagram / pago / quarto-r1', 12), (DATE(UTC_TIMESTAMP() - INTERVAL 40 DAY), 'campanha', 'instagram / pago / quarto-r1', 5)");
    expect(await somarGasto("quarto-r1", 1500)).toBe(true);
    expect(await somarGasto("quarto-r1", -500)).toBe(true);
    expect(await linha("quarto-r1")).toMatchObject({ entradas: 17, contas: 1, usaram: 1, voltaram: 1, gastoCents: 1000, custoCents: 1000 });
    expect(await linha("quarto-r1", 7)).toMatchObject({ entradas: 12, contas: 1 });
    await somarGasto("quarto-r1", -99999);
    expect((await linha("quarto-r1")).gastoCents).toBe(0);
    expect(await somarGasto("inventado", 100)).toBe(false);
    expect(await somarGasto("quarto-r1", Number.NaN)).toBe(false);
  });
});
