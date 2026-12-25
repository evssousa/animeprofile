// Catálogo de figurinhas (só leitura): álbuns, figurinhas, destaque da semana, vitrine da home e importação.
import { RARITIES, type AlbumCard, type Rarity, type StickerData } from "~/lib/stickers";
import { hasDatabase, iso, query, tx } from "../db.server";
import { toSqlDate, upsert } from "../content/import-old.server";
import { lerConfig } from "../economia/config.server";

type AlbumRow = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  cover_url: string | null;
  anilist_id: number | null;
  sort_order: number;
  created_at: string | null;
  total: number;
  comum: number;
  raro: number;
  epico: number;
  lendario: number;
  inactive: number;
  first_thumb: string | null;
};

const ORDER_STICKERS = "s.sort_order IS NULL, s.sort_order, s.created_at, s.id";

function toAlbum(r: AlbumRow): AlbumCard {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    description: r.description,
    coverUrl: r.cover_url ?? r.first_thumb,
    anilistId: r.anilist_id == null ? null : Number(r.anilist_id),
    total: Number(r.total),
    byRarity: { comum: Number(r.comum), raro: Number(r.raro), epico: Number(r.epico), lendario: Number(r.lendario) },
    inactive: Number(r.inactive),
    createdAt: iso(r.created_at) ?? null,
    sortOrder: Number(r.sort_order),
  };
}

const ALBUM_SQL = `
  SELECT a.id, a.slug, a.name, a.description, a.cover_url, a.anilist_id, a.sort_order, a.created_at,
    COUNT(s.id) AS total,
    COALESCE(SUM(s.rarity = 'comum'), 0) AS comum, COALESCE(SUM(s.rarity = 'raro'), 0) AS raro,
    COALESCE(SUM(s.rarity = 'epico'), 0) AS epico, COALESCE(SUM(s.rarity = 'lendario'), 0) AS lendario,
    COALESCE(SUM(s.active = 0), 0) AS inactive,
    (SELECT COALESCE(s2.thumb_url, s2.image_url) FROM sticker_catalog s2 WHERE s2.album_id = a.id AND (s2.thumb_url IS NOT NULL OR s2.image_url IS NOT NULL)
       ORDER BY s2.sort_order IS NULL, s2.sort_order, s2.created_at, s2.id LIMIT 1) AS first_thumb
  FROM sticker_albums a LEFT JOIN sticker_catalog s ON s.album_id = a.id`;

/** Álbuns, na ordem do painel antigo (sort_order, depois os mais novos). Rascunho só aparece no painel. */
export async function listAlbums(comRascunhos = false): Promise<AlbumCard[]> {
  if (!hasDatabase()) return [];
  const rows = await query<AlbumRow>(`${ALBUM_SQL} ${comRascunhos ? "" : "WHERE a.draft = 0"} GROUP BY a.id ORDER BY a.sort_order, a.created_at DESC`);
  return rows.map(toAlbum);
}

export async function getAlbum(slug: string) {
  if (!hasDatabase()) return null;
  const [row] = await query<AlbumRow>(`${ALBUM_SQL} WHERE a.slug = ? AND a.draft = 0 GROUP BY a.id`, [slug]);
  if (!row) return null;
  const stickers = await query<{ id: string; name: string | null; rarity: Rarity; image_url: string | null; thumb_url: string | null; active: number }>(
    `SELECT s.id, s.name, s.rarity, s.image_url, s.thumb_url, s.active FROM sticker_catalog s WHERE s.album_id = ? ORDER BY ${ORDER_STICKERS}`,
    [row.id],
  );
  const items: StickerData[] = stickers.map((s, i) => ({
    id: s.id,
    number: i + 1,
    name: s.name,
    rarity: s.rarity,
    imageUrl: s.image_url,
    thumbUrl: s.thumb_url ?? s.image_url,
    active: Boolean(s.active),
  }));
  return { album: toAlbum(row), stickers: items };
}

/** Número (#) de cada figurinha no seu álbum, na mesma ordem da página do álbum. */
export async function numerosDasFigurinhas(ids: string[]): Promise<Map<string, number>> {
  const numeros = new Map<string, number>();
  if (!ids.length) return numeros;
  const linhas = await query<{ id: string; album_id: string }>(
    `SELECT s.id, s.album_id FROM sticker_catalog s WHERE s.album_id IN (SELECT album_id FROM sticker_catalog WHERE id IN (${ids.map(() => "?").join(",")})) ORDER BY ${ORDER_STICKERS}`,
    ids,
  );
  const porAlbum = new Map<string, number>();
  for (const l of linhas) {
    const n = (porAlbum.get(l.album_id) ?? 0) + 1;
    porAlbum.set(l.album_id, n);
    numeros.set(l.id, n);
  }
  return numeros;
}

