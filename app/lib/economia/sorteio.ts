// Sorteio de figurinhas sem banco (docs/plano-economia-etapa2.md): raridade por peso, fallback quando falta figurinha,
// figurinha do dia, preço com desconto e custo de evolução. `rng(max)` devolve um inteiro de 0 a max−1 (no servidor, crypto.randomInt).
import { createHash } from "node:crypto";
import type { Config } from "./config-chaves";

export type Raridade = "comum" | "raro" | "epico" | "lendario";
export type Rng = (max: number) => number;

export const ORDEM: Raridade[] = ["comum", "raro", "epico", "lendario"];

/** Se não houver figurinha ativa da raridade sorteada, tenta nesta ordem. */
export const ORDEM_FALLBACK: Record<Raridade, Raridade[]> = {
  lendario: ["lendario", "epico", "raro", "comum"],
  epico: ["epico", "raro", "comum", "lendario"],
  raro: ["raro", "comum", "epico", "lendario"],
  comum: ["comum", "raro", "epico", "lendario"],
};

export const pesosGerais = (cfg: Config): Record<Raridade, number> => ({ comum: cfg["sorteio.peso_comum"], raro: cfg["sorteio.peso_raro"], epico: cfg["sorteio.peso_epico"], lendario: cfg["sorteio.peso_lendario"] });
export const pesosRubiAlbum = (cfg: Config): Record<Raridade, number> => ({ comum: 0, raro: cfg["sorteio.rubi_album_raro"], epico: cfg["sorteio.rubi_album_epico"], lendario: cfg["sorteio.rubi_album_lendario"] });

/** Sorteia uma raridade pelos pesos; `minima` restringe a essa raridade ou melhor (para o "garantido" dos pacotes com Rubis). */
export function sortearRaridade(rng: Rng, pesos: Record<Raridade, number>, minima: Raridade = "comum"): Raridade {
  const candidatos = ORDEM.slice(ORDEM.indexOf(minima));
  const total = candidatos.reduce((s, r) => s + pesos[r], 0);
  if (total <= 0) return candidatos[candidatos.length - 1];
  let x = rng(total);
  for (const r of candidatos) {
    if (x < pesos[r]) return r;
    x -= pesos[r];
  }
  return candidatos[candidatos.length - 1];
}

/** A figurinha do dia: entre as épicas e lendárias ativas e com imagem, a de menor md5(id + dia). */
export function figurinhaDoDia(ids: string[], dia: string): string | null {
  if (ids.length === 0) return null;
  const h = (id: string) => createHash("md5").update(id + dia).digest("hex");
  return [...ids].sort((a, b) => (h(a) < h(b) ? -1 : 1))[0];
}

export const precoComDesconto = (preco: number, pct: number) => Math.max(1, Math.round((preco * (100 - pct)) / 100));

/** Fragmentos para ir de `estrelas` a `estrelas + 1` (null se já está em 5). */
export const custoEvolucao = (estrelas: number, cfg: Config): number | null => (estrelas >= 5 || estrelas < 0 ? null : cfg[`evolucao.custo_${estrelas + 1}`]);
