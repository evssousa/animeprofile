// Rubis em AP Coins (docs/plano-rubis-em-ap.md). Enquanto o sistema Premium estiver desligado, tudo o que custa ou paga Rubis
// passa a custar ou pagar AP, pela taxa do tipo (Custos). Nada no banco muda: religar o Premium devolve os preços em Rubis.
import type { Config } from "./config-chaves";

export type TaxaRubi = "pacotes" | "moldura" | "cor" | "emblema" | "outros";

/** Quantos AP valem `rubis` na taxa dada (a taxa mínima é 1). */
export const emAp = (rubis: number, taxa: TaxaRubi, cfg: Config) => Math.max(0, Math.round(rubis)) * Math.max(1, cfg[`rubi.ap_${taxa}`] ?? 1);

/** A taxa de cada tipo de item da Loja. */
export const taxaDoTipo = (tipo: string): TaxaRubi => (tipo === "moldura" || tipo === "cor" || tipo === "emblema" ? tipo : "outros");

/** Item da Loja em Rubis vira item em AP (preço e promoção convertidos); o resto passa igual. */
export function itemEmAp<T extends { tipo: string; preco: number; promo?: { preco: number; ate: string } | null; moeda: "coins" | "rubis" }>(i: T, cfg: Config): T {
  if (i.moeda !== "rubis") return i;
  const t = taxaDoTipo(i.tipo);
  return { ...i, moeda: "coins", preco: emAp(i.preco, t, cfg), promo: i.promo ? { ...i.promo, preco: emAp(i.promo.preco, t, cfg) } : i.promo };
}