// ------------------------------------------------------------------------------------- destaque da semana

/** Semana ISO no formato do site antigo ("2026-W46", sem zero à esquerda). */
export function isoWeekKey(d: Date): string {
  const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${date.getUTCFullYear()}-W${weekNo}`;
}

export function hashString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

const norm = (s: string | null | undefined) =>
  (s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/**
 * Álbum em destaque da semana: entre os álbuns cujo nome (3+ letras) está contido no título de algum anime em alta,
 * um por semana (hash da semana). Fica gravado; sem candidato grava album_id NULL.
 */
export async function weeklyFeaturedAlbum(now = new Date()) {
  if (!hasDatabase()) return null;
  const weekKey = isoWeekKey(now);
  let [row] = await query<{ album_id: string | null; discount_pct: number }>("SELECT album_id, discount_pct FROM weekly_featured_album WHERE week_key = ?", [weekKey]);
  if (!row) {
    const [albums, trending] = await Promise.all([
      query<{ id: string; name: string }>("SELECT a.id, a.name FROM sticker_albums a WHERE a.draft = 0 AND EXISTS (SELECT 1 FROM sticker_catalog s WHERE s.album_id = a.id) ORDER BY a.id"),
      query<{ title: string; title_english: string | null; title_native: string | null }>("SELECT title, title_english, title_native FROM anime_catalog WHERE trending_rank IS NOT NULL"),
    ]);
    const titles = trending.flatMap((t) => [norm(t.title), norm(t.title_english), norm(t.title_native)]).filter(Boolean);
    const candidates = albums.filter((a) => {
      const n = norm(a.name);
      return n.length >= 3 && titles.some((t) => t.includes(n));
    });
    const pick = candidates.length ? candidates[hashString(weekKey) % candidates.length] : null;
    const cfg = await lerConfig().catch(() => null);
    const min = cfg?.["destaque.desconto_min"] ?? 10;
    const max = Math.max(min, cfg?.["destaque.desconto_max"] ?? 50);
    const discount = pick ? min + (hashString(`${weekKey}:promo`) % (max - min + 1)) : 0;
    await query("INSERT IGNORE INTO weekly_featured_album (week_key, album_id, discount_pct) VALUES (?, ?, ?)", [weekKey, pick?.id ?? null, discount]);
    [row] = await query("SELECT album_id, discount_pct FROM weekly_featured_album WHERE week_key = ?", [weekKey]);
  }
  if (!row?.album_id) return null;
  const [album] = await query<AlbumRow>(`${ALBUM_SQL} WHERE a.id = ? GROUP BY a.id`, [row.album_id]);
  return album ? { album: toAlbum(album), discountPct: Number(row.discount_pct) } : null;
}

/** Para a ficha do anime: o álbum desse anime, se houver. */
export async function albumForAnime(anilistId: number) {
  if (!hasDatabase()) return null;
  const [row] = await query<AlbumRow>(`${ALBUM_SQL} WHERE a.anilist_id = ? AND a.draft = 0 GROUP BY a.id HAVING COUNT(s.id) > 0 LIMIT 1`, [anilistId]);
  if (!row) return null;
  const a = toAlbum(row);
  return { slug: a.slug, name: a.name, image: a.coverUrl, total: a.total };
}

/** Vitrine da home: contagens, álbum da semana, uma figurinha de cada raridade (escolhida pelo dia) e os álbuns. */
export async function collectionTeaser(now = new Date()) {
  type Vitrine = { name: string; album: string | null; image: string; rarity: Rarity };
  type AlbumMini = { slug: string; name: string; image: string | null; total: number };
  const empty = { albums: 0, stickers: 0, featured: null as { slug: string; name: string; image: string | null } | null, vitrine: [] as Vitrine[], albuns: [] as AlbumMini[] };
  if (!hasDatabase()) return empty;
  const [[counts], weekly, lista] = await Promise.all([
    query<{ albums: number; stickers: number }>("SELECT (SELECT COUNT(*) FROM sticker_albums WHERE draft = 0) AS albums, (SELECT COUNT(*) FROM sticker_catalog c WHERE NOT EXISTS (SELECT 1 FROM sticker_albums a WHERE a.id = c.album_id AND a.draft = 1)) AS stickers"),
    weeklyFeaturedAlbum(now),
    listAlbums(),
  ]);
  if (!Number(counts?.stickers)) return empty;
  const day = now.toISOString().slice(0, 10);
  const vitrine: Vitrine[] = [];
  for (const rarity of RARITIES) {
    const rows = await query<{ name: string | null; album: string | null; image: string }>(
      "SELECT c.name, a.name AS album, COALESCE(c.thumb_url, c.image_url) AS image FROM sticker_catalog c LEFT JOIN sticker_albums a ON a.id = c.album_id WHERE c.rarity = ? AND c.active = 1 AND (c.thumb_url IS NOT NULL OR c.image_url IS NOT NULL) ORDER BY c.id",
      [rarity],
    );
    const r = rows.length ? rows[hashString(`${day}:${rarity}`) % rows.length] : null;
    if (r) vitrine.push({ name: r.name ?? "", album: r.album, image: r.image, rarity });
  }
  let featured = weekly ? { slug: weekly.album.slug, name: weekly.album.name, image: weekly.album.coverUrl } : null;
  if (!featured && lista[0]) featured = { slug: lista[0].slug, name: lista[0].name, image: lista[0].coverUrl };
  // Álbum da semana primeiro; depois os outros na ordem do painel.
  const albuns = [...lista].sort((a, b) => Number(b.slug === featured?.slug) - Number(a.slug === featured?.slug)).slice(0, 6).map((a) => ({ slug: a.slug, name: a.name, image: a.coverUrl, total: a.total }));
  return { albums: Number(counts.albums), stickers: Number(counts.stickers), featured, vitrine, albuns };
}

export async function albumsForSitemap() {
  if (!hasDatabase()) return [];
  return query<{ slug: string; updated_at: string | null }>(
    "SELECT a.slug, a.updated_at FROM sticker_albums a WHERE a.draft = 0 AND EXISTS (SELECT 1 FROM sticker_catalog s WHERE s.album_id = a.id) ORDER BY a.slug",
  );
}

// --------------------------------------------------------------------------------------------- importação

export type OldStickerSnapshot = {
  sticker_albums?: { id: string; slug: string; name: string; description: string | null; cover_url: string | null; anilist_id: number | null; sort_order: number | null; available_from: string | null; available_until: string | null; created_at: string; updated_at: string }[];
  sticker_catalog?: { id: string; album_id: string | null; name: string | null; rarity: string; xp: number | null; image_url: string | null; thumb_url?: string | null; image_width?: number | null; image_height?: number | null; active?: boolean | null; sort_order: number | null; created_at: string; updated_at: string }[];
  weekly_featured_album?: { week_key: string; album_id: string | null; discount_pct: number | null; computed_at: string | null }[];
};

export async function importStickers(s: OldStickerSnapshot) {
  const skipped: string[] = [];
  const foraDoAntigo: string[] = [];
  const albums = (s.sticker_albums ?? []).map((a) => ({
    id: a.id,
    slug: a.slug,
    name: a.name.slice(0, 120),
    description: a.description,
    cover_url: a.cover_url,
    anilist_id: a.anilist_id,
    sort_order: a.sort_order ?? 0,
    available_from: toSqlDate(a.available_from),
    available_until: toSqlDate(a.available_until),
    created_at: toSqlDate(a.created_at),
    updated_at: toSqlDate(a.updated_at),
  }));
  const albumIds = new Set(albums.map((a) => a.id));
  const stickers: Record<string, unknown>[] = [];
  for (const c of s.sticker_catalog ?? []) {
    if (!(RARITIES as readonly string[]).includes(c.rarity)) {
      skipped.push(`${c.id}: raridade ${c.rarity}`);
      continue;
    }
    stickers.push({
      id: c.id,
      album_id: c.album_id && albumIds.has(c.album_id) ? c.album_id : null,
      name: c.name?.slice(0, 160) ?? null,
      rarity: c.rarity,
      xp: c.xp ?? 0,
      image_url: c.image_url,
      thumb_url: c.thumb_url ?? null,
      image_width: c.image_width ?? null,
      image_height: c.image_height ?? null,
      active: c.active === false ? 0 : 1,
      sort_order: c.sort_order,
      created_at: toSqlDate(c.created_at),
      updated_at: toSqlDate(c.updated_at),
    });
  }
  const stickerIds = new Set(stickers.map((x) => x.id as string));
  const weeks = (s.weekly_featured_album ?? []).map((w) => ({ week_key: w.week_key, album_id: w.album_id && albumIds.has(w.album_id) ? w.album_id : null, discount_pct: w.discount_pct ?? 0, computed_at: toSqlDate(w.computed_at) ?? toSqlDate(new Date().toISOString()) }));

  await tx(async (conn) => {
    await upsert(conn, "sticker_albums", albums, ["id"]);
    await upsert(conn, "sticker_catalog", stickers, ["id"]);
    await upsert(conn, "weekly_featured_album", weeks, ["week_key"]);
    // O que saiu do site antigo sai daqui, MAS nunca uma figurinha que alguém tem (user_stickers) nem um álbum que ainda tem figurinha:
    // essas ficam e só são listadas como "fora do antigo".
    for (const [table, keep] of [["sticker_catalog", stickerIds], ["sticker_albums", albumIds]] as const) {
      const [existing] = await conn.query<import("mysql2/promise").RowDataPacket[]>(`SELECT id FROM ${table}`);
      let gone = existing.map((r) => r.id as string).filter((id) => !keep.has(id));
      if (gone.length) {
        const protegidos = new Set<string>();
        for (let i = 0; i < gone.length; i += 500) {
          const lote = gone.slice(i, i + 500);
          const [rows] = await conn.query<import("mysql2/promise").RowDataPacket[]>(
            table === "sticker_catalog"
              ? "SELECT DISTINCT sticker_id AS id FROM user_stickers WHERE sticker_id IN (?)"
              : "SELECT DISTINCT album_id AS id FROM sticker_catalog WHERE album_id IN (?)",
            [lote],
          );
          for (const r of rows) protegidos.add(r.id as string);
        }
        // um álbum também fica se alguma figurinha protegida pertence a ele
        if (table === "sticker_albums") {
          const [rows] = await conn.query<import("mysql2/promise").RowDataPacket[]>("SELECT DISTINCT album_id AS id FROM sticker_catalog WHERE album_id IS NOT NULL");
          for (const r of rows) protegidos.add(r.id as string);
        }
        for (const id of gone) if (protegidos.has(id)) foraDoAntigo.push(`${table}:${id}`);
        gone = gone.filter((id) => !protegidos.has(id));
      }
      for (let i = 0; i < gone.length; i += 500) await conn.query(`DELETE FROM ${table} WHERE id IN (?)`, [gone.slice(i, i + 500)]);
    }
  });
  return { albuns: albums.length, figurinhas: stickers.length, semImagem: stickers.filter((x) => !x.image_url).length, pulados: skipped.slice(0, 10), foraDoAntigo: foraDoAntigo.slice(0, 20) };
}

// ------------------------------------------------------------------------------------- poder da coleção

/** Poder de uma figurinha única (regra do site antigo, `sticker_power_value`): raridade × 2^(estrelas−1); sem estrela vale ×1. Usa `c.rarity` e `us.stars`. */
export const PODER_SQL = "(CASE c.rarity WHEN 'comum' THEN 10 WHEN 'raro' THEN 50 WHEN 'epico' THEN 250 WHEN 'lendario' THEN 1000 ELSE 0 END) * (CASE us.stars WHEN 2 THEN 2 WHEN 3 THEN 4 WHEN 4 THEN 8 WHEN 5 THEN 16 ELSE 1 END)";

export type LinhaRanking = { username: string; nome: string; avatar: string | null; poder: number };

/** Ranking de Poder da Coleção (público, como no antigo): só perfis com @ e sem banimento em vigor. */
export async function rankingPoder(limite = 5): Promise<LinhaRanking[]> {
  if (!hasDatabase()) return [];
  const rows = await query<{ username: string; display_name: string | null; avatar_url: string | null; poder: number }>(
    `SELECT p.username, p.display_name, p.avatar_url, SUM(${PODER_SQL}) AS poder
       FROM user_stickers us
       JOIN sticker_catalog c ON c.id = us.sticker_id
       JOIN profiles p ON p.id = us.user_id
      WHERE us.count > 0 AND p.username IS NOT NULL AND (p.banned_until IS NULL OR p.banned_until < UTC_TIMESTAMP(3))
      GROUP BY us.user_id, p.username, p.display_name, p.avatar_url
      ORDER BY poder DESC
      LIMIT ?`,
    [Math.max(1, Math.min(limite, 20))],
  );
  return rows.map((r) => ({ username: r.username, nome: r.display_name || r.username, avatar: r.avatar_url, poder: Number(r.poder) }));
}
