// DO SITE: fonte de trailers e imagens do vídeo. No respawnou (de onde o módulo veio) a fonte é a Steam; aqui é o catálogo de
// animes do próprio site (anime_catalog, do AniList). Os nomes das funções ficaram os do núcleo para o resto ser igual:
// onde se lê `appid`, leia `anilist_id`. O trailer é o vídeo oficial do YouTube do anime, baixado com o yt-dlp.
import type { FichaAnime } from "~/video/longo/roteiro-longo";
import { existsSync } from "node:fs";
import { copyFile, mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { mediaDir } from "../../../server-paths.mjs";
import { MARCA } from "~/marca";
import { comandoTarjas, lerTarjas } from "../../../scripts/video/horizontal";
import { comandoMedirLufs, comandoPretos, lerLufs, lerPretos } from "../../../scripts/video/horizontal-tv";
import { candidatos, comandoCortes, lerCortes, lerDuracao } from "../../../scripts/video/videoclip";
import { query } from "../db";
import { caminhoFfmpeg, rodar } from "../gerador.server";
import { cacheValido } from "./steam";

export interface MateriaisSteam {
  /** anilist_id do anime. */
  appid: number;
  nome: string;
  /** Caminhos absolutos no disco. */
  trailer: string | null;
  imagens: string[];
  arte: string | null;
  credito: string;
  publishers: string[];
  /** Vídeo do YouTube do trailer e o canal dele (origem de uma reivindicação de direitos autorais). */
  youtubeId?: string;
  canal?: string;
  /** Trailer oficial do catálogo (id do YouTube), baixado ou não. */
  trailerYoutube?: string;
  /** Nomes do anime (principal e em inglês), para procurar outro vídeo. */
  nomes: string[];
  /** Ficha técnica (telas de informação do vídeo). */
  ficha: FichaAnime;
}

/** Análise do trailer guardada ao lado dele (cortes de cena e tarjas pretas): a 2ª montagem não refaz (~45 s por trailer no PC). */
export interface AnaliseTrailer {
  dur: number;
  pts: number[];
  tarjas: string | null;
  /** Tamanho do arquivo analisado (se o trailer mudar, a análise é refeita). */
  bytes: number;
  /** Estilo TV: o trailer tem faixa de áudio e quanto ela mede (LUFS integrado; null = não medido ou sem áudio). */
  temAudio?: boolean;
  lufs?: number | null;
  /** Trechos de tela preta ([início, fim] em s), para o estilo TV não cortar neles. */
  pretos?: [number, number][];
}

export const dirFontes = () => join(mediaDir(), "video", "fontes");

interface Anime {
  anilist_id: number;
  title: string;
  banner_url: string | null;
  cover_url: string | null;
  trailer_youtube: string | null;
  title_english?: string | null;
  format?: string | null;
  status?: string | null;
  episodes?: number | null;
  duration?: number | null;
  season?: string | null;
  season_year?: number | null;
  genres?: unknown;
  studios?: unknown;
  average_score?: number | null;
  streamers?: unknown;
}

async function animeDoCatalogo(id: number): Promise<Anime | null> {
  if (!Number.isInteger(id) || id <= 0) return null;
  const [a] = await query<Anime>("SELECT anilist_id, title, title_english, banner_url, cover_url, trailer_youtube, format, status, episodes, duration, season, season_year, genres, studios, average_score, streamers FROM anime_catalog WHERE anilist_id = ?", [id]).catch(() => [] as Anime[]);
  return a ?? null;
}

/** Arte larga do anime (banner) ou, sem ela, a capa em pé. */
const arteDe = (a: Anime) => a.banner_url ?? a.cover_url;

/** Imagem do anime no disco (banner ou capa): a do próprio site (/media) ou baixada uma vez por semana. */
async function baixarArte(a: Anime, url: string | null = arteDe(a), nome = "arte"): Promise<string | null> {
  if (!url) return null;
  if (url.startsWith("/media/")) {
    const abs = join(mediaDir(), url.slice("/media/".length));
    return existsSync(abs) ? abs : null;
  }
  if (!/^https:\/\//.test(url)) return null;
  const pasta = join(dirFontes(), `anime-${a.anilist_id}`);
  const ext = /\.(jpe?g|png|webp)$/i.test(new URL(url).pathname) ? extname(new URL(url).pathname).toLowerCase() : ".jpg";
  const destino = join(pasta, `${nome}${ext}`);
  try {
    if (existsSync(destino) && cacheValido((await stat(destino)).mtimeMs, Date.now())) return destino;
    const r = await fetch(url, { headers: { "User-Agent": `Mozilla/5.0 (${MARCA.video.userAgent})` }, signal: AbortSignal.timeout(30_000) });
    const b = r.ok ? Buffer.from(await r.arrayBuffer()) : null;
    if (!b || b.length < 1000 || b.length > 20 * 1024 * 1024) return null;
    await mkdir(pasta, { recursive: true });
    await writeFile(destino, b);
    return destino;
  } catch {
    return null;
  }
}

const lista = (x: unknown): string[] => {
  try {
    const v = typeof x === "string" ? JSON.parse(x) : x;
    return Array.isArray(v) ? v.map((y) => (typeof y === "string" ? y : String((y as { name?: string })?.name ?? ""))).filter(Boolean) : [];
  } catch {
    return [];
  }
};
const FORMATO: Record<string, string> = { TV: "SÉRIE", TV_SHORT: "SÉRIE CURTA", MOVIE: "FILME", OVA: "OVA", ONA: "WEB", SPECIAL: "ESPECIAL", MUSIC: "CLIPE" };
const SITUACAO: Record<string, string> = { RELEASING: "EM EXIBIÇÃO", FINISHED: "FINALIZADO", NOT_YET_RELEASED: "EM BREVE", HIATUS: "EM PAUSA", CANCELLED: "CANCELADO" };
const MES_TEMPORADA: Record<string, string> = { WINTER: "JAN", SPRING: "ABR", SUMMER: "JUL", FALL: "OUT" };
const ONDE: Record<string, string> = { netflix: "NETFLIX", crunchyroll: "CRUNCHYROLL", disney: "DISNEY+", prime: "PRIME VIDEO", hbo: "MAX" };
const GENERO: Record<string, string> = { Action: "Ação", Adventure: "Aventura", Comedy: "Comédia", Drama: "Drama", Ecchi: "Ecchi", Fantasy: "Fantasia", Horror: "Terror", "Mahou Shoujo": "Garota mágica", Mecha: "Mecha", Music: "Música", Mystery: "Mistério", Psychological: "Psicológico", Romance: "Romance", "Sci-Fi": "Ficção científica", "Slice of Life": "Cotidiano", Sports: "Esportes", Supernatural: "Sobrenatural", Thriller: "Suspense" };

/** Ficha técnica do anime a partir da linha do catálogo (só o que existe). */
export function fichaDoAnime(a: Anime, capa: string | null): FichaAnime {
  const g = lista(a.genres).map((x) => GENERO[x] ?? x).slice(0, 4);
  const estudio = lista(a.studios)[0];
  const onde = lista(a.streamers).map((k) => ONDE[k.toLowerCase()] ?? k.toUpperCase()).slice(0, 4);
  return {
    nome: a.title_english || a.title,
    ...(a.format ? { formato: FORMATO[a.format] ?? a.format } : {}),
    ...(a.episodes ? { episodios: a.episodes } : {}),
    ...(a.duration ? { minutos: a.duration } : {}),
    ...(a.season_year ? { ano: a.season_year, estreia: `${a.season ? `${MES_TEMPORADA[a.season] ?? ""} ` : ""}${a.season_year}`.trim() } : {}),
    ...(a.status ? { situacao: SITUACAO[a.status] ?? a.status } : {}),
    generos: g,
    ...(estudio ? { estudio } : {}),
    ...(a.average_score ? { nota: a.average_score } : {}),
    onde,
    ...(capa ? { capa } : {}),
  };
}

/** Trailer oficial e arte do anime (cache de 7 dias). null: anime fora do catálogo. Nunca lança erro. `baixar: false` = só o id do trailer. */
export async function materiaisSteam(id: number, baixar = true): Promise<MateriaisSteam | null> {
  const a = await animeDoCatalogo(id);
  if (!a) return null;
  const { videoDoYoutube } = await import("./video-materia.server");
  const arte = await baixarArte(a);
  // Item sem trailer (bloqueado no YouTube ou "só imagens"): o banner e a capa, para não ficar uma imagem só no item inteiro.
  const capa = a.cover_url ? (a.banner_url ? await baixarArte(a, a.cover_url, "capa") : arte) : null;
  const video = a.trailer_youtube && baixar ? await videoDoYoutube(a.trailer_youtube) : null;
  return {
    nomes: [a.title, a.title_english].filter((x): x is string => !!x),
    ficha: fichaDoAnime(a, capa),
    ...(a.trailer_youtube ? { trailerYoutube: a.trailer_youtube } : {}),
    appid: id,
    nome: a.title,
    trailer: video?.arquivo ?? null,
    imagens: [...new Set([arte, capa].filter((x): x is string => !!x))],
    arte,
    credito: video?.credito ?? "",
    publishers: video?.canal ? [video.canal] : [],
    ...(video ? { youtubeId: video.youtubeId, ...(video.canal ? { canal: video.canal } : {}) } : {}),
  };
}

/** Arte do anime para mostrar no painel (escolha da miniatura), sem baixar nada. */
export async function imagensSteamParaPainel(id: number): Promise<{ arte: string | null; imagens: string[] } | null> {
  const a = await animeDoCatalogo(id);
  const arte = a ? arteDe(a) : null;
  return a ? { arte, imagens: arte ? [arte] : [] } : null;
}

/** Trailer do anime copiado para `destino` (os arquivos do vídeo vertical não somem com a limpeza de 7 dias). Só há um por anime. */
export async function trailerSteam(id: number, _n: number, destino: string): Promise<{ filme: number; total: number; credito: string } | null> {
  const a = await animeDoCatalogo(id);
  if (!a?.trailer_youtube) return null;
  const { videoDoYoutube } = await import("./video-materia.server");
  const v = await videoDoYoutube(a.trailer_youtube);
  if (!v) return null;
  await copyFile(v.arquivo, destino);
  return { filme: 0, total: 1, credito: v.credito };
}

/** Anime pelo nome exato (título principal ou em inglês), só os que têm trailer. Com mais de um, o mais popular. */
export async function steamGame(nome: string): Promise<{ appId: number } | null> {
  const n = nome.replace(/\s*\((19|20)\d\d\)\s*$/, "").trim();
  if (n.length < 2) return null;
  const [a] = await query<{ anilist_id: number }>(
    "SELECT anilist_id FROM anime_catalog WHERE (title = ? OR title_english = ?) AND trailer_youtube IS NOT NULL ORDER BY popularity DESC LIMIT 1",
    [n, n],
  );
  return a ? { appId: a.anilist_id } : null;
}

/** Anime pelo nome exato (título principal ou em inglês), com ou sem trailer: para a ficha técnica do item. O mais popular. */
export async function animePorNome(nome: string): Promise<number | null> {
  const n = nome.replace(/\s*\((19|20)\d\d\)\s*$/, "").trim();
  if (n.length < 2) return null;
  const [a] = await query<{ anilist_id: number }>("SELECT anilist_id FROM anime_catalog WHERE title = ? OR title_english = ? ORDER BY popularity DESC LIMIT 1", [n, n]).catch(() => []);
  return a?.anilist_id ?? null;
}

/** Cortes de cena e tarjas do trailer, lidos de `<trailer>.analise.json` quando já existem para esse arquivo. */
export async function analisarTrailer(arquivo: string, dir: string): Promise<AnaliseTrailer> {
  const cache = `${arquivo}.analise.json`;
  const bytes = (await stat(arquivo)).size;
  const ff = await caminhoFfmpeg();
  /** Áudio do trailer (estilo TV): tem faixa? quantos LUFS? Medido uma vez e guardado junto. */
  const medirAudio = async (): Promise<Pick<AnaliseTrailer, "temAudio" | "lufs">> => {
    const saida = await rodar(ff, comandoMedirLufs(arquivo), dir).catch(() => "");
    const m = lerLufs(saida);
    return { temAudio: m !== null, lufs: m?.lufs ?? null };
  };
  const medirPretos = async (dur: number) => lerPretos(await rodar(ff, comandoPretos(arquivo), dir).catch(() => ""), dur);
  try {
    const a = JSON.parse(await readFile(cache, "utf8")) as AnaliseTrailer;
    if (a.bytes === bytes && a.dur > 0) {
      // Análise de antes do estilo TV: só falta medir o áudio e as telas pretas.
      if (a.temAudio === undefined || a.pretos === undefined) {
        if (a.temAudio === undefined) Object.assign(a, await medirAudio());
        a.pretos = await medirPretos(a.dur);
        await writeFile(cache, JSON.stringify(a)).catch(() => undefined);
      }
      return a;
    }
  } catch {
    /* sem análise guardada */
  }
  const info = await rodar(ff, comandoCortes(arquivo), dir).catch(() => "");
  const dur = lerDuracao(info);
  const tarjas = lerTarjas(await rodar(ff, comandoTarjas(arquivo, Math.max(0, dur * 0.4)), dir).catch(() => ""));
  const a: AnaliseTrailer = { dur, pts: candidatos(dur, lerCortes(info), 30), tarjas, bytes, ...(await medirAudio()), pretos: await medirPretos(dur) };
  if (dur > 0) await writeFile(cache, JSON.stringify(a)).catch(() => undefined);
  return a;
}

/** Anime ligado à matéria (posts.anilist_id), se ele tiver trailer no catálogo. */
export async function appidDoPost(postId: number): Promise<number | null> {
  const [r] = await query<{ id: number }>("SELECT a.anilist_id AS id FROM posts p JOIN anime_catalog a ON a.anilist_id = p.anilist_id WHERE p.num = ? AND a.trailer_youtube IS NOT NULL", [postId]);
  return r ? Number(r.id) : null;
}

/** Apaga as pastas de fonte com mais de 7 dias. Devolve quantas apagou. */
export async function limparFontes(): Promise<number> {
  let n = 0;
  try {
    for (const f of await readdir(dirFontes())) {
      const pasta = join(dirFontes(), f);
      const info = join(pasta, "info.json");
      const quando = (await stat(existsSync(info) ? info : pasta)).mtimeMs;
      if (cacheValido(quando, Date.now())) continue;
      await rm(pasta, { recursive: true, force: true });
      n++;
    }
  } catch {
    /* sem pasta de fontes */
  }
  return n;
}
