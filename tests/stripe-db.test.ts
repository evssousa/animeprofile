// Cartão internacional (Stripe) no Anuncie com banco e a API da Stripe simulada: abrir, confirmar na volta e no aviso, estorno,
// contestação, assinatura do aviso e a trava de não pagar duas vezes.
import { createHmac } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { meiosPara } from "~/patrocinado/meios.server";
import { cancelar, criarPedido, eventosDo, pedidoPorId } from "~/patrocinado/pedidos.server";
import { carregarPrecos } from "~/patrocinado/precos.server";
import { iniciarProrrogacao, pagamentosDoPedido } from "~/patrocinado/prorrogacao.server";
import { pagamentoAprovado, varrer } from "~/patrocinado/publicar.server";
import { cobrancasStripe, conferirStripe, iniciarStripe, processarStripe } from "~/patrocinado/stripe-pedido.server";
import { assinaturaValida, formulario, stripeAberta, stripeDeTeste, textoDoPago } from "~/patrocinado/stripe.server";
import { action as aviso } from "~/routes/api.patrocinado-stripe";
import { createPool, exec, setPool } from "~/server/db.server";

let server: Awaited<ReturnType<typeof createDB>>;
const CHAVES = ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "MERCADO_PAGO_ACCESS_TOKEN"] as const;
const antes = Object.fromEntries(CHAVES.map((k) => [k, process.env[k]]));

// ───────── Stripe de mentira
type Sessao = { id: string; status: "open" | "complete" | "expired"; ref: string; valor: number; moeda: string; estornada: boolean; corpo: URLSearchParams };
const sessoes = new Map<string, Sessao>();
const disputas = new Map<string, { id: string; status: string; payment_intent: string }>();
let n = 0;
const resposta = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status });
const ver = (s: Sessao) => {
  const paga = s.status === "complete";
  return {
    id: s.id,
    url: s.status === "open" ? `https://checkout.exemplo/${s.id}` : null,
    status: s.status,
    payment_status: paga ? "paid" : "unpaid",
    amount_total: s.valor,
    currency: s.moeda,
    client_reference_id: s.ref,
    payment_intent: paga ? { id: `pi_${s.id}`, latest_charge: { refunded: s.estornada, balance_transaction: { fee: 158, net: s.valor - 158, currency: "brl" } } } : null,
  };
};
const falso = async (url: string | URL | Request, init?: RequestInit) => {
  const u = new URL(String(url));
  expect(u.origin).toBe("https://api.stripe.com");
  const disputa = u.pathname.match(/^\/v1\/disputes\/(.+)$/)?.[1];
  if (disputa) return disputas.has(disputa) ? resposta(disputas.get(disputa)) : resposta({ error: { message: "No such dispute" } }, 404);
  if (u.pathname === "/v1/checkout/sessions") {
    const corpo = new URLSearchParams(String(init?.body));
    const s: Sessao = { id: `cs_${++n}`, status: "open", ref: corpo.get("client_reference_id")!, valor: Number(corpo.get("line_items[0][price_data][unit_amount]")), moeda: corpo.get("line_items[0][price_data][currency]")!, estornada: false, corpo };
    sessoes.set(s.id, s);
    return resposta(ver(s));
  }
  const [, id, expirar] = u.pathname.match(/^\/v1\/checkout\/sessions\/([^/]+)(\/expire)?$/) ?? [];
  const s = sessoes.get(id);
  if (!s) return resposta({ error: { message: "No such checkout.session" } }, 404);
  if (expirar) {
    if (s.status !== "open") return resposta({ error: { message: "Only open sessions can be expired" } }, 400);
    s.status = "expired";
  }
  return resposta(ver(s));
};

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  setPool(createPool({ ...config, connectionLimit: 4 }));
  Object.assign(process.env, { DB_NAME: server.dbName, DB_USER: server.username });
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
  process.env.STRIPE_SECRET_KEY = "sk_live_x";
  process.env.STRIPE_WEBHOOK_SECRET = "whsec_x";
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
const daUrl = (r: { url: string } | { erro: string }) => {
  if ("erro" in r) throw new Error(r.erro);
  return sessoes.get(r.url.split("/").at(-1)!)!;
};
const abrir = async (id: number) => daUrl(await iniciarStripe(await pedido(id)));
const pagar = async (id: number) => {
  const s = await abrir(id);
  s.status = "complete";
  return { s, r: await processarStripe(s.id) };
};
const assinar = (corpo: string, t = Math.floor(Date.now() / 1000), segredo = "whsec_x") => `t=${t},v1=${createHmac("sha256", segredo).update(`${t}.${corpo}`).digest("hex")}`;
async function mandar(type: string, object: unknown, cabecalho?: string) {
  const corpo = JSON.stringify({ type, data: { object } });
  const r = (await aviso({
    request: new Request("http://localhost/api/patrocinado/stripe", { method: "POST", body: corpo, headers: { "Stripe-Signature": cabecalho ?? assinar(corpo) } }),
    params: {},
  } as never)) as Response;
  return { status: r.status, texto: await r.text() };
}

