// PayPal no Anuncie com banco e a API do PayPal simulada: preço em dólar, captura na volta, análise, recusa, estorno,
// contestação e a trava de não cobrar duas vezes.
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { cotacaoVelha, emDolar, formatarMoeda, PAYPAL_PADRAO, precoNoMeio } from "~/patrocinado/paypal";
import { cobrancasPaypal, conferirPaypal, iniciarPaypal, processarPaypal } from "~/patrocinado/paypal-pedido.server";
import { configPaypal, paypalParaTela, salvarConfigPaypal, textoDoPago } from "~/patrocinado/paypal.server";
import { cancelar, criarPedido, eventosDo, pedidoPorId } from "~/patrocinado/pedidos.server";
import { carregarPrecos } from "~/patrocinado/precos.server";
import { iniciarProrrogacao, pagamentosDoPedido } from "~/patrocinado/prorrogacao.server";
import { pagamentoAprovado, varrer } from "~/patrocinado/publicar.server";
import { action as aviso } from "~/routes/api.patrocinado-paypal";
import { createPool, exec, query, setPool } from "~/server/db.server";

let server: Awaited<ReturnType<typeof createDB>>;
const CHAVES = ["PAYPAL_CLIENT_ID", "PAYPAL_CLIENT_SECRET", "PAYPAL_WEBHOOK_ID", "PAYPAL_AMBIENTE", "MERCADO_PAGO_ACCESS_TOKEN"] as const;
const antes = Object.fromEntries(CHAVES.map((k) => [k, process.env[k]]));

// ───────── PayPal de mentira
type Ordem = { id: string; status: string; custom: string; moeda: string; valor: string; captura?: string; corpo: Record<string, unknown> };
const ordens = new Map<string, Ordem>();
let n = 0;
let capturas = 0;
let aoCapturar: "COMPLETED" | "PENDING" | "INSTRUMENT_DECLINED" = "COMPLETED";
let assinatura = "SUCCESS";
const resposta = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status });
const ver = (o: Ordem) => ({
  id: o.id,
  status: o.status,
  links: [{ rel: "payer-action", href: `https://paypal.exemplo/${o.id}` }],
  purchase_units: [
    {
      custom_id: o.custom,
      payments: o.captura
        ? { captures: [{ id: `CAP-${o.id}`, status: o.captura, amount: { currency_code: o.moeda, value: o.valor }, seller_receivable_breakdown: { paypal_fee: { currency_code: o.moeda, value: "0.58" }, net_amount: { currency_code: o.moeda, value: "3.82" } } }] }
        : undefined,
    },
  ],
});
const falso = async (url: string | URL | Request, init?: RequestInit) => {
  const u = String(url);
  if (u.endsWith("/v1/oauth2/token")) return resposta({ access_token: "t", expires_in: 3600 });
  if (u.endsWith("/verify-webhook-signature")) return resposta({ verification_status: assinatura });
  if (u.endsWith("/v2/checkout/orders")) {
    const corpo = JSON.parse(String(init?.body));
    const un = corpo.purchase_units[0];
    const o: Ordem = { id: `ORDEM${++n}`, status: "PAYER_ACTION_REQUIRED", custom: un.custom_id, moeda: un.amount.currency_code, valor: un.amount.value, corpo };
    ordens.set(o.id, o);
    return resposta(ver(o), 201);
  }
  const [, id, capturar] = u.match(/\/v2\/checkout\/orders\/([^/]+)(\/capture)?$/) ?? [];
  const o = ordens.get(id);
  if (!o) return resposta({ name: "RESOURCE_NOT_FOUND" }, 404);
  if (capturar) {
    if (aoCapturar === "INSTRUMENT_DECLINED") return resposta({ name: "UNPROCESSABLE_ENTITY", details: [{ issue: "INSTRUMENT_DECLINED" }] }, 422);
    capturas++;
    Object.assign(o, { status: "COMPLETED", captura: aoCapturar });
  }
  return resposta(ver(o));
};

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  setPool(createPool({ ...config, connectionLimit: 4 }));
  Object.assign(process.env, { DB_NAME: server.dbName, DB_USER: server.username, PAYPAL_CLIENT_ID: "id", PAYPAL_CLIENT_SECRET: "segredo", PAYPAL_WEBHOOK_ID: "wh" });
  delete process.env.MERCADO_PAGO_ACCESS_TOKEN;
  vi.stubGlobal("fetch", falso);
});
afterAll(async () => {
  vi.unstubAllGlobals();
  setPool(undefined);
  for (const k of CHAVES) if (antes[k] === undefined) delete process.env[k];
    else process.env[k] = antes[k];
  await server?.stop();
});
beforeEach(() => {
  aoCapturar = "COMPLETED";
  assinatura = "SUCCESS";
  capturas = 0;
});

