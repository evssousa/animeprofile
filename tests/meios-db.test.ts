// Formas de pagamento ligadas no painel: uma, outra ou as duas, com banco e as duas APIs simuladas.
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { emailDaSituacao } from "~/patrocinado/avisos.server";
import { fraseFatura, meiosNaPagina, nomesDosMeios, type Meios } from "~/patrocinado/meios";
import { definirMeios, meiosAtivos, meiosMarcados, meiosPara } from "~/patrocinado/meios.server";
import { completarCobranca, criarPedido, decidir, pedidoPorId, reabrir } from "~/patrocinado/pedidos.server";
import { conciliar, varrer } from "~/patrocinado/publicar.server";
import { iniciarStripe } from "~/patrocinado/stripe-pedido.server";
import { action, loader } from "~/routes/patrocinado-pedido";
import { createPool, exec, setPool } from "~/server/db.server";

let server: Awaited<ReturnType<typeof createDB>>;
const CHAVES = ["STRIPE_SECRET_KEY", "MERCADO_PAGO_ACCESS_TOKEN"] as const;
const antes = Object.fromEntries(CHAVES.map((k) => [k, process.env[k]]));

const orders = new Map<string, { id: string; status: string; external_reference: string; total_amount: string }>();
const json = (c: unknown, status = 200) => new Response(JSON.stringify(c), { status });
let n = 0;
let stripes = 0;
const falso = async (url: string | URL | Request, init?: RequestInit) => {
  const u = new URL(String(url));
  if (u.hostname === "api.stripe.com") {
    const id = u.pathname.split("/")[4] ?? `cs_${++stripes}`;
    return json({ id, url: `https://stripe.exemplo/${id}`, status: u.pathname.endsWith("/expire") ? "expired" : "open", payment_status: "unpaid" });
  }
  const id = u.pathname.match(/^\/v1\/orders\/([^/]+)/)?.[1];
  if (!id) {
    const c = JSON.parse(String(init?.body));
    const o = { id: `ORD${++n}`, status: "created", external_reference: c.external_reference, total_amount: c.total_amount };
    orders.set(o.id, o);
    return json({ ...o, checkout_url: `https://mp.exemplo/${o.id}` });
  }
  const o = orders.get(id);
  if (!o) return json({}, 404);
  if (u.pathname.endsWith("/cancel")) o.status = "canceled";
  return json(o);
};

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  setPool(createPool({ ...config, connectionLimit: 4 }));
  Object.assign(process.env, { DB_NAME: server.dbName, DB_USER: server.username });
  vi.stubGlobal("fetch", falso);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  setPool(undefined);
  for (const k of CHAVES) if (antes[k] === undefined) delete process.env[k];
    else process.env[k] = antes[k];
  await server?.stop();
});
beforeEach(async () => {
  process.env.STRIPE_SECRET_KEY = "rk_live_x";
  process.env.MERCADO_PAGO_ACCESS_TOKEN = "APP_USR-x";
  await exec("DELETE FROM system_config WHERE name = 'sponsored_meios'");
});

const pedido = async (id: number) => (await pedidoPorId(id))!;
const SO_ST: Meios = { mp: false, stripe: true };
const SO_MP: Meios = { mp: true, stripe: false };

async function emAnalise() {
  const { id } = await criarPedido({ contactEmail: "cliente@exemplo.com" });
  const post = `00000000-0000-4000-8000-${String(id).padStart(12, "0")}`;
  await exec("INSERT INTO posts (id, slug, title, content_html, post_type, status, origin, sponsor_order_id) VALUES (?, ?, 'Matéria', '<p>x</p>', 'news', 'draft', 'publi', ?)", [post, `materia-${id}`, id]);
  await exec("UPDATE sponsored_orders SET status = 'em_analise', package = 'pequena', duration = '6m', title = 'Matéria', post_id = ? WHERE id = ?", [post, id]);
  return id;
}
const aprovar = (id: number) => decidir(id, "aprovar", { motivos: [], nota: "", valorCentavos: 1990 });
const abrir = async (id: number) => {
  const token = (await pedido(id)).token;
  const r = (await loader({ request: new Request(`http://localhost/anuncie/pedido/${token}`), params: { token } } as never)) as { data: { pagarUrl: string | null; meios: Meios } };
  return r.data;
};
async function postar(id: number, campos: Record<string, string>) {
  const token = (await pedido(id)).token;
  const request = new Request(`http://localhost/anuncie/pedido/${token}`, { method: "POST", body: new URLSearchParams(campos), headers: { Origin: "http://localhost", Host: "localhost", "Sec-Fetch-Site": "same-origin", "Content-Type": "application/x-www-form-urlencoded" } });
  const r = (await action({ request, params: { token } } as never)) as Response | { init: { status: number }; data: { erros: string[] } };
  return r instanceof Response ? { url: r.headers.get("Location") } : { status: r.init.status, erros: r.data.erros };
}

