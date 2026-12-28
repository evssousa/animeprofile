// PayPal: moedas e preço em dólar (sem servidor: a tela do cliente usa para mostrar os valores; quem cobra é o servidor).
import { formatarReais } from "./precos";

export type Moeda = "BRL" | "USD";
/** Como a pessoa paga prorrogação e destaques: Mercado Pago ou PayPal em uma das moedas. */
export type Meio = "mp" | Moeda;

export interface ConfigPaypal {
  /** Reais por dólar; null = ainda não informada (o PayPal em dólar não aparece). */
  cotacao: number | null;
  /** AAAA-MM-DD em que a cotação foi informada. */
  em: string | null;
  /** Tarifa do PayPal para venda internacional: porcentagem e parte fixa (centavos de dólar). */
  pct: number;
  fixo: number;
  /** Quanto o PayPal desconta ao converter dólar em real (%). */
  conversao: number;
}

/** Tabela pública do PayPal em 2026-12-28 (4,79% + 1,61% internacional + US$ 0,30; conversão 4,50%). O dono muda no painel. */
export const PAYPAL_PADRAO: ConfigPaypal = { cotacao: null, em: null, pct: 6.4, fixo: 30, conversao: 4.5 };

export const DIAS_COTACAO = 30;
export const cotacaoVelha = (c: ConfigPaypal, agora = Date.now()) => !c.em || agora - Date.parse(`${c.em}T12:00:00Z`) > DIAS_COTACAO * 86400_000;

/** Preço em reais → centavos de dólar que cobrem a tarifa e a conversão, arredondados para cima de 10 em 10. */
export function emDolar(centavos: number, c: ConfigPaypal): number | null {
  if (!c.cotacao) return null;
  const limpo = centavos / (c.cotacao * (1 - c.conversao / 100));
  return Math.ceil((limpo + c.fixo) / (1 - c.pct / 100) / 10 - 1e-9) * 10;
}

export const formatarMoeda = (centavos: number, moeda: Moeda) =>
  moeda === "BRL" ? formatarReais(centavos) : `US$ ${(centavos / 100).toFixed(2).replace(".", ",")}`;

/** O preço como aparece para quem escolheu esse meio. */
export function precoNoMeio(centavos: number, meio: Meio, c: ConfigPaypal | null) {
  const usd = meio === "USD" && c ? emDolar(centavos, c) : null;
  return usd == null ? formatarReais(centavos) : formatarMoeda(usd, "USD");
}
