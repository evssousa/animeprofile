// NÚCLEO (copiar igual para outro site)
// Memória de bloqueios no banco (`video_fontes_bloqueadas`, migrations 094 e 095). Ler nunca lança erro (sem banco = lista vazia).
import { exec, query } from "../db";
import { bloqueioDoVideo, videosBloqueadosDoAnime, type Bloqueia, type Bloqueio } from "./bloqueios";

export async function listarBloqueios(): Promise<Bloqueio[]> {
  const rows = await query<Record<string, unknown>>("SELECT id, youtube_id, canal, anime_id, bloqueia, motivo FROM video_fontes_bloqueadas ORDER BY id DESC").catch(() => []);
  return rows.map((r) => ({
    id: Number(r.id),
    youtubeId: (r.youtube_id as string | null) ?? null,
    canal: (r.canal as string | null) ?? null,
    animeId: r.anime_id == null ? null : Number(r.anime_id),
    bloqueia: r.bloqueia as Bloqueia,
    motivo: (r.motivo as string | null) ?? null,
  }));
}

/**
 * Registra um bloqueio (sem repetir: o mesmo vídeo, ou o mesmo canal sem vídeo, só ganha o tipo mais forte). `canal` junto de
 * `youtubeId` é só informação; para valer para o canal inteiro, registre sem `youtubeId`.
 */
export async function registrarBloqueio(b: { youtubeId?: string | null; canal?: string | null; animeId?: number | null; bloqueia: Bloqueia; motivo?: string; longoId?: number }): Promise<void> {
  if (!b.youtubeId && !b.canal) return;
  const [ja] = b.youtubeId
    ? await query<{ id: number; bloqueia: Bloqueia }>("SELECT id, bloqueia FROM video_fontes_bloqueadas WHERE youtube_id = ? LIMIT 1", [b.youtubeId])
    : await query<{ id: number; bloqueia: Bloqueia }>("SELECT id, bloqueia FROM video_fontes_bloqueadas WHERE youtube_id IS NULL AND canal = ? LIMIT 1", [b.canal]);
  if (ja) {
    const novo: Bloqueia = ja.bloqueia === b.bloqueia ? b.bloqueia : "tudo";
    await exec("UPDATE video_fontes_bloqueadas SET bloqueia = ?, anime_id = COALESCE(anime_id, ?) WHERE id = ?", [novo, b.animeId ?? null, ja.id]);
    return;
  }
  await exec("INSERT INTO video_fontes_bloqueadas (youtube_id, canal, anime_id, bloqueia, motivo, longo_id) VALUES (?, ?, ?, ?, ?, ?)", [
    b.youtubeId ?? null,
    b.canal?.slice(0, 120) ?? null,
    b.animeId ?? null,
    b.bloqueia,
    b.motivo?.slice(0, 200) ?? null,
    b.longoId ?? null,
  ]);
}

export async function removerBloqueio(id: number): Promise<void> {
  await exec("DELETE FROM video_fontes_bloqueadas WHERE id = ?", [id]);
}

/** Aviso por anime (índice do bloco → texto) para o cartão do item: o que a memória vai fazer na montagem. */
export async function avisosDeBloqueio(blocos: { appid?: number }[]): Promise<Record<number, string>> {
  const lista = await listarBloqueios();
  if (!lista.length) return {};
  const ids = [...new Set(blocos.map((b) => b.appid).filter((x): x is number => !!x))];
  const trailers = ids.length ? await query<{ anilist_id: number; trailer_youtube: string | null }>(`SELECT anilist_id, trailer_youtube FROM anime_catalog WHERE anilist_id IN (${ids.map(() => "?").join(",")})`, ids).catch(() => []) : [];
  const out: Record<number, string> = {};
  blocos.forEach((b, i) => {
    const n = videosBloqueadosDoAnime(lista, b.appid);
    const oficial = trailers.find((t) => t.anilist_id === b.appid)?.trailer_youtube;
    if (n >= 2) out[i] = `${n} vídeos deste anime já foram bloqueados no YouTube. Outro trailer dele deve ser bloqueado também: troque o anime, envie um vídeo seu ou cole o link de um vídeo que você sabe que passa.`;
    else if (oficial && bloqueioDoVideo(lista, { youtubeId: oficial }).imagem) out[i] = "O trailer oficial deste anime já foi bloqueado no YouTube. Na montagem entra outro vídeo, achado na busca (de um canal que nunca bloqueou).";
    else if (n === 1) out[i] = "Um vídeo deste anime já foi bloqueado no YouTube. A montagem evita esse vídeo; se outro for bloqueado, troque o anime.";
  });
  return out;
}
