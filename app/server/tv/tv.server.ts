// Otaku TV: vídeos das matérias (YouTube dentro do texto) e trailers da temporada (guardados com os animes).
// As aberturas e encerramentos (AnimeThemes) vêm direto do navegador: a API deles é lenta e às vezes cai.
import { SEASON_PT, currentSeason, genrePt, type StreamerKey } from "~/lib/anime";
import { filterByTitle, umPorMateria } from "~/lib/tv";
import { cached, clearCache } from "../cache.server";
import { VISIBLE, postUrl, type PostType } from "../content/posts.server";
import { hasDatabase, iso, json, query, tx } from "../db.server";

export type TvVideo = {
  id: string; // id do YouTube
  title: string;
  subtitle: string;
  badge: string;
  date: string | null;
  excerpt: string | null;
  postUrl: string | null;
  animeId: number | null;
  animeUrl: string | null;
  streamers?: StreamerKey[]; // só nos trailers
};

const YT = /(?:youtube(?:-nocookie)?\.com\/embed\/|youtu\.be\/|youtube\.com\/watch\?v=)([A-Za-z0-9_-]{11})/g;

/** Ids de vídeo do YouTube (sem repetir) que aparecem num texto HTML. */
export function youtubeIds(html: string): string[] {
  return [...new Set([...html.matchAll(YT)].map((m) => m[1]))];
}

/** Refaz post_videos a partir do texto de todas as matérias. */
export async function rebuildPostVideos() {
  const rows = await query<{ id: string; content_html: string }>("SELECT id, content_html FROM posts WHERE content_html LIKE '%youtu%' AND sponsor_order_id IS NULL");
  const pairs = rows.flatMap((r) => youtubeIds(r.content_html).map((v, ordem) => [v, r.id, ordem]));
  await tx(async (conn) => {
    await conn.query("DELETE FROM post_videos");
    for (let i = 0; i < pairs.length; i += 500) {
      const chunk = pairs.slice(i, i + 500);
      await conn.query(`INSERT IGNORE INTO post_videos (video_id, post_id, ordem) VALUES ${chunk.map(() => "(?, ?, ?)").join(", ")}`, chunk.flat());
    }
  });
  clearCache();
  return { materiasComVideo: new Set(pairs.map((p) => p[1])).size, videos: new Set(pairs.map((p) => p[0])).size };
}

/** Vídeo que ainda abre no YouTube. */
const NO_AR = (coluna: string) => `NOT EXISTS (SELECT 1 FROM videos_fora f WHERE f.video_id = ${coluna})`;

/** O vídeo saiu do YouTube (apagado ou privado)? A capa responde 404. `null`: não deu para saber. */
async function saiuDoYoutube(id: string): Promise<boolean | null> {
  try {
    const r = await fetch(`https://i.ytimg.com/vi/${id}/hqdefault.jpg`, { method: "HEAD", signal: AbortSignal.timeout(8000) });
    return r.ok ? false : r.status === 404 ? true : null;
  } catch {
    return null;
  }
}

/** Confere no YouTube os vídeos das matérias e os trailers da temporada e atualiza `videos_fora`. Sem resposta, fica como estava. */
export async function conferirVideos(saiu: (id: string) => Promise<boolean | null> = saiuDoYoutube) {
  const { season, year } = currentSeason();
  const rows = await query<{ id: string }>(
    `SELECT video_id AS id FROM post_videos
     UNION SELECT trailer_youtube FROM anime_catalog WHERE season = ? AND season_year = ? AND trailer_youtube IS NOT NULL`,
    [season, year],
  );
  const ids = rows.map((r) => r.id);
  const fora: string[] = [];
  const noAr: string[] = [];
  let i = 0;
  const um = async () => {
    while (i < ids.length) {
      const id = ids[i++];
      const r = await saiu(id);
      if (r !== null) (r ? fora : noAr).push(id);
    }
  };
  await Promise.all(Array.from({ length: 6 }, um));
  // Mais de um terço "fora" de uma vez é problema nosso ou do YouTube, não vídeo apagado: não mexe em nada.
  if (ids.length >= 10 && fora.length > ids.length / 3) return { conferidos: ids.length, fora: fora.length, ignorado: true };
  await tx(async (conn) => {
    if (noAr.length) await conn.query(`DELETE FROM videos_fora WHERE video_id IN (${noAr.map(() => "?").join(", ")})`, noAr);
    if (fora.length) await conn.query(`INSERT IGNORE INTO videos_fora (video_id) VALUES ${fora.map(() => "(?)").join(", ")}`, fora);
  });
  clearCache();
  return { conferidos: ids.length, fora: fora.length };
}

