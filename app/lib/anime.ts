// Rótulos e regras de animes que valem no servidor e no navegador (traduções do AniList, streamings, temporada).

export type Season = "WINTER" | "SPRING" | "SUMMER" | "FALL";

/** Temporada atual, pelo calendário de animes (jan–mar inverno, abr–jun primavera, jul–set verão, out–dez outono). */
export function currentSeason(now = new Date()): { season: Season; year: number } {
  const m = now.getUTCMonth() + 1;
  const year = now.getUTCFullYear();
  if (m <= 3) return { season: "WINTER", year };
  if (m <= 6) return { season: "SPRING", year };
  if (m <= 9) return { season: "SUMMER", year };
  return { season: "FALL", year };
}

export const SEASON_PT: Record<string, string> = { WINTER: "Inverno", SPRING: "Primavera", SUMMER: "Verão", FALL: "Outono" };

export const FORMAT_PT: Record<string, string> = {
  TV: "TV",
  TV_SHORT: "TV curta",
  MOVIE: "Filme",
  SPECIAL: "Especial",
  OVA: "OVA",
  ONA: "ONA",
  MUSIC: "Música",
};

export const STATUS_PT: Record<string, string> = {
  RELEASING: "Em lançamento",
  FINISHED: "Finalizado",
  NOT_YET_RELEASED: "Ainda não estreou",
  CANCELLED: "Cancelado",
  HIATUS: "Em hiato",
};

const GENRES_PT: Record<string, string> = {
  Action: "Ação",
  Adventure: "Aventura",
  Comedy: "Comédia",
  Drama: "Drama",
  Ecchi: "Ecchi",
  Fantasy: "Fantasia",
  Horror: "Terror",
  "Mahou Shoujo": "Garota mágica",
  Mecha: "Mecha",
  Music: "Música",
  Mystery: "Mistério",
  Psychological: "Psicológico",
  Romance: "Romance",
  "Sci-Fi": "Ficção científica",
  "Slice of Life": "Slice of life",
  Sports: "Esportes",
  Supernatural: "Sobrenatural",
  Thriller: "Suspense",
};
export const genrePt = (g: string) => GENRES_PT[g] ?? g;

/** "Ficção científica" → "ficcao-cientifica" (filtro ?genero= de /animes). */
export const generoSlug = (g: string) => genrePt(g).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-");
/** O gênero do AniList por trás do endereço; undefined se não existir. */
export const generoDoSlug = (slug: string) => Object.keys(GENRES_PT).find((g) => generoSlug(g) === slug);
export const generoUrl = (g: string) => `/animes?genero=${generoSlug(g)}`;

/** Streamings mostrados para o público brasileiro (mesma lista do site antigo). `texto`: cor que lê bem sobre a cor da marca. */
export type StreamerKey = "netflix" | "crunchyroll" | "disney" | "prime" | "hbo";
export const STREAMERS: Record<StreamerKey, { label: string; color: string; texto: string }> = {
  netflix: { label: "Netflix", color: "#e50914", texto: "#fff" },
  crunchyroll: { label: "Crunchyroll", color: "#f47521", texto: "#1c1414" },
  disney: { label: "Disney+", color: "#113ccf", texto: "#fff" },
  prime: { label: "Prime Video", color: "#00a8e1", texto: "#1c1414" },
  hbo: { label: "HBO Max", color: "#5822b4", texto: "#fff" },
};
const STREAMER_NEEDLES: [StreamerKey, string[]][] = [
  ["netflix", ["netflix"]],
  ["crunchyroll", ["crunchyroll"]],
  ["disney", ["disney"]],
  ["prime", ["prime video", "amazon prime"]],
  ["hbo", ["hbo", "max"]],
];

/** Streamings (da lista acima) onde o anime está, pelos links externos do AniList. */
export function streamersFrom(links: { site: string | null; type: string | null }[] | null | undefined): StreamerKey[] {
  const found = new Set<StreamerKey>();
  for (const l of links ?? []) {
    if (l.type && l.type !== "STREAMING") continue;
    const site = (l.site ?? "").toLowerCase();
    for (const [key, needles] of STREAMER_NEEDLES) if (needles.some((n) => site.includes(n))) found.add(key);
  }
  return [...found];
}

