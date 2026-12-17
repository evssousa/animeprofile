// Favoritar e seguir animes (docs/plano-animes-favoritos-seguir.md). Favorito aparece no perfil; seguir manda aviso no sino
// quando sai episódio novo. Título e capa vêm sempre do nosso catálogo, nunca do navegador.
import { randomUUID } from "node:crypto";
import { exec, iso, query } from "../db.server";
import { avisoEpisodio, MAX_FAVORITOS } from "~/lib/anime";
import { abertoParaConta } from "../missoes/catalogo.server";

export { MAX_FAVORITOS };
export const MAX_SEGUINDO = 300;

export type EstadoAnime = { favorito: boolean; seguindo: boolean };

export async function estadoAnime(userId: string, animeId: number): Promise<EstadoAnime> {
  const [r] = await query<{ f: number; s: number }>(
    "SELECT EXISTS(SELECT 1 FROM anime_favorites WHERE user_id = ? AND anime_id = ?) f, EXISTS(SELECT 1 FROM anime_follows WHERE user_id = ? AND anime_id = ?) s",
    [userId, animeId, userId, animeId],
  );
  return { favorito: Number(r?.f) === 1, seguindo: Number(r?.s) === 1 };
}

type DoCatalogo = { title: string; cover_url: string | null; format: string | null };

async function doCatalogo(animeId: number): Promise<DoCatalogo | null> {
  const [a] = await query<DoCatalogo>("SELECT title, cover_url, format FROM anime_catalog WHERE anilist_id = ? AND is_adult = 0", [animeId]);
  return a ?? null;
}

export type ResultadoLista = { ok: true; ligado: boolean } | { ok: false; erro: string };

export async function alternarFavorito(userId: string, animeId: number, ligar: boolean): Promise<ResultadoLista> {
  if (!ligar) {
    await exec("DELETE FROM anime_favorites WHERE user_id = ? AND anime_id = ?", [userId, animeId]);
    return { ok: true, ligado: false };
  }
  const a = await doCatalogo(animeId);
  if (!a) return { ok: false, erro: "Anime não encontrado." };
  const [n] = await query<{ n: number }>("SELECT COUNT(*) n FROM anime_favorites WHERE user_id = ?", [userId]);
  if (Number(n?.n) >= MAX_FAVORITOS) return { ok: false, erro: `Você já tem ${MAX_FAVORITOS} favoritos. Tire um para adicionar outro.` };
  // Entra no fim da lista (sem posição): o Top 5 continua sendo o que a pessoa escolheu no perfil.
  await exec("INSERT IGNORE INTO anime_favorites (user_id, anime_id, title, cover_image, format) VALUES (?,?,?,?,?)", [userId, animeId, a.title, a.cover_url, a.format]);
  return { ok: true, ligado: true };
}

export async function alternarSeguir(userId: string, animeId: number, ligar: boolean): Promise<ResultadoLista> {
  if (!ligar) {
    await exec("DELETE FROM anime_follows WHERE user_id = ? AND anime_id = ?", [userId, animeId]);
    return { ok: true, ligado: false };
  }
  const a = await doCatalogo(animeId);
  if (!a) return { ok: false, erro: "Anime não encontrado." };
  const [n] = await query<{ n: number }>("SELECT COUNT(*) n FROM anime_follows WHERE user_id = ?", [userId]);
  if (Number(n?.n) >= MAX_SEGUINDO) return { ok: false, erro: `Você já segue ${MAX_SEGUINDO} animes. Deixe de seguir um para seguir outro.` };
  await exec("INSERT IGNORE INTO anime_follows (id, user_id, anime_id, title, cover_image) VALUES (?,?,?,?,?)", [randomUUID(), userId, animeId, a.title, a.cover_url]);
  return { ok: true, ligado: true };
}

export type ItemLista = {
  id: number;
  titulo: string;
  capa: string | null;
  cor: string | null;
  url: string;
  /** Situação no AniList (RELEASING, FINISHED...), quando o anime está no catálogo. */
  status: string | null;
  proximo: { episodio: number; quando: string } | null;
};

type LinhaLista = { anime_id: number; title: string; cover_image: string | null; c_title: string | null; cover_url: string | null; cover_color: string | null; status: string | null; next_episode: number | null; next_airing_at: string | null };

