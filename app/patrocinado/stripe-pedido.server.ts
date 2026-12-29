// Stripe nos pedidos: abre a página de pagamento no clique e aplica o pagamento pela mesma regra do Mercado Pago (`pagamentoAprovado`).
// A Stripe cobra na hora em que a pessoa paga; por isso toda página aberta é fechada quando o pedido é pago por outro meio,
// cancelado ou quando se abre outra. Se mesmo assim entrar dinheiro a mais, a regra comum manda o e-mail de estorno.
import { absoluteUrl } from "~/lib/site";
import { exec, iso, query } from "./db";
import { cancelarOrder } from "./mercadopago.server";
import { evento, pedidoPorId } from "./pedidos.server";
import { formatarReais } from "./precos";
import { cancelarPendente } from "./prorrogacao.server";
import { conciliar, pagamentoAprovado, retirar } from "./publicar.server";
import { referencia, referenciaProrrogacao } from "./referencia";
import { sendMail } from "./site.server";
import { consultarDisputa, consultarSessao, criarSessao, expirarSessao, PREFIXO_ST, stripeConfigurada, type Sessao } from "./stripe.server";
import type { Pedido } from "./tipos";

export interface CobrancaStripe {
  id: string;
  pedido: number;
  pagamento: number | null;
  valor: number;
  status: "aberta" | "paga" | "estornada" | "fechada";
  intent: string | null;
  liquido: number | null;
  criadaEm: string;
}

type Linha = Record<string, unknown>;
const num = (v: unknown) => (v == null ? null : Number(v));
const ler = (r: Linha): CobrancaStripe => ({
  id: String(r.id),
  pedido: Number(r.order_id),
  pagamento: num(r.payment_id),
  valor: Number(r.amount_cents),
  status: r.status as CobrancaStripe["status"],
  intent: (r.intent_id as string) ?? null,
  liquido: num(r.net_cents),
  criadaEm: iso(r.created_at as string)!,
});

export async function cobrancasStripe(pedido: number): Promise<CobrancaStripe[]> {
  return (await query<Linha>("SELECT * FROM sponsored_stripe WHERE order_id = ? ORDER BY created_at DESC, id LIMIT 50", [pedido])).map(ler);
}

/** Acha a cobrança pela sessão ou pelo pagamento (estorno e contestação só trazem o pagamento). */
export async function acharCobranca(o: { sessao?: string | null; intent?: string | null }): Promise<CobrancaStripe | null> {
  const [r] = o.sessao
    ? await query<Linha>("SELECT * FROM sponsored_stripe WHERE id = ?", [o.sessao])
    : o.intent
      ? await query<Linha>("SELECT * FROM sponsored_stripe WHERE intent_id = ? LIMIT 1", [o.intent])
      : [];
  return r ? ler(r) : null;
}

const refDe = (pedido: number, pagamento: number | null) => (pagamento == null ? referencia(pedido) : referenciaProrrogacao(pedido, pagamento));

/** Abre a página de pagamento e devolve o endereço. `pagamento` = prorrogação ou destaques. */
export async function abrirCobranca(p: Pedido, o: { pagamento: number | null; titulo: string; preco: number }): Promise<{ url: string } | { erro: string }> {
  const r = await criarSessao({ ref: refDe(p.id, o.pagamento), titulo: o.titulo, centavos: o.preco, email: p.contactEmail, token: p.token });
  if ("erro" in r) {
    await evento(p.id, "erro", { onde: "abrir Stripe", msg: r.erro });
    return { erro: "O pagamento com cartão internacional não respondeu. Tente de novo em alguns minutos ou escolha outra forma de pagamento." };
  }
  await exec("INSERT INTO sponsored_stripe (id, order_id, payment_id, amount_cents) VALUES (?, ?, ?, ?)", [r.id, p.id, o.pagamento, o.preco]);
  await evento(p.id, "stripe_aberta", { id: r.id, valor: formatarReais(o.preco) });
  return { url: r.url };
}