/** Pedido aprovado, com a matéria em rascunho. */
async function aprovado(preco = 1990) {
  const { id } = await criarPedido({ contactEmail: "cliente@exemplo.com" });
  const post = `00000000-0000-4000-8000-${String(id).padStart(12, "0")}`;
  await exec("INSERT INTO posts (id, slug, title, content_html, post_type, status, origin, sponsor_order_id) VALUES (?, ?, 'Matéria', '<p>x</p>', 'news', 'draft', 'publi', ?)", [post, `materia-${id}`, id]);
  await exec("UPDATE sponsored_orders SET status = 'aguardando_pagamento', price_cents = ?, package = 'pequena', duration = '6m', title = 'Matéria', post_id = ?, decided_at = UTC_TIMESTAMP() WHERE id = ?", [preco, post, id]);
  return id;
}
const pedido = async (id: number) => (await pedidoPorId(id))!;
async function abrir(id: number, moeda: "BRL" | "USD" = "BRL") {
  const r = await iniciarPaypal(await pedido(id), moeda);
  if ("erro" in r) throw new Error(r.erro);
  return ordens.get(r.url.split("/").at(-1)!)!;
}
const pagar = async (id: number, moeda: "BRL" | "USD" = "BRL") => {
  const o = await abrir(id, moeda);
  o.status = "APPROVED";
  return { o, r: await processarPaypal(o.id) };
};
const mandar = (corpo: unknown) =>
  aviso({ request: new Request("http://localhost/api/patrocinado/paypal", { method: "POST", body: JSON.stringify(corpo) }), params: {} } as never) as Promise<Response>;

describe("preço em dólar", () => {
  it("soma tarifa e conversão, arredondado para cima", async () => {
    const c = { ...PAYPAL_PADRAO, cotacao: 5.5, em: "2026-12-28" };
    const usd = emDolar(1990, c)!;
    expect(usd).toBe(440);
    // Depois da tarifa e da conversão sobra pelo menos o preço em reais.
    expect((usd * (1 - c.pct / 100) - c.fixo) * c.cotacao * (1 - c.conversao / 100)).toBeGreaterThanOrEqual(1990);
    expect(emDolar(1990, PAYPAL_PADRAO)).toBeNull();
    expect(precoNoMeio(1990, "USD", c)).toBe("US$ 4,40");
    expect(precoNoMeio(1990, "BRL", c)).toBe("R$ 19,90");
    expect(formatarMoeda(440, "USD")).toBe("US$ 4,40");
    expect(cotacaoVelha(c, Date.parse("2027-01-10"))).toBe(false);
    expect(cotacaoVelha(c, Date.parse("2027-02-10"))).toBe(true);
  });

  it("sem cotação só há real; o painel valida o que grava", async () => {
    expect((await configPaypal()).cotacao).toBeNull();
    expect(await iniciarPaypal(await pedido(await aprovado()), "USD")).toMatchObject({ erro: expect.stringContaining("dólar") });
    expect(await salvarConfigPaypal({ ...PAYPAL_PADRAO, cotacao: Number.NaN, em: "2026-12-28" })).toContain("Cotação");
    expect(await salvarConfigPaypal({ ...PAYPAL_PADRAO, cotacao: 5.5, pct: 40, em: "2026-12-28" })).toContain("Tarifa");
    expect(await salvarConfigPaypal({ ...PAYPAL_PADRAO, cotacao: 5.5, em: "2026-12-28" })).toBeNull();
    expect((await paypalParaTela())?.cotacao).toBe(5.5);
  });
});