describe("interruptores", () => {
  it("sem escolha valem os dois; não dá para ficar sem nenhum que funcione", async () => {
    expect(await meiosAtivos()).toEqual({ mp: true, stripe: true });
    expect(await definirMeios({ mp: false, stripe: false })).toMatch(/pelo menos uma/);
    delete process.env.MERCADO_PAGO_ACCESS_TOKEN;
    expect(await definirMeios(SO_MP)).toMatch(/pelo menos uma/);
    expect(await meiosMarcados()).toEqual({ mp: true, stripe: true });
    expect(await meiosAtivos()).toEqual(SO_ST);
  });

  it("só a Stripe marcada e a chave some: o Mercado Pago volta", async () => {
    expect(await definirMeios(SO_ST)).toBeNull();
    expect(await meiosAtivos()).toEqual(SO_ST);
    process.env.STRIPE_SECRET_KEY = "rk_test_x";
    expect(await meiosPara(new Request("http://localhost/"))).toEqual(SO_MP);
  });

  it("os textos citam só o que está ligado", () => {
    expect([nomesDosMeios(SO_ST), meiosNaPagina(SO_ST), fraseFatura(SO_ST)].join()).not.toMatch(/Pix|Mercado Pago/);
    expect([nomesDosMeios(SO_MP), meiosNaPagina(SO_MP)].join()).not.toMatch(/Stripe|internacional|fora/);
  });
});

describe("só a Stripe", () => {
  it("aprova sem criar cobrança no Mercado Pago, com prazo, e o servidor recusa o meio desligado", async () => {
    await definirMeios(SO_ST);
    const id = await emAnalise();
    const total = orders.size;
    expect(await aprovar(id)).toBeNull();
    const p = await pedido(id);
    expect(p).toMatchObject({ status: "aguardando_pagamento", mpPreferenceId: null, mpInitPoint: null });
    expect(Date.parse(p.mpPrefExpiresAt!) - Date.now()).toBeGreaterThan(6.9 * 86400_000);
    expect(await abrir(id)).toMatchObject({ pagarUrl: null, meios: SO_ST });
    expect(orders.size).toBe(total);
    expect(await iniciarStripe(p)).toHaveProperty("url");
    const email = JSON.stringify(await emailDaSituacao(p));
    expect(email).toContain("cartão, do Brasil ou de fora");
    expect(email).not.toMatch(/Pix|Mercado Pago/);
    expect(await postar(id, { intent: "prorrogar", opcao: "6m", meio: "mp" })).toMatchObject({ status: 400, erros: [expect.stringContaining("não está disponível")] });
  });

  it("vence, reabre e, com o Mercado Pago religado, a página cria a cobrança uma vez", async () => {
    await definirMeios(SO_ST);
    const id = await emAnalise();
    await aprovar(id);
    await exec("UPDATE sponsored_orders SET decided_at = UTC_TIMESTAMP() - INTERVAL 8 DAY, mp_pref_expires_at = UTC_TIMESTAMP() - INTERVAL 1 DAY WHERE id = ?", [id]);
    await completarCobranca(await pedido(id));
    expect((await pedido(id)).mpPreferenceId).toBeNull();
    await varrer();
    expect((await pedido(id)).status).toBe("expirado");
    expect(await reabrir(id)).toBeNull();
    expect(await pedido(id)).toMatchObject({ status: "aguardando_pagamento", mpInitPoint: null });

    await definirMeios({ mp: true, stripe: true });
    const velho = await pedido(id);
    const d = await abrir(id);
    expect(d.pagarUrl).toMatch(/^https:\/\/mp\.exemplo\//);
    expect((await abrir(id)).pagarUrl).toBe(d.pagarUrl);
    // Duas visitas ao mesmo tempo: a cobrança a mais é cancelada.
    await completarCobranca(velho);
    expect([...orders.values()].filter((o) => o.external_reference === `anp-${id}`).map((o) => o.status)).toEqual(["created", "canceled"]);
  });
});

describe("só o Mercado Pago", () => {
  it("esconde e recusa a Stripe", async () => {
    await definirMeios(SO_MP);
    const id = await emAnalise();
    await aprovar(id);
    expect(await abrir(id)).toMatchObject({ pagarUrl: expect.stringContaining("mp.exemplo"), meios: SO_MP });
    const antesDe = stripes;
    expect(await postar(id, { intent: "stripe" })).toMatchObject({ status: 400 });
    expect(stripes).toBe(antesDe);
  });

  it("desligado depois de aberto: some da página, mas o pagamento feito entra", async () => {
    const id = await emAnalise();
    await aprovar(id);
    await definirMeios(SO_ST);
    expect((await abrir(id)).pagarUrl).toBeNull();
    const o = orders.get((await pedido(id)).mpPreferenceId!)!;
    Object.assign(o, { status: "processed", status_detail: "accredited", total_paid_amount: o.total_amount });
    await conciliar(id);
    expect((await pedido(id)).status).toBe("no_ar");
  });
});

describe("prorrogação e destaques", () => {
  it("vão pelo meio que estiver ligado", async () => {
    const id = await emAnalise();
    await exec("UPDATE sponsored_orders SET status = 'no_ar', live_until = UTC_TIMESTAMP() + INTERVAL 5 DAY WHERE id = ?", [id]);
    await definirMeios(SO_ST);
    expect((await postar(id, { intent: "prorrogar", opcao: "6m", meio: "stripe" })).url).toContain("stripe.exemplo");
    await definirMeios(SO_MP);
    expect((await postar(id, { intent: "prorrogar", opcao: "6m", meio: "mp" })).url).toContain("mp.exemplo");
    expect(await postar(id, { intent: "extras", meio: "stripe" })).toMatchObject({ status: 400, erros: [expect.stringContaining("não está disponível")] });
  });
});
