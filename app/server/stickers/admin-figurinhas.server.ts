// Painel Figurinhas: resumo, álbuns com alertas, figurinhas de um álbum e as duas edições permitidas (no sorteio, raridade/nome).
// Criar álbum e enviar figurinha: figurinhas-criar.server.ts.
import { RARITIES, type Rarity } from "~/lib/stickers";
import { exec, query, tx } from "../db.server";
import { listAlbums, weeklyFeaturedAlbum } from "./stickers.server";

export async function resumoFigurinhas() {
  const [t] = await query<{ albuns: number; figurinhas: number; fora: number; colecionadores: number }>(
    `SELECT (SELECT COUNT(*) FROM sticker_albums) albuns, (SELECT COUNT(*) FROM sticker_catalog) figurinhas,
            (SELECT COUNT(*) FROM sticker_catalog WHERE active = 0) fora, (SELECT COUNT(DISTINCT user_id) FROM user_stickers) colecionadores`,
  );
  const [p] = await query<{ pacotes: number; ap: number; rubis: number }>(
    "SELECT COUNT(*) pacotes, COALESCE(SUM(cost_ap), 0) ap, COALESCE(SUM(cost_rubis), 0) rubis FROM sticker_pulls WHERE created_at > UTC_TIMESTAMP(3) - INTERVAL 30 DAY",
  );
  const completaram = await query<{ album_id: string; n: number }>("SELECT album_id, COUNT(*) n FROM user_album_completions GROUP BY album_id");
  const semImagem = await query<{ album_id: string; n: number }>("SELECT album_id, COUNT(*) n FROM sticker_catalog WHERE image_url IS NULL GROUP BY album_id");
  const raras = await query<{ album_id: string; n: number }>("SELECT album_id, COUNT(*) n FROM sticker_catalog WHERE active = 1 AND rarity IN ('raro','epico','lendario') GROUP BY album_id");
  const mapa = (l: { album_id: string; n: number }[]) => new Map(l.map((x) => [x.album_id, Number(x.n)]));
  const comp = mapa(completaram);
  const sem = mapa(semImagem);
  const rar = mapa(raras);
  const rascunhos = new Set((await query<{ id: string }>("SELECT id FROM sticker_albums WHERE draft = 1")).map((a) => a.id));
  const albuns = (await listAlbums(true)).map((a) => {
    const rascunho = rascunhos.has(a.id);
    const alertas: string[] = [];
    if (a.total === 0) alertas.push("vazio");
    else {
      if (!rascunho && a.total - a.inactive === 0) alertas.push("nada no sorteio");
      else if (!rascunho && !rar.get(a.id)) alertas.push("sem rara no sorteio");
      if (sem.get(a.id)) alertas.push(`${sem.get(a.id)} sem imagem`);
    }
    if (!a.coverUrl) alertas.push("sem capa");
    return { ...a, completaram: comp.get(a.id) ?? 0, alertas, rascunho };
  });
  const destaque = await weeklyFeaturedAlbum().catch(() => null);
  return {
    numeros: { albuns: Number(t.albuns), figurinhas: Number(t.figurinhas), fora: Number(t.fora), colecionadores: Number(t.colecionadores), pacotes: Number(p.pacotes), ap: Number(p.ap), rubis: Number(p.rubis) },
    destaque: destaque ? { id: destaque.album.id, nome: destaque.album.name, slug: destaque.album.slug, desconto: destaque.discountPct } : null,
    albuns,
  };
}

export async function figurinhasDoAlbum(albumId: string) {
  const [album] = await query<{ id: string; name: string; slug: string; description: string | null; cover_url: string | null; anilist_id: number | null; draft: number }>("SELECT id, name, slug, description, cover_url, anilist_id, draft FROM sticker_albums WHERE id = ?", [albumId]);
  if (!album) return null;
  const rows = await query<{ id: string; name: string | null; rarity: Rarity; thumb: string | null; active: number; donos: number }>(
    `SELECT s.id, s.name, s.rarity, COALESCE(s.thumb_url, s.image_url) thumb, s.active,
            (SELECT COUNT(*) FROM user_stickers u WHERE u.sticker_id = s.id AND u.count > 0) donos
       FROM sticker_catalog s WHERE s.album_id = ? ORDER BY s.sort_order IS NULL, s.sort_order, s.created_at, s.id`,
    [albumId],
  );
  return { album: { ...album, draft: Boolean(Number(album.draft)) }, figurinhas: rows.map((r, i) => ({ ...r, numero: i + 1, active: Boolean(r.active), donos: Number(r.donos) })) };
}

/** Grava a ordem nova do álbum (1, 2, 3…). `ids` tem que ser o álbum inteiro: se mudou em outra aba, recusa em vez de bagunçar. */
export async function ordenarFigurinhas(albumId: string, ids: string[]): Promise<{ ok: true } | { ok: false; erro: string }> {
  return tx(async (c) => {
    const atuais = new Set((await query<{ id: string }>("SELECT id FROM sticker_catalog WHERE album_id = ? FOR UPDATE", [albumId], c)).map((r) => r.id));
    if (!ids.length || ids.length !== atuais.size || new Set(ids).size !== ids.length || !ids.every((id) => atuais.has(id))) return { ok: false as const, erro: "O álbum mudou em outra aba e a ordem não foi salva. Recarregue a página e tente de novo." };
    await exec("UPDATE sticker_catalog SET sort_order = FIELD(id, ?), updated_at = UTC_TIMESTAMP(3) WHERE album_id = ?", [ids, albumId], c);
    return { ok: true as const };
  });
}

/** Em rascunho nada entra no sorteio: isso é do publicar. */
export async function alternarSorteio(id: string, ativo: boolean) {
  return (await exec("UPDATE sticker_catalog SET active = ? WHERE id = ? AND NOT EXISTS (SELECT 1 FROM sticker_albums a WHERE a.id = album_id AND a.draft = 1)", [ativo ? 1 : 0, id])).affected;
}

export async function editarFigurinha(id: string, o: { name?: string; rarity?: string }) {
  if (o.rarity !== undefined && !RARITIES.includes(o.rarity as Rarity)) return 0;
  const sets: string[] = [];
  const params: unknown[] = [];
  if (o.rarity !== undefined) {
    sets.push("rarity = ?");
    params.push(o.rarity);
  }
  if (o.name !== undefined) {
    sets.push("name = ?");
    params.push(o.name.trim().slice(0, 160) || null);
  }
  if (!sets.length) return 0;
  return (await exec(`UPDATE sticker_catalog SET ${sets.join(", ")} WHERE id = ?`, [...params, id])).affected;
}
