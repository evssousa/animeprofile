// PayPal nos pedidos: abre a cobrança no clique, cobra na volta e aplica o pagamento pela mesma regra do Mercado Pago
// (`pagamentoAprovado`). Como quem dispara a captura é o servidor, pedido já pago, cancelado ou com outro preço não é cobrado.
import { absoluteUrl } from "~/lib/site";
import { exec, iso, query } from "./db";
import { aceitaExtras } from "./extras.server";
import { cancelarOrder } from "./mercadopago.server";
import { emDolar, formatarMoeda, type Moeda } from "./paypal";
import { capturarOrdem, centavosDe, configPaypal, consultarOrdem, criarOrdem, PREFIXO_PP, type OrdemPaypal } from "./paypal.server";
import { evento, pedidoPorId } from "./pedidos.server";
import { cancelarPendente, podeProrrogar } from "./prorrogacao.server";
import { conciliar, pagamentoAprovado, retirar } from "./publicar.server";
import { referencia, referenciaProrrogacao } from "./referencia";
import { sendMail } from "./site.server";
import type { Pedido } from "./tipos";

export type SituacaoPaypal = "criada" | "analise" | "paga" | "recusada" | "estornada" | "expirada";
export interface CobrancaPaypal {
  id: string;
  pedido: number;
  pagamento: number | null;
  moeda: Moeda;
  valor: number;
  preco: number;
  status: SituacaoPaypal;
  captura: string | null;
  tarifa: number | null;
  liquido: number | null;
  criadaEm: string;
}

type Linha = Record<string, unknown>;
const num = (v: unknown) => (v == null ? null : Number(v));
const ler = (r: Linha): CobrancaPaypal => ({
  id: String(r.id),
  pedido: Number(r.order_id),
  pagamento: num(r.payment_id),
  moeda: r.currency as Moeda,
  valor: Number(r.amount_cents),
  preco: Number(r.price_cents),
  status: r.status as SituacaoPaypal,
  captura: (r.capture_id as string) ?? null,
  tarifa: num(r.fee_cents),
  liquido: num(r.net_cents),
  criadaEm: iso(r.created_at as string)!,
});

export async function cobrancasPaypal(pedido: number): Promise<CobrancaPaypal[]> {
  return (await query<Linha>("SELECT * FROM sponsored_paypal WHERE order_id = ? ORDER BY created_at DESC, id LIMIT 50", [pedido])).map(ler);
}

/** Acha a cobrança pela ordem ou pela captura (estorno e contestação só trazem a captura). */
export async function acharCobranca(o: { ordem?: string | null; captura?: string | null }): Promise<CobrancaPaypal | null> {
  const [r] = o.ordem
    ? await query<Linha>("SELECT * FROM sponsored_paypal WHERE id = ?", [o.ordem])
    : o.captura
      ? await query<Linha>("SELECT * FROM sponsored_paypal WHERE capture_id = ? LIMIT 1", [o.captura])
      : [];
  return r ? ler(r) : null;
}

/** Abre a cobrança no PayPal e devolve o endereço para onde mandar a pessoa. `pagamento` = prorrogação ou destaques. */
export async function abrirCobranca(p: Pedido, o: { pagamento: number | null; titulo: string; preco: number; moeda: Moeda }): Promise<{ url: string } | { erro: string }> {
  const cfg = await configPaypal();
  const valor = o.moeda === "USD" ? emDolar(o.preco, cfg) : o.preco;
  if (!valor) return { erro: "O pagamento em dólar não está disponível agora." };
  const r = await criarOrdem({ ref: o.pagamento == null ? referencia(p.id) : referenciaProrrogacao(p.id, o.pagamento), titulo: o.titulo, centavos: valor, moeda: o.moeda, token: p.token });
  if ("erro" in r) {
    await evento(p.id, "erro", { onde: "abrir PayPal", msg: r.erro });
    return { erro: "O PayPal não respondeu. Tente de novo em alguns minutos ou escolha outra forma de pagamento." };
  }
  await exec("INSERT INTO sponsored_paypal (id, order_id, payment_id, currency, amount_cents, price_cents, rate) VALUES (?, ?, ?, ?, ?, ?, ?)", [
    r.id,
    p.id,
    o.pagamento,
    o.moeda,
    valor,
    o.preco,
    o.moeda === "USD" ? cfg.cotacao : null,
  ]);
  await evento(p.id, "paypal_aberto", { id: r.id, valor: formatarMoeda(valor, o.moeda) });
  return { url: r.url };
}