describe("chaves e assinatura", () => {
  it("chave de teste não abre para o público", async () => {
    expect(stripeAberta()).toBe(true);
    process.env.STRIPE_SECRET_KEY = "sk_test_x";
    expect([stripeAberta(), stripeDeTeste()]).toEqual([false, true]);
    expect((await meiosPara(new Request("http://localhost/"))).stripe).toBe(false);
    delete process.env.STRIPE_SECRET_KEY;
    expect((await meiosPara(new Request("http://localhost/"))).stripe).toBe(false);
  });

  it("confere o HMAC e o horário", () => {
    const agora = Date.now();
    const t = Math.floor(agora / 1000);
    expect(assinaturaValida(assinar("{}", t), "{}", agora)).toBe(true);
    expect(assinaturaValida(`t=${t},v1=${"0".repeat(64)},${assinar("{}", t).split(",")[1]}`, "{}", agora)).toBe(true);
    expect(assinaturaValida(assinar("{}", t), "{ }", agora)).toBe(false);
    expect(assinaturaValida(assinar("{}", t - 301), "{}", agora)).toBe(false);
    expect(assinaturaValida(assinar("{}", t, "outro"), "{}", agora)).toBe(false);
    expect(assinaturaValida(null, "{}", agora)).toBe(false);
    delete process.env.STRIPE_WEBHOOK_SECRET;
    expect(assinaturaValida(null, "{}", agora)).toBeNull();
  });

  it("formulário com colchetes", () => {
    expect([...formulario({ a: { b: 1 }, c: ["x", { d: "y" }] })]).toEqual([["a[b]", "1"], ["c[0]", "x"], ["c[1][d]", "y"]]);
  });
});

describe("cobrança da matéria", () => {
  it("abre em real, confirma na volta, publica e guarda tarifa e líquido", async () => {
    const id = await aprovado();
    const { s, r } = await pagar(id);
    expect(s).toMatchObject({ ref: `anp-${id}`, valor: 1990, moeda: "brl" });
    expect(s.corpo.get("success_url")).toContain("?stripe={CHECKOUT_SESSION_ID}");
    expect(s.corpo.get("customer_email")).toBe("cliente@exemplo.com");
    expect(s.corpo.get("branding_settings[icon][url]")).toMatch(/^https:.*\/logo-192\.png$/);
    expect(r).toBe("pago");
    const p = await pedido(id);
    expect(p).toMatchObject({ status: "no_ar", paidCents: 1990, mpPaymentId: `st:pi_${s.id}` });
    expect((await cobrancasStripe(id))[0]).toMatchObject({ status: "paga", liquido: 1832, intent: `pi_${s.id}` });
    expect(textoDoPago(p.mpPaymentId, 1990)).toBe("R$ 19,90 no cartão internacional");
    // De novo (recarregar a página, aviso): nada muda.
    expect(await processarStripe(s.id)).toBe("pago");
    expect((await pagamentosDoPedido(id)).length).toBe(1);
    expect((await eventosDo(id)).some((e) => e.kind === "estornar")).toBe(false);
  });

  it("sem pagar nada acontece; sessão de fora é ignorada", async () => {
    const id = await aprovado();
    const s = await abrir(id);
    expect(await processarStripe(s.id)).toBe("aberto");
    expect(await processarStripe("cs_outra")).toBe("desconhecido");
    expect((await pedido(id)).status).toBe("aguardando_pagamento");
  });

  it("abrir de novo, cancelar ou pagar por outro meio fecha a página anterior", async () => {
    const [a, b] = [await aprovado(), await aprovado()];
    const [a1, a2] = [await abrir(a), await abrir(a)];
    expect([a1.status, a2.status]).toEqual(["expired", "open"]);
    await cancelar(a);
    expect(a2.status).toBe("expired");
    const sb = await abrir(b);
    await pagamentoAprovado(await pedido(b), null, { id: "ORDMP1", valor: 1990, onde: "Mercado Pago", texto: "R$ 19,90" });
    expect(sb.status).toBe("expired");
    expect(await iniciarStripe(await pedido(b))).toHaveProperty("erro");
  });

  it("quem já pagou em outra aba não abre outra cobrança", async () => {
    const id = await aprovado();
    (await abrir(id)).status = "complete";
    expect(await iniciarStripe(await pedido(id))).toHaveProperty("erro");
    expect((await pedido(id)).status).toBe("no_ar");
  });

  it("pago no mesmo instante do cancelamento: pede o estorno uma vez só", async () => {
    const id = await aprovado();
    const s = await abrir(id);
    s.status = "complete";
    await cancelar(id);
    await processarStripe(s.id);
    expect((await pedido(id)).status).toBe("cancelado");
    expect((await eventosDo(id)).filter((e) => e.kind === "estornar")).toHaveLength(1);
  });

  it("valor ou referência diferente não publica", async () => {
    for (const muda of [{ valor: 100 }, { moeda: "usd" }, { ref: "anp-999999" }] as Partial<Sessao>[]) {
      const id = await aprovado();
      const s = Object.assign(await abrir(id), { status: "complete" as const }, muda);
      expect(await processarStripe(s.id)).toBe("desconhecido");
      expect((await pedido(id)).status).toBe("aguardando_pagamento");
    }
  });

  it("a varredura acha o pagamento sem volta e fecha o que venceu", async () => {
    const [a, b] = [await aprovado(), await aprovado()];
    const [sa, sb] = [await abrir(a), await abrir(b)];
    await exec("UPDATE sponsored_stripe SET created_at = UTC_TIMESTAMP() - INTERVAL 1 HOUR WHERE id IN (?, ?)", [sa.id, sb.id]);
    sa.status = "complete";
    sb.status = "expired";
    await varrer();
    expect((await pedido(a)).status).toBe("no_ar");
    expect((await cobrancasStripe(b))[0].status).toBe("fechada");
    // Sessão que sumiu (trocou a chave de teste pela de verdade).
    const c = await aprovado();
    sessoes.delete((await abrir(c)).id);
    expect(await conferirStripe(c)).toEqual(["fechado"]);
  });
});

