// Formas de pagamento do Anuncie: textos conforme o que está ligado no painel. Quem decide é meios.server.ts.
import { FRASE_FATURA, REDE } from "./config";

export type Meio = "mp" | "stripe";
/** mp = Pix e cartão pelo Mercado Pago; stripe = cartão, do Brasil ou de fora, pela Stripe. */
export type Meios = Record<Meio, boolean>;

/** Só a Stripe ligada. Sem nenhuma das duas, os textos seguem falando do Mercado Pago. */
export const soStripe = (m: Meios) => m.stripe && !m.mp;

/** "por ...", nos e-mails e textos prontos. */
export const nomesDosMeios = (m: Meios) => (soStripe(m) ? "cartão, do Brasil ou de fora" : m.stripe ? "Pix, cartão ou cartão internacional" : "Pix ou cartão");
/** O mais curto possível. */
export const meiosCurto = (m: Meios) => (soStripe(m) ? "cartão" : "Pix ou cartão");
/** Nas páginas, dizendo também por onde. */
export const meiosNaPagina = (m: Meios) => (soStripe(m) ? "cartão, do Brasil ou de fora, pela Stripe" : m.stripe ? "Pix ou cartão, inclusive de fora do Brasil" : "Pix ou cartão, pelo Mercado Pago");

const FATURA_STRIPE = `A cobrança aparece na fatura do cartão como ${REDE}.`;
/** Como a cobrança aparece para quem ainda vai pagar. */
export const fraseFatura = (m: Meios) => (soStripe(m) ? FATURA_STRIPE : FRASE_FATURA);
/** Como a cobrança aparece para quem já pagou ("st:" = Stripe). */
export const fraseFaturaPaga = (idPagamento: string | null) => (idPagamento?.startsWith("st:") ? FATURA_STRIPE : FRASE_FATURA);