describe("cobrança da matéria", () => {
  it("abre em dólar, cobra na volta, publica e guarda tarifa e líquido", async () => {
    const id = await aprovado();
    const { o, r } = await pagar(id, "USD");
    expect(o).toMatchObject({ custom: `anp-${id}`, moeda: "USD", valor: "4.40" });
    expect(o.corpo).toMatchObject({ intent: "CAPTURE" });
    expect(r).toBe("pago");
    const p = await pedido(id);
    expect(p).toMatchObject({ status: "no_ar", paidCents: 1990, mpPaymentId: `pp:${o.id}` });
    expect((await cobrancasPaypal(id))[0]).toMatchObject({ status: "paga", tarifa: 58, liquido: 382, captura: `CAP-${o.id}` });
    expect(await textoDoPago(p.mpPaymentId, 1990)).toBe("US$ 4,40 pelo PayPal");
    // De novo (recarregar a página, aviso): nada muda e não cobra outra vez.
    expect(await processarPaypal(o.id)).toBe("pago");
    expect(capturas).toBe(1);
    expect((await pagamentosDoPedido(id)).length).toBe(1);
    expect((await eventosDo(id)).some((e) => e.kind === "estornar")).toBe(false);
  });

  it("sem aprovação da pessoa não cobra; ordem de fora é ignorada", async () => {
    const id = await aprovado();
    const o = await abrir(id);
    expect(await processarPaypal(o.id)).toBe("aberto");
    expect(await processarPaypal("DEOUTRO")).toBe("desconhecido");
    expect(capturas).toBe(0);
    expect((await pedido(id)).status).toBe("aguardando_pagamento");
  });

  it("não cobra pedido cancelado, com preço mudado ou já pago", async () => {
    const [a, b, c] = [await aprovado(), await aprovado(), await aprovado()];
    const [oa, ob, oc] = [await abrir(a), await abrir(b), await abrir(c)];
    for (const o of [oa, ob, oc]) o.status = "APPROVED";
    await cancelar(a);
    await exec("UPDATE sponsored_orders SET price_cents = 3990 WHERE id = ?", [b]);
    await pagamentoAprovado(await pedido(c), null, { id: "ORDMP1", valor: 1990, onde: "Mercado Pago", texto: "R$ 19,90" });
    for (const o of [oa, ob, oc]) expect(await processarPaypal(o.id)).toBe("nao_cobrado");
    expect(capturas).toBe(0);
  });

  it("Mercado Pago depois do PayPal: não publica de novo e pede o estorno uma vez só", async () => {
    const id = await aprovado();
    await pagar(id);
    const segundo = { id: "ORDMP2", valor: 1990, onde: "Mercado Pago" as const, texto: "R$ 19,90" };
    expect(await pagamentoAprovado(await pedido(id), null, segundo)).toContain("estornar");
    expect(await pagamentoAprovado(await pedido(id), null, segundo)).toContain("estornar");
    expect((await eventosDo(id)).filter((e) => e.kind === "estornar")).toHaveLength(1);
  });

  it("recusado deixa tentar de novo", async () => {
    const id = await aprovado();
    aoCapturar = "INSTRUMENT_DECLINED";
    expect((await pagar(id)).r).toBe("recusado");
    expect((await pedido(id)).status).toBe("aguardando_pagamento");
    aoCapturar = "COMPLETED";
    expect((await pagar(id)).r).toBe("pago");
  });

  it("em análise espera, não vence no prazo e publica quando libera", async () => {
    const id = await aprovado();
    aoCapturar = "PENDING";
    const { o, r } = await pagar(id);
    expect(r).toBe("analise");
    expect(await iniciarPaypal(await pedido(id), "BRL")).toMatchObject({ erro: expect.stringContaining("analisando") });
    await exec("UPDATE sponsored_orders SET mp_pref_expires_at = UTC_TIMESTAMP() - INTERVAL 1 HOUR, decided_at = UTC_TIMESTAMP() - INTERVAL 8 DAY WHERE id = ?", [id]);
    await varrer();
    expect((await pedido(id)).status).toBe("aguardando_pagamento");
    o.captura = "COMPLETED";
    expect(await conferirPaypal(id)).toEqual(["pago"]);
    expect((await pedido(id)).status).toBe("no_ar");
  });

  it("valor diferente do combinado não publica", async () => {
    const id = await aprovado();
    const o = await abrir(id);
    Object.assign(o, { status: "COMPLETED", captura: "COMPLETED", valor: "1.00" });
    expect(await processarPaypal(o.id)).toBe("desconhecido");
    expect((await pedido(id)).status).toBe("aguardando_pagamento");
  });
});