type PostVideoRow = { video_id: string; title: string; excerpt: string | null; post_type: PostType; slug: string; published_at: string; anilist_id: number | null };

const fromPost = (r: PostVideoRow): TvVideo => ({
  id: r.video_id,
  title: r.title,
  subtitle: r.post_type === "article" ? "Artigo" : "Notícia",
  badge: r.post_type === "article" ? "Artigo" : "Notícia",
  date: iso(r.published_at) ?? null,
  excerpt: r.excerpt,
  postUrl: postUrl(r.post_type, r.slug),
  animeId: r.anilist_id == null ? null : Number(r.anilist_id),
  animeUrl: r.anilist_id == null ? null : `/animes/${r.anilist_id}`,
});

const paginate = <T>(all: T[], page: number, perPage: number) => {
  const pages = Math.max(1, Math.ceil(all.length / perPage));
  const current = Math.min(Math.max(1, page), pages);
  return { items: all.slice((current - 1) * perPage, current * perPage), total: all.length, page: current, pages };
};

const likeOf = (q: string) => `%${q.replace(/[%_\\]/g, (c) => `\\${c}`)}%`;

/** Vídeos das matérias publicadas, do mais novo para o mais antigo (cada vídeo uma vez, na matéria mais recente). */
export async function listPostVideos(q: string, page: number, perPage = 24) {
  if (!hasDatabase()) return paginate<TvVideo>([], 1, perPage);
  const rows = await query<PostVideoRow>(
    `SELECT v.video_id, p.title, p.excerpt, p.post_type, p.slug, p.published_at, p.anilist_id
     FROM post_videos v JOIN posts p ON p.id = v.post_id WHERE ${VISIBLE} AND ${NO_AR("v.video_id")} AND p.sponsor_order_id IS NULL ${q ? "AND p.title LIKE ?" : ""}
     ORDER BY p.published_at DESC, v.ordem`,
    q ? [likeOf(q)] : [],
  );
  const seen = new Set<string>();
  const unique = rows.filter((r) => (seen.has(r.video_id) ? false : seen.add(r.video_id)));
  return paginate(unique.map(fromPost), page, perPage);
}


/** Matéria "de anime": tem anime ligado, é artigo ou está na categoria Animes e Mangás (mesma regra do site antigo). */
const IS_ANIME = `(p.anilist_id IS NOT NULL OR p.post_type = 'article' OR EXISTS (
  SELECT 1 FROM post_categories pc JOIN categories c ON c.id = pc.category_id WHERE pc.post_id = p.id AND c.slug = 'animes-e-mangas'))`;

const FIVE_MIN = 5 * 60_000;

/** Vídeos das matérias de anime (um por matéria, sem repetir vídeo), com busca pelo título. A lista fica em cache. */
export async function listAnimeVideos(q: string, page: number, perPage = 24) {
  if (!hasDatabase()) return paginate<TvVideo>([], 1, perPage);
  const all = await cached("tv:materias", FIVE_MIN, async () => {
    const rows = await query<PostVideoRow>(
      `SELECT v.video_id, p.title, p.excerpt, p.post_type, p.slug, p.published_at, p.anilist_id
       FROM post_videos v JOIN posts p ON p.id = v.post_id WHERE ${VISIBLE} AND ${NO_AR("v.video_id")} AND p.sponsor_order_id IS NULL AND ${IS_ANIME}
       ORDER BY p.published_at DESC, v.ordem`,
    );
    return umPorMateria(rows.map(fromPost));
  });
  return paginate(filterByTitle(all, q), page, perPage);
}

export type TvShelf = { slug: string; name: string; total: number; items: TvVideo[] };

const MINIMO_FILEIRA = 3;