/** Cobrança da matéria aprovada. */
export async function iniciarStripe(p: Pedido): Promise<{ url: string } | { erro: string }> {
  // Pode ter acabado de pagar: pelo Mercado Pago ou em outra aba da Stripe.
  await conciliar(p.id).catch(() => undefined);
  await fecharAbertas(p.id, null);
  const atual = await pedidoPorId(p.id);
  if (atual?.status !== "aguardando_pagamento" || !atual.priceCents) return { erro: "Este pedido não está esperando pagamento. Recarregue a página." };
  return abrirCobranca(atual, { pagamento: null, titulo: `Matéria patrocinada, pedido ${p.id}`, preco: atual.priceCents });
}

/**
 * Fecha as páginas de pagamento abertas do pedido. `pagamento`: undefined = todas, null = só a da matéria, número = só a dessa compra.
 * `menos` = o pagamento que acabou de entrar. Se a Stripe recusar fechar é porque foi paga: aplica e devolve true.
 */
export async function fecharAbertas(pedido: number, pagamento?: number | null, menos?: string): Promise<boolean> {
  if (!stripeConfigurada()) return false;
  const abertas = (await cobrancasStripe(pedido)).filter(
    (c) => c.status === "aberta" && (pagamento === undefined || c.pagamento === pagamento) && (!menos || PREFIXO_ST + c.intent !== menos),
  );
  let paga = false;
  for (const c of abertas) {
    if (await expirarSessao(c.id)) await fechar(c);
    else if ((await processarStripe(c.id).catch((e) => console.error("[patrocinado] fechar Stripe:", e))) === "pago") paga = true;
  }
  return paga;
}

const mudar = (id: string, status: CobrancaStripe["status"]) => exec("UPDATE sponsored_stripe SET status = ? WHERE id = ? AND status <> ?", [status, id, status]);

async function fechar(c: CobrancaStripe) {
  await mudar(c.id, "fechada");
  if (c.pagamento != null) await cancelarPendente(c.pagamento);
}

export type ResultadoStripe = "pago" | "aberto" | "fechado" | "estornado" | "desconhecido";

/**
 * Volta da pessoa, aviso, painel e varredura passam por aqui: consulta a sessão na Stripe e aplica o que ela disser. Idempotente.
 * `perdida`: contestação que a Stripe já deu como perdida (a sessão não mostra isso).
 */
export async function processarStripe(id: string, { perdida = false } = {}): Promise<ResultadoStripe> {
  const c = await acharCobranca({ sessao: id });
  if (!c) return "desconhecido";
  const r = await consultarSessao(id);
  if (!r.ok) {
    // Sessão de outra chave (a de teste, depois de trocar pela de verdade): não existe mais para nós.
    if (r.status === 404) {
      if (c.status === "aberta") await fechar(c);
      return "fechado";
    }
    throw new Error(r.erro);
  }
  return aplicar(c, r.data, perdida);
}

