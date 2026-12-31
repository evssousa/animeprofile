// Conquistas no perfil público: o que aparece, em que ordem e o gosto em animes. docs/plano-coluna-perfil.md.
import type { SistemaId } from "~/lib/sistemas";
import type { Rarity } from "~/lib/stickers";

export const MAX_CONQUISTAS = 4;

/**
 * Não aparecem no perfil de ninguém: as que contam saldo ou gasto (AP Coins, Rubis e vendas não são públicos) e as de coisas do site
 * antigo que não existem aqui (clãs, concurso de quartos, regar plantas, carinho em pets, ajudar quartos, conjuntos do quarto).
 * As secretas também ficam fora (`is_secret`), pela consulta.
 */
export const TIPOS_OCULTOS = [
  "total_coins_earned", "rubis_spent", "market_volume", "market_sales",
  "joined_clan", "clan_loyalty_days", "room_contest_wins", "room_plants_watered", "room_pets_patted", "room_helps_given", "room_sets_completed",
] as const;

/** Sistema de cada conquista (`requirement_type`): desligado em /admin/sistemas, ela some; ligado de novo, volta. */
const SISTEMA_DO_TIPO: Record<string, SistemaId> = {
  animes_favorited: "animes-listas",
  comments_made: "comentarios",
  collection_power: "figurinhas",
  event_feed_poster_legacy: "feed",
  event_recruitment_v1: "indicacoes",
  followers_count: "amigos",
  streak_days: "checkin",
  "event:ano_novo_otaku": "checkin",
  "event:golden_week": "checkin",
  "event:halloween_otaku": "checkin",
  "event:reveillon_otaku": "checkin",
  "event:dia_amigo_anime": "amigos",
  "event:dia_anime_br": "amigos",
  "event:dia_herois_anime": "animes-listas",
  "event:dia_maes_otaku": "comentarios",
  "event:festa_junina_otaku": "quiz",
  "event:natal_anime": "quarto",
  "event:valentines_otaku": "quarto",
  "event:white_day_anime": "figurinhas",
};
/** `null` = não depende de nenhum sistema (ler notícias, nível, cadastro). */
export function sistemaDaConquista(tipo: string | null): SistemaId | null {
  if (!tipo) return null;
  if (tipo.startsWith("blog_")) return "blog";
  if (tipo.startsWith("room_")) return "quarto";
  if (tipo.startsWith("sticker")) return "figurinhas";
  return SISTEMA_DO_TIPO[tipo] ?? null;
}

export type ConquistaPerfil = { id: string; nome: string; texto: string; raridade: Rarity; icone: string | null; imagem: string | null; /** O sistema dela; desligado, a conquista não aparece. */ sistema: SistemaId | null };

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