/** Descrição do AniList em texto: quebras de linha mantidas, tags e marcações tiradas. */
export function cleanDescription(d: string | null | undefined): string {
  if (!d) return "";
  return d
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/?p[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/\[([^\]]+)\]\(https?:\/\/anilist\.co\/[^)]*\)/gi, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export const animeUrl = (id: number) => `/animes/${id}`;

const timeFmt = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });
const dayKeyFmt = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: "America/Sao_Paulo" });
const dayLabelFmt = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Sao_Paulo" });

/** "14:30" no horário de Brasília. */
export const airTime = (iso: string) => timeFmt.format(new Date(iso));
/** "2026-11-14": o dia em Brasília (para agrupar o calendário). */
export const brDay = (d: Date | string) => dayKeyFmt.format(new Date(d));
/** "sexta-feira, 14 de novembro". */
export const brDayLabel = (d: Date | string) => dayLabelFmt.format(new Date(d));

/** Quantos dias de calendário (em Brasília) faltam: 0 hoje, 1 amanhã; negativo se já passou. */
export const diasAte = (iso: string, agora: number) => Math.round((Date.parse(`${brDay(iso)}T00:00:00Z`) - Date.parse(`${brDay(new Date(agora))}T00:00:00Z`)) / 86400_000);

/** "hoje, às 23:30", "amanhã, às 11:16" ou "domingo, 3 de janeiro, às 11:16". */
export function quandoSai(iso: string, agora: number) {
  const d = diasAte(iso, agora);
  return `${d === 0 ? "hoje" : d === 1 ? "amanhã" : brDayLabel(iso)}, às ${airTime(iso)}`;
}

/** Uma linha sobre o anime: "TV, desde 1999, Toei Animation" ou "TV, 26 episódios, 2019, ufotable". */
export function resumoAnime(a: { format: string | null; status: string | null; episodes: number | null; startDate: string | null; seasonYear: number | null; studios: string[] }) {
  const ano = a.startDate?.slice(0, 4) ?? a.seasonYear;
  const eps = a.episodes && a.episodes > 1 ? `${a.episodes} episódios` : null;
  return [a.format && (FORMAT_PT[a.format] ?? a.format), a.status === "RELEASING" ? ano && `desde ${ano}` : eps, a.status === "RELEASING" ? null : ano, a.studios[0]].filter(Boolean).join(", ");
}

/** Vários episódios do mesmo anime no mesmo horário (temporada lançada de uma vez) viram um cartão só, "Ep. 1 a 12". */
export function juntarEpisodios<T extends { anime: { id: number | string }; episode: number; airingAt: string; ate?: number }>(itens: T[]): T[] {
  const porLancamento = new Map<string, T>();
  for (const it of itens) {
    const k = `${it.anime.id}|${it.airingAt}`;
    const ja = porLancamento.get(k);
    if (!ja) porLancamento.set(k, { ...it });
    else {
      ja.ate = Math.max(ja.ate ?? ja.episode, it.episode);
      ja.episode = Math.min(ja.episode, it.episode);
    }
  }
  return [...porLancamento.values()];
}

/** Teto de animes favoritos por conta (botão Favoritar e editor do perfil, docs/plano-animes-favoritos-seguir.md). */
export const MAX_FAVORITOS = 100;

/** Texto e endereço do aviso de episódio (também dos avisos do site antigo, gravados só com o tipo). */
export function avisoEpisodio(type: string): { mensagem: string; link: string } | null {
  const m = /^anime_release:(\d+):(\d+):(.*)$/s.exec(type);
  if (!m) return null;
  const titulo = m[3].trim() || "um anime que você segue";
  return { mensagem: `Saiu o episódio ${m[2]} de ${titulo}.`, link: `/animes/${m[1]}` };
}