/** Cobrança da matéria aprovada. */
export async function iniciarPaypal(p: Pedido, moeda: Moeda): Promise<{ url: string } | { erro: string }> {
  if (p.status !== "aguardando_pagamento" || !p.priceCents) return { erro: "Este pedido não está esperando pagamento. Recarregue a página." };
  if ((await cobrancasPaypal(p.id)).some((c) => c.pagamento == null && c.status === "analise")) return { erro: "O PayPal ainda está analisando o seu pagamento." };
  return abrirCobranca(p, { pagamento: null, titulo: `Matéria patrocinada, pedido ${p.id}`, preco: p.priceCents, moeda });
}

/** Por que não cobrar agora (null = pode). É o que impede pagar duas vezes ou pagar algo que não vai ao ar. */
async function impedimento(c: CobrancaPaypal): Promise<string | null> {
  if (c.pagamento != null) {
    const p = await pedidoPorId(c.pedido);
    const [pg] = await query<{ kind: string; status: string }>("SELECT kind, status FROM sponsored_payments WHERE id = ? AND order_id = ?", [c.pagamento, c.pedido]);
    if (!p || pg?.status !== "pendente") return "cobrança trocada por outra ou já paga";
    return (pg.kind === "extra" ? aceitaExtras(p) : await podeProrrogar(p)) ? null : "a matéria não aceita mais esta compra";
  }
  // Pode ter acabado de pagar pelo Mercado Pago.
  await conciliar(c.pedido).catch(() => undefined);
  const p = await pedidoPorId(c.pedido);
  if (!p || p.status !== "aguardando_pagamento") return `pedido ${p?.status ?? "não encontrado"}`;
  if (p.priceCents !== c.preco) return "o preço do pedido mudou";
  const outra = (await cobrancasPaypal(c.pedido)).some((x) => x.id !== c.id && x.pagamento == null && (x.status === "analise" || x.status === "paga"));
  return outra ? "outro pagamento do PayPal já está em andamento" : null;
}

const mudar = (id: string, status: SituacaoPaypal) => exec("UPDATE sponsored_paypal SET status = ? WHERE id = ? AND status <> ?", [status, id, status]);

export type ResultadoPaypal = "pago" | "analise" | "recusado" | "nao_cobrado" | "estornado" | "aberto" | "desconhecido";

/**
 * Volta da pessoa, aviso, painel e varredura passam por aqui: consulta a ordem no PayPal, cobra se ela foi aprovada e aplica o
 * resultado. Idempotente. `revertido`: aviso ASSINADO de contestação perdida (a ordem não mostra isso).
 */
export async function processarPaypal(id: string, { revertido = false } = {}): Promise<ResultadoPaypal> {
  const c = await acharCobranca({ ordem: id });
  if (!c) return "desconhecido";
  const erro = (msg: string) => evento(c.pedido, "erro", { onde: "PayPal", id, msg });
  let r = await consultarOrdem(id);
  if (!r.ok) {
    if (r.status === 404) {
      // Ordem que venceu sem ninguém aprovar deixa de existir no PayPal.
      if (c.status === "criada") await encerrar(c);
      return "aberto";
    }
    throw new Error(r.erro);
  }
  if (r.data.status === "APPROVED") {
    const motivo = await impedimento(c);
    if (motivo) {
      await erro(`não cobrado: ${motivo}`);
      return "nao_cobrado";
    }
    const cap = await capturarOrdem(id);
    if (!cap.ok && cap.codigo === "INSTRUMENT_DECLINED") {
      await evento(c.pedido, "paypal_recusado", { id });
      return "recusado";
    }
    if (!cap.ok) await erro(cap.erro);
    r = await consultarOrdem(id);
    if (!r.ok) throw new Error(r.erro);
  }
  return aplicar(c, r.data, revertido);
}