describe("aviso", () => {
  it("confirma sem a volta da pessoa; assinatura errada é recusada", async () => {
    const id = await aprovado();
    const s = await abrir(id);
    s.status = "complete";
    expect(await mandar("checkout.session.completed", { id: s.id }, "t=1,v1=00")).toEqual({ status: 400, texto: "assinatura inválida" });
    expect((await pedido(id)).status).toBe("aguardando_pagamento");
    expect((await mandar("checkout.session.completed", { id: s.id })).texto).toBe("pago");
    expect((await pedido(id)).status).toBe("no_ar");
    expect((await mandar("checkout.session.completed", { id: "cs_outro_site" })).texto).toBe("não é deste site");
  });

  it("estorno tira do ar, e só quando a Stripe confirma", async () => {
    const id = await aprovado();
    const { s } = await pagar(id);
    await mandar("charge.refunded", { id: "ch_1", payment_intent: `pi_${s.id}` });
    expect((await pedido(id)).status).toBe("no_ar");
    s.estornada = true;
    expect((await mandar("charge.refunded", { id: "ch_1", payment_intent: `pi_${s.id}` })).texto).toBe("estornado");
    expect((await pedido(id)).status).toBe("encerrado");
    // Aviso atrasado não devolve ao ar.
    s.estornada = false;
    expect((await mandar("checkout.session.completed", { id: s.id })).texto).toBe("estornado");
    expect((await pedido(id)).status).toBe("encerrado");
  });

  it("contestação avisa uma vez; ganha mantém e perdida tira do ar", async () => {
    const id = await aprovado();
    const { s } = await pagar(id);
    const d = { id: `du_${id}`, status: "needs_response", payment_intent: `pi_${s.id}` };
    disputas.set(d.id, d);
    await mandar("charge.dispute.created", { id: d.id });
    await mandar("charge.dispute.created", { id: d.id });
    expect((await eventosDo(id)).filter((e) => e.kind === "stripe_contestacao")).toHaveLength(1);
    d.status = "won";
    await mandar("charge.dispute.closed", { id: d.id });
    expect((await pedido(id)).status).toBe("no_ar");
    d.status = "lost";
    await mandar("charge.dispute.closed", { id: d.id });
    expect((await pedido(id)).status).toBe("encerrado");
  });
});

describe("prorrogação", () => {
  it("soma o tempo, e escolher outra opção fecha a anterior", async () => {
    const id = await aprovado();
    await pagar(id);
    await exec("UPDATE sponsored_orders SET live_until = UTC_TIMESTAMP() + INTERVAL 5 DAY WHERE id = ?", [id]);
    const velha = (await pedido(id)).liveUntil!;
    const t = await carregarPrecos();
    const a = daUrl(await iniciarProrrogacao(await pedido(id), "6m", t, true));
    const b = daUrl(await iniciarProrrogacao(await pedido(id), "12m", t, true));
    expect(a.status).toBe("expired");
    expect(b.ref).toMatch(new RegExp(`^anp-${id}-p\\d+$`));
    b.status = "complete";
    // Tentar abrir outra com esta já paga aplica o pagamento em vez de cobrar de novo.
    expect(await iniciarProrrogacao(await pedido(id), "6m", t, true)).toMatchObject({ erro: expect.stringContaining("confirmado") });
    expect(await processarStripe(b.id)).toBe("pago");
    expect(Date.parse((await pedido(id)).liveUntil!) - Date.parse(velha)).toBeGreaterThan(360 * 86400_000);
    expect((await pagamentosDoPedido(id)).filter((x) => x.status === "pago" && x.kind === "prorrogacao")).toMatchObject([{ opcao: "12m", mpOrderId: `st:pi_${b.id}` }]);
  });
});