async function aplicar(c: CobrancaStripe, s: Sessao, perdida: boolean): Promise<ResultadoStripe> {
  if (s.payment_status !== "paid" || !s.payment_intent) {
    if (s.status !== "expired") return "aberto";
    if (c.status === "aberta") await fechar(c);
    return "fechado";
  }
  const erro = async (msg: string) => {
    await evento(c.pedido, "erro", { onde: "Stripe", id: c.id, msg });
    return "desconhecido" as const;
  };
  if (s.client_reference_id !== refDe(c.pedido, c.pagamento)) return erro("referência diferente");
  const pagamento = s.payment_intent;
  const idPago = PREFIXO_ST + pagamento.id;
  await exec("UPDATE sponsored_stripe SET intent_id = ? WHERE id = ?", [pagamento.id, c.id]);

  if (perdida || pagamento.latest_charge?.refunded) {
    if (!(await mudar(c.id, "estornada")).affected) return "estornado";
    await evento(c.pedido, "stripe_estornada", { id: pagamento.id, contestacao: perdida });
    const p = await pedidoPorId(c.pedido);
    // Estorno de prorrogação ou destaque fica no histórico, como no Mercado Pago.
    if (c.pagamento == null && p && ["pago", "no_ar"].includes(p.status) && p.mpPaymentId === idPago) await retirar(c.pedido, "estorno");
    return "estornado";
  }
  // Depois de estornada, aviso atrasado não devolve ao ar.
  if (c.status === "estornada") return "estornado";

  if (s.currency !== "brl" || s.amount_total !== c.valor) return erro(`valor diferente (pago ${s.currency} ${s.amount_total}, esperado brl ${c.valor})`);
  const extrato = pagamento.latest_charge?.balance_transaction;
  if (extrato?.currency === "brl") await exec("UPDATE sponsored_stripe SET fee_cents = ?, net_cents = ? WHERE id = ?", [extrato.fee, Math.max(0, extrato.net), c.id]);
  const p = await pedidoPorId(c.pedido);
  if (!p) return erro("pedido não encontrado");
  const res = await pagamentoAprovado(p, c.pagamento, { id: idPago, valor: c.valor, onde: "Stripe", texto: formatarReais(c.valor) });
  // Só depois de aplicar: se algo falhar no meio, a varredura tenta de novo.
  await mudar(c.id, "paga");
  // O link do Mercado Pago ainda estava aberto: fecha, para ninguém pagar de novo.
  if (c.pagamento == null && p.mpPreferenceId && /^(publicado|agendado|pago)/.test(res)) await cancelarOrder(p.mpPreferenceId);
  return "pago";
}

/** Confere tudo o que está em aberto: de um pedido (painel) ou do site todo (varredura). */
export async function conferirStripe(pedido?: number): Promise<ResultadoStripe[]> {
  const rows = await query<Linha>(
    `SELECT * FROM sponsored_stripe WHERE status = 'aberta' ${pedido ? "AND order_id = ?" : "AND created_at < UTC_TIMESTAMP() - INTERVAL 10 MINUTE"} ORDER BY updated_at LIMIT 10`,
    pedido ? [pedido] : [],
  );
  const res: ResultadoStripe[] = [];
  for (const c of rows.map(ler)) {
    // Mexe no updated_at: a fila anda mesmo quando a sessão não mudou.
    await exec("UPDATE sponsored_stripe SET updated_at = UTC_TIMESTAMP() WHERE id = ?", [c.id]);
    res.push(
      await processarStripe(c.id).catch((e) => {
        console.error("[patrocinado] Stripe:", e);
        return "desconhecido" as const;
      }),
    );
  }
  return res;
}

/** Contestação: a matéria fica no ar até a Stripe decidir. Aberta, avisa o dono (uma vez); perdida, o dinheiro voltou e ela sai. */
export async function processarDisputa(id: string): Promise<string> {
  const r = await consultarDisputa(id);
  if (!r.ok) {
    if (r.status === 404) return "contestação não encontrada";
    throw new Error(r.erro);
  }
  const c = await acharCobranca({ intent: r.data.payment_intent });
  if (!c) return "não é deste site";
  if (r.data.status === "lost") return processarStripe(c.id, { perdida: true });
  if (!r.data.status.endsWith("needs_response")) return `contestação: ${r.data.status}`;
  const [ja] = await query("SELECT 1 AS n FROM sponsored_events WHERE order_id = ? AND kind = 'stripe_contestacao' AND CAST(detail AS CHAR) LIKE ? LIMIT 1", [c.pedido, `%${r.data.id}%`]);
  if (ja) return "contestação já avisada";
  await evento(c.pedido, "stripe_contestacao", { id: c.intent, contestacao: r.data.id });
  await sendMail({
    subject: `[Patrocinado] Contestação na Stripe: pedido #${c.pedido}`,
    text: `Quem pagou o pedido #${c.pedido} (${formatarReais(c.valor)}) contestou a cobrança no cartão (${r.data.id}).
Responda no painel da Stripe, em Pagamentos > Contestações, antes do prazo. Se a contestação for perdida, a matéria sai do ar sozinha.

${absoluteUrl(`/admin/patrocinado/${c.pedido}`)}`,
  });
  return "contestação avisada";
}