async function aplicar(c: CobrancaPaypal, o: OrdemPaypal, revertido: boolean): Promise<ResultadoPaypal> {
  const un = o.purchase_units?.[0];
  const caps = un?.payments?.captures ?? [];
  const cap = caps.find((x) => x.status === "COMPLETED" || x.status === "PARTIALLY_REFUNDED") ?? caps.at(-1);
  if (!cap) return "aberto";
  const erro = async (msg: string) => {
    await evento(c.pedido, "erro", { onde: "PayPal", id: c.id, msg });
    return "desconhecido" as const;
  };
  if (un?.custom_id && un.custom_id !== (c.pagamento == null ? referencia(c.pedido) : referenciaProrrogacao(c.pedido, c.pagamento))) return erro("referência diferente");
  await exec("UPDATE sponsored_paypal SET capture_id = ? WHERE id = ?", [cap.id, c.id]);

  if (revertido || cap.status === "REFUNDED") {
    const mudou = await mudar(c.id, "estornada");
    if (!mudou.affected) return "estornado";
    await evento(c.pedido, "paypal_estornado", { id: c.id, contestacao: revertido });
    const p = await pedidoPorId(c.pedido);
    // Estorno de prorrogação ou destaque fica no histórico, como no Mercado Pago.
    if (c.pagamento == null && p && ["pago", "no_ar"].includes(p.status) && p.mpPaymentId === PREFIXO_PP + c.id) await retirar(c.pedido, "estorno");
    return "estornado";
  }
  // Depois de estornada, aviso atrasado não devolve ao ar.
  if (c.status === "estornada") return "estornado";
  if (cap.status === "PENDING") {
    if ((await mudar(c.id, "analise")).affected) await evento(c.pedido, "paypal_analise", { id: c.id });
    return "analise";
  }
  if (cap.status === "DECLINED" || cap.status === "FAILED") {
    if ((await mudar(c.id, "recusada")).affected) {
      await evento(c.pedido, "paypal_recusado", { id: c.id });
      if (c.pagamento != null) await cancelarPendente(c.pagamento);
    }
    return "recusado";
  }

  const valor = centavosDe(cap.amount);
  if (cap.amount?.currency_code !== c.moeda || valor !== c.valor) return erro(`valor diferente (pago ${cap.amount?.currency_code} ${cap.amount?.value}, esperado ${formatarMoeda(c.valor, c.moeda)})`);
  const quebra = cap.seller_receivable_breakdown;
  await exec("UPDATE sponsored_paypal SET fee_cents = ?, net_cents = ? WHERE id = ?", [centavosDe(quebra?.paypal_fee), centavosDe(quebra?.net_amount), c.id]);
  const p = await pedidoPorId(c.pedido);
  if (!p) return erro("pedido não encontrado");
  const res = await pagamentoAprovado(p, c.pagamento, { id: PREFIXO_PP + c.id, valor: c.preco, onde: "PayPal", texto: formatarMoeda(c.valor, c.moeda) });
  // Só depois de aplicar: se algo falhar no meio, a varredura tenta de novo.
  await mudar(c.id, "paga");
  // O link do Mercado Pago ainda estava aberto: fecha, para ninguém pagar de novo.
  if (c.pagamento == null && p.mpPreferenceId && /^(publicado|agendado|pago)/.test(res)) await cancelarOrder(p.mpPreferenceId);
  return "pago";
}

/** Ninguém aprovou a tempo: encerra a cobrança (e a compra avulsa que ela representava). */
async function encerrar(c: CobrancaPaypal) {
  await mudar(c.id, "expirada");
  if (c.pagamento != null) await cancelarPendente(c.pagamento);
}

/** Confere tudo o que está em aberto: de um pedido (painel) ou do site todo (varredura). */
export async function conferirPaypal(pedido?: number): Promise<ResultadoPaypal[]> {
  const rows = await query<Linha>(
    `SELECT * FROM sponsored_paypal WHERE status IN ('criada','analise') ${pedido ? "AND order_id = ?" : "AND created_at < UTC_TIMESTAMP() - INTERVAL 10 MINUTE"} ORDER BY updated_at LIMIT 10`,
    pedido ? [pedido] : [],
  );
  const res: ResultadoPaypal[] = [];
  for (const c of rows.map(ler)) {
    // Mexe no updated_at: a fila anda mesmo quando a ordem não mudou.
    await exec("UPDATE sponsored_paypal SET updated_at = UTC_TIMESTAMP() WHERE id = ?", [c.id]);
    const x = await processarPaypal(c.id).catch((e) => {
      console.error("[patrocinado] PayPal:", e);
      return "desconhecido" as const;
    });
    res.push(x);
    if (c.status === "criada" && (x === "aberto" || x === "recusado" || x === "nao_cobrado") && Date.now() - Date.parse(c.criadaEm) > 2 * 86400_000) await encerrar(c);
  }
  return res;
}

export async function paypalEmAnalise(pedido: number): Promise<boolean> {
  const [r] = await query<{ n: number }>("SELECT COUNT(*) AS n FROM sponsored_paypal WHERE order_id = ? AND payment_id IS NULL AND status = 'analise'", [pedido]);
  return Number(r?.n ?? 0) > 0;
}

/** Contestação aberta (aviso assinado): a matéria continua no ar até o PayPal decidir; o dono precisa responder no PayPal. */
export async function avisarContestacao(c: CobrancaPaypal, disputa: string) {
  await evento(c.pedido, "paypal_contestacao", { id: c.id, disputa });
  await sendMail({
    subject: `[Patrocinado] Contestação no PayPal: pedido #${c.pedido}`,
    text: `Quem pagou o pedido #${c.pedido} (${formatarMoeda(c.valor, c.moeda)}) abriu uma contestação no PayPal (${disputa}).
Responda na Central de Resoluções do PayPal. Se o PayPal devolver o dinheiro, a matéria sai do ar sozinha.

${absoluteUrl(`/admin/patrocinado/${c.pedido}`)}`,
  });
}