/** Fileiras do fim da página: vídeos de matérias que não são de anime, por categoria (a com mais vídeos primeiro), um por matéria. */
export async function listShelves(perShelf = 12): Promise<TvShelf[]> {
  if (!hasDatabase()) return [];
  return cached(`tv:fileiras:${perShelf}`, FIVE_MIN, async () => {
    const rows = await query<PostVideoRow & { cat_slug: string; cat_name: string }>(
      `SELECT v.video_id, p.title, p.excerpt, p.post_type, p.slug, p.published_at, p.anilist_id, c.slug AS cat_slug, c.name AS cat_name
       FROM post_videos v JOIN posts p ON p.id = v.post_id
       JOIN post_categories pc ON pc.post_id = p.id JOIN categories c ON c.id = pc.category_id
       WHERE ${VISIBLE} AND ${NO_AR("v.video_id")} AND p.sponsor_order_id IS NULL AND NOT ${IS_ANIME} AND c.slug <> 'sem-categoria'
       ORDER BY p.published_at DESC, v.ordem`,
    );
    const byCat = new Map<string, TvShelf>();
    for (const r of rows) {
      const shelf = byCat.get(r.cat_slug) ?? { slug: r.cat_slug, name: r.cat_name, total: 0, items: [] };
      byCat.set(r.cat_slug, shelf);
      shelf.items.push({ ...fromPost(r), subtitle: r.cat_name, badge: r.cat_name });
    }
    return [...byCat.values()]
      .map((s) => {
        const items = umPorMateria(s.items);
        return { ...s, total: items.length, items: items.slice(0, perShelf) };
      })
      .filter((s) => s.total >= MINIMO_FILEIRA)
      .sort((a, b) => b.total - a.total);
  });
}

type TrailerRow = { anilist_id: number; title: string; trailer_youtube: string; genres: unknown; streamers: unknown };

/** Trailer com os gêneros na linha de baixo e onde assistir. */
const fromTrailer = (r: TrailerRow): TvVideo => ({
  id: r.trailer_youtube,
  title: r.title,
  subtitle: json<string[]>(r.genres, []).slice(0, 2).map(genrePt).join(", "),
  badge: "Trailer",
  date: null,
  excerpt: null,
  postUrl: null,
  animeId: Number(r.anilist_id),
  animeUrl: `/animes/${r.anilist_id}`,
  streamers: json<StreamerKey[]>(r.streamers, []),
});

/** Trailers dos animes da temporada atual, dos mais populares para os menos. */
export async function listTrailers(q: string, page: number, perPage = 24) {
  const season = currentSeason();
  const label = `${SEASON_PT[season.season]} ${season.year}`;
  if (!hasDatabase()) return { ...paginate<TvVideo>([], 1, perPage), label };
  const all = await cached(`tv:trailers:${season.season}:${season.year}`, 10 * 60_000, async () => {
    const rows = await query<TrailerRow>(
      `SELECT anilist_id, title, trailer_youtube, genres, streamers FROM anime_catalog
       WHERE season = ? AND season_year = ? AND is_adult = 0 AND trailer_youtube IS NOT NULL AND ${NO_AR("trailer_youtube")} ORDER BY popularity DESC`,
      [season.season, season.year],
    );
    return rows.map(fromTrailer);
  });
  return { ...paginate(filterByTitle(all, q), page, perPage), label };
}

/** Um vídeo pelo id do YouTube (link `/otaku-tv?v=...`): a matéria mais recente que o tem, ou o trailer de um anime. */
export async function findVideo(id: string): Promise<TvVideo | null> {
  if (!hasDatabase() || !/^[A-Za-z0-9_-]{11}$/.test(id)) return null;
  const [post] = await query<PostVideoRow>(
    `SELECT v.video_id, p.title, p.excerpt, p.post_type, p.slug, p.published_at, p.anilist_id
     FROM post_videos v JOIN posts p ON p.id = v.post_id WHERE v.video_id = ? AND ${VISIBLE} AND p.sponsor_order_id IS NULL ORDER BY p.published_at DESC LIMIT 1`,
    [id],
  );
  if (post) return fromPost(post);
  const [anime] = await query<TrailerRow>("SELECT anilist_id, title, trailer_youtube, genres, streamers FROM anime_catalog WHERE trailer_youtube = ? AND is_adult = 0 LIMIT 1", [id]);
  return anime ? fromTrailer(anime) : null;
}

/** Os vídeos mais recentes das matérias (um por matéria), para a página inicial. */
export async function latestTvVideos(limit = 5) {
  return umPorMateria((await listPostVideos("", 1, limit * 6)).items).slice(0, limit);
}