function item(r: LinhaLista): ItemLista {
  const quando = r.next_airing_at ? iso(r.next_airing_at) : null;
  return {
    id: Number(r.anime_id),
    titulo: r.c_title ?? r.title,
    capa: r.cover_url ?? r.cover_image,
    cor: r.cover_color,
    url: `/animes/${r.anime_id}`,
    status: r.status,
    proximo: quando && r.next_episode != null ? { episodio: Number(r.next_episode), quando } : null,
  };
}

const COLS = "t.anime_id, t.title, t.cover_image, c.title c_title, c.cover_url, c.cover_color, c.status, c.next_episode, c.next_airing_at";

/** Favoritos na ordem do perfil (Top 5 primeiro, depois os mais novos). */
export async function listaFavoritos(userId: string): Promise<ItemLista[]> {
  const rows = await query<LinhaLista>(
    `SELECT ${COLS} FROM anime_favorites t LEFT JOIN anime_catalog c ON c.anilist_id = t.anime_id
      WHERE t.user_id = ? ORDER BY t.pinned_position IS NULL, t.pinned_position, t.created_at DESC LIMIT ${MAX_FAVORITOS}`,
    [userId],
  );
  return rows.map(item);
}

/** Seguindo: primeiro os que têm episódio marcado (o mais próximo antes), depois o resto pelo mais recente. */
export async function listaSeguindo(userId: string): Promise<ItemLista[]> {
  const rows = await query<LinhaLista>(
    `SELECT ${COLS} FROM anime_follows t LEFT JOIN anime_catalog c ON c.anilist_id = t.anime_id
      WHERE t.user_id = ? ORDER BY c.next_airing_at IS NULL, c.next_airing_at, t.created_at DESC LIMIT ${MAX_SEGUINDO}`,
    [userId],
  );
  return rows.map(item);
}

/** Janela para trás: episódio que saiu há mais que isso não avisa (evita aviso velho depois de uma pausa longa). */
const JANELA_HORAS = 12;

/**
 * Tarefa agendada: para cada episódio que já saiu (nas últimas 12 h) de um anime que alguém segue, reserva o envio
 * (notified_at) e avisa no sino quem segue e tem o sistema aberto. Se der erro antes de avisar, libera para a próxima rodada.
 */
export async function avisarEpisodios(agora = new Date()) {
  const ate = agora.toISOString().slice(0, 23).replace("T", " ");
  const desde = new Date(agora.getTime() - JANELA_HORAS * 3_600_000).toISOString().slice(0, 23).replace("T", " ");
  const eps = await query<{ anilist_id: number; episode: number; title: string }>(
    `SELECT a.anilist_id, a.episode, c.title FROM anime_airing a JOIN anime_catalog c ON c.anilist_id = a.anilist_id
      WHERE a.notified_at IS NULL AND a.airing_at <= ? AND a.airing_at > ? AND c.is_adult = 0
        AND EXISTS (SELECT 1 FROM anime_follows f WHERE f.anime_id = a.anilist_id)
      ORDER BY a.airing_at LIMIT 200`,
    [ate, desde],
  );
  let episodios = 0;
  let avisos = 0;
  for (const e of eps) {
    const reserva = await exec("UPDATE anime_airing SET notified_at = UTC_TIMESTAMP(3) WHERE anilist_id = ? AND episode = ? AND notified_at IS NULL", [e.anilist_id, e.episode]);
    if (reserva.affected !== 1) continue;
    try {
      const seguidores = await query<{ user_id: string }>(
        "SELECT f.user_id FROM anime_follows f JOIN users u ON u.id = f.user_id WHERE f.anime_id = ? AND u.status = 'ativo'",
        [e.anilist_id],
      );
      const titulo = e.title.replace(/\s+/g, " ").trim().slice(0, 200);
      const type = `anime_release:${e.anilist_id}:${e.episode}:${titulo}`.slice(0, 100);
      const { mensagem, link } = avisoEpisodio(`anime_release:${e.anilist_id}:${e.episode}:${titulo}`)!;
      for (const s of seguidores) {
        if (!(await abertoParaConta(s.user_id, "animes-listas"))) continue;
        await exec("INSERT INTO notifications (id, user_id, type, message, link) VALUES (?,?,?,?,?)", [randomUUID(), s.user_id, type, mensagem, link]);
        avisos++;
      }
      episodios++;
    } catch (err) {
      if (avisos === 0) await exec("UPDATE anime_airing SET notified_at = NULL WHERE anilist_id = ? AND episode = ?", [e.anilist_id, e.episode]);
      throw err;
    }
  }
  return { episodios, avisos };
}
