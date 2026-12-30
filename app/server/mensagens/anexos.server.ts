// O que vai junto da mensagem: GIF, anime e figurinha (esta não se manda mais; aparecem as que já foram). Uma ida ao banco por tipo, para a página inteira.
import type { Anexo } from "~/lib/mensagens";
import { albumPath, type Rarity } from "~/lib/stickers";
import { query } from "../db.server";

export type LinhaComAnexo = { id: string; attach_type: string | null; attach_id: string | null; gif_url: string | null; gif_preview_url: string | null; deleted_at: string | null };

const seguro = (u: string | null) => (u?.startsWith("https://") ? u : null);

export async function carregarAnexos(linhas: LinhaComAnexo[]): Promise<Map<string, Anexo>> {
  const vivas = linhas.filter((l) => !l.deleted_at);
  const ids = (tipo: string) => [...new Set(vivas.filter((l) => l.attach_type === tipo && l.attach_id).map((l) => l.attach_id!))];
  const figs = ids("figurinha");
  const animes = ids("anime").map(Number).filter(Boolean);
  const [figurinhas, catalogo] = await Promise.all([
    figs.length
      ? query<{ id: string; nome: string | null; rarity: Rarity; imagem: string | null; album: string | null; slug: string | null }>(
          "SELECT s.id, s.name AS nome, s.rarity, COALESCE(s.thumb_url, s.image_url) AS imagem, a.name AS album, a.slug FROM sticker_catalog s LEFT JOIN sticker_albums a ON a.id = s.album_id WHERE s.id IN (?)",
          [figs],
        )
      : [],
    animes.length ? query<{ id: number; titulo: string; capa: string | null }>("SELECT anilist_id AS id, title AS titulo, cover_url AS capa FROM anime_catalog WHERE anilist_id IN (?) AND is_adult = 0", [animes]) : [],
  ]);
  const fig = new Map(figurinhas.map((f) => [f.id, f]));
  const ani = new Map(catalogo.map((a) => [String(a.id), a]));
  const saida = new Map<string, Anexo>();
  for (const l of vivas) {
    const gif = seguro(l.gif_url);
    if (l.attach_type === "figurinha") {
      const f = fig.get(l.attach_id ?? "");
      saida.set(l.id, f ? { tipo: "figurinha", nome: f.nome ?? f.album ?? "Figurinha", raridade: f.rarity, imagem: f.imagem, url: f.slug ? albumPath(f.slug) : null } : { tipo: "indisponivel" });
    } else if (l.attach_type === "anime") {
      const a = ani.get(l.attach_id ?? "");
      saida.set(l.id, a ? { tipo: "anime", titulo: a.titulo, capa: a.capa, url: `/animes/${a.id}` } : { tipo: "indisponivel" });
    } else if (gif) saida.set(l.id, { tipo: "gif", url: gif, previa: seguro(l.gif_preview_url) });
  }
  return saida;
}