describe("aviso", () => {
  it("aprovação sem volta é cobrada pelo aviso", async () => {
    const id = await aprovado();
    const o = await abrir(id);
    o.status = "APPROVED";
    expect(await (await mandar({ event_type: "CHECKOUT.ORDER.APPROVED", resource: { id: o.id } })).text()).toBe("pago");
    expect((await pedido(id)).status).toBe("no_ar");
    expect(await (await mandar({ event_type: "CHECKOUT.ORDER.APPROVED", resource: { id: "OUTRO" } })).text()).toBe("não é deste site");
  });

  it("estorno tira do ar pela captura", async () => {
    const id = await aprovado();
    const { o } = await pagar(id);
    const corpo = { event_type: "PAYMENT.CAPTURE.REFUNDED", resource: { id: "DEV1", links: [{ rel: "up", href: `https://api-m.paypal.com/v2/payments/captures/CAP-${o.id}` }] } };
    // Aviso falso: a consulta mostra que não houve estorno.
    await mandar(corpo);
    expect((await pedido(id)).status).toBe("no_ar");
    o.captura = "REFUNDED";
    expect(await (await mandar(corpo)).text()).toBe("estornado");
    expect((await pedido(id)).status).toBe("encerrado");
  });

  it("contestação só vale com assinatura", async () => {
    const id = await aprovado();
    const { o } = await pagar(id);
    const perdida = { event_type: "PAYMENT.CAPTURE.REVERSED", resource: { id: `CAP-${o.id}` } };
    assinatura = "FAILURE";
    expect(await (await mandar(perdida)).text()).toBe("assinatura inválida");
    expect((await pedido(id)).status).toBe("no_ar");
    assinatura = "SUCCESS";
    await mandar({ event_type: "CUSTOMER.DISPUTE.CREATED", resource: { dispute_id: "PP-D-1", disputed_transactions: [{ seller_transaction_id: `CAP-${o.id}` }] } });
    expect((await eventosDo(id)).some((e) => e.kind === "paypal_contestacao")).toBe(true);
    expect((await pedido(id)).status).toBe("no_ar");
    await mandar(perdida);
    expect((await pedido(id)).status).toBe("encerrado");
    // Aviso atrasado de pagamento não devolve ao ar.
    await mandar({ event_type: "PAYMENT.CAPTURE.COMPLETED", resource: { id: `CAP-${o.id}` } });
    expect((await pedido(id)).status).toBe("encerrado");
  });
});

describe("prorrogação", () => {
  it("cobra pelo PayPal, soma o tempo e troca de meio cancela a anterior", async () => {
    const id = await aprovado();
    await pagar(id);
    await exec("UPDATE sponsored_orders SET live_until = UTC_TIMESTAMP() + INTERVAL 5 DAY WHERE id = ?", [id]);
    const velha = (await pedido(id)).liveUntil!;
    const t = await carregarPrecos();
    const a = await iniciarProrrogacao(await pedido(id), "6m", t, "USD");
    const b = await iniciarProrrogacao(await pedido(id), "12m", t, "BRL");
    if ("erro" in a || "erro" in b) throw new Error("não abriu");
    const [oa, ob] = [a, b].map((x) => ordens.get(x.url.split("/").at(-1)!)!);
    oa.status = ob.status = "APPROVED";
    expect(oa.custom).toMatch(new RegExp(`^anp-${id}-p\\d+$`));
    expect(await processarPaypal(oa.id)).toBe("nao_cobrado"); // trocada pela de 12 meses
    expect(await processarPaypal(ob.id)).toBe("pago");
    const p = await pedido(id);
    expect(Date.parse(p.liveUntil!) - Date.parse(velha)).toBeGreaterThan(360 * 86400_000);
    expect((await pagamentosDoPedido(id)).find((x) => x.status === "pago" && x.kind === "prorrogacao")).toMatchObject({ opcao: "12m", mpOrderId: `pp:${ob.id}` });
  });

  it("cobrança que ninguém aprovou é encerrada pela varredura", async () => {
    const id = await aprovado();
    const o = await abrir(id);
    await exec("UPDATE sponsored_paypal SET created_at = UTC_TIMESTAMP() - INTERVAL 3 DAY WHERE id = ?", [o.id]);
    ordens.delete(o.id);
    await conferirPaypal(id);
    expect(await query("SELECT status FROM sponsored_paypal WHERE id = ?", [o.id])).toEqual([{ status: "expirada" }]);
  });
});
