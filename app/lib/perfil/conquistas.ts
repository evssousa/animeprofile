// Conquistas no perfil público: o que aparece, em que ordem e o gosto em animes. docs/plano-coluna-perfil.md.
import type { Rarity } from "~/lib/stickers";

export const MAX_CONQUISTAS = 4;

/**
 * Não aparecem no perfil de ninguém: as que contam saldo ou gasto (AP Coins, Rubis e vendas não são públicos) e as de clã, que
 * não existe mais. As secretas também ficam fora (`is_secret`), pela consulta.
 */
export const TIPOS_OCULTOS = ["total_coins_earned", "rubis_spent", "market_volume", "market_sales", "joined_clan", "clan_loyalty_days"] as const;

export type ConquistaPerfil = { id: string; nome: string; texto: string; raridade: Rarity; icone: string | null; imagem: string | null };

const PESO: Record<Rarity, number> = { lendario: 0, epico: 1, raro: 2, comum: 3 };

/** As escolhidas pelo dono na frente (na ordem dele) e depois as mais raras; na mesma raridade, a ordem em que vieram. */
export function ordenarConquistas(todas: ConquistaPerfil[], fixadas: string[]): ConquistaPerfil[] {
  const frente = fixadas.flatMap((id) => todas.find((c) => c.id === id) ?? []);
  const resto = todas.filter((c) => !fixadas.includes(c.id)).map((c, i) => ({ c, i }));
  return [...frente, ...resto.sort((a, b) => PESO[a.c.raridade] - PESO[b.c.raridade] || a.i - b.i).map((x) => x.c)];
}

export type Gosto = { total: number; generos: { nome: string; vezes: number }[] };
const MINIMO = 3;

/** Os 3 gêneros mais presentes nos favoritos. Com menos de 3 animes ainda não dá para falar em gosto. */
export function gostoEmAnimes(generosPorAnime: string[][]): Gosto | null {
  const com = generosPorAnime.filter((g) => g.length);
  if (com.length < MINIMO) return null;
  const vezes = new Map<string, number>();
  for (const g of com) for (const nome of new Set(g)) vezes.set(nome, (vezes.get(nome) ?? 0) + 1);
  const generos = [...vezes].map(([nome, n]) => ({ nome, vezes: n })).sort((a, b) => b.vezes - a.vezes || a.nome.localeCompare(b.nome, "pt-BR"));
  return { total: com.length, generos: generos.slice(0, 3) };
}
