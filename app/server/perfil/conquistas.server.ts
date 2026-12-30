// Conquistas e gosto em animes no perfil público (dados iguais para todos; não lê a sessão). docs/plano-coluna-perfil.md.
import { genrePt } from "~/lib/anime";
import { gostoEmAnimes, MAX_CONQUISTAS, ordenarConquistas, sistemaDaConquista, TIPOS_OCULTOS, type ConquistaPerfil, type Gosto } from "~/lib/perfil/conquistas";
import { RARITIES, type Rarity } from "~/lib/stickers";
import { exec, json, query } from "../db.server";

async function fixadas(userId: string): Promise<string[]> {
  const [p] = await query<{ v: string | null }>("SELECT pinned_achievements AS v FROM profiles WHERE id = ?", [userId]);
  const v = json<unknown>(p?.v ?? null, []);
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, MAX_CONQUISTAS) : [];
}

/** As conquistas que podem aparecer: escolhidas primeiro, depois as mais raras. */
export async function conquistasDoPerfil(userId: string): Promise<ConquistaPerfil[]> {
  const [linhas, ids] = await Promise.all([
    query<{ id: string; name: string; description: string | null; rarity: string; icon: string | null; image_url: string | null; requirement_type: string | null }>(
      `SELECT a.id, a.name, a.description, a.rarity, a.icon, a.image_url, a.requirement_type
         FROM user_achievements ua JOIN achievements a ON a.id = ua.achievement_id
        WHERE ua.user_id = ? AND a.is_secret = 0 AND (a.requirement_type IS NULL OR a.requirement_type NOT IN (${TIPOS_OCULTOS.map(() => "?").join(",")}))
        ORDER BY ua.earned_at DESC, a.id`,
      [userId, ...TIPOS_OCULTOS],
    ),
    fixadas(userId),
  ]);
  const vistas = new Set<string>();
  const todas = linhas.flatMap((l): ConquistaPerfil[] => {
    if (vistas.has(l.id)) return [];
    vistas.add(l.id);
    return [{ id: l.id, nome: l.name, texto: l.description?.trim() ?? "", raridade: (RARITIES as readonly string[]).includes(l.rarity) ? (l.rarity as Rarity) : "comum", icone: l.icon, imagem: l.image_url, sistema: sistemaDaConquista(l.requirement_type) }];
  });
  return ordenarConquistas(todas, ids);
}

/** Guarda as escolhidas (lista vazia = volta a mostrar as mais raras). Só vale o que a pessoa tem e pode aparecer. */
export async function fixarConquistas(userId: string, pedidas: string[]): Promise<{ ok: true; conquistas: ConquistaPerfil[] } | { ok: false; erro: string }> {
  const ids = [...new Set(pedidas)];
  if (ids.length > MAX_CONQUISTAS) return { ok: false, erro: `Escolha no máximo ${MAX_CONQUISTAS}.` };
  const minhas = new Set((await conquistasDoPerfil(userId)).filter((c) => !c.imagem).map((c) => c.id)); // emblema com imagem tem bloco próprio
  if (ids.some((id) => !minhas.has(id))) return { ok: false, erro: "Você ainda não tem uma dessas conquistas." };
  await exec("UPDATE profiles SET pinned_achievements = ? WHERE id = ?", [ids.length ? JSON.stringify(ids) : null, userId]);
  return { ok: true, conquistas: await conquistasDoPerfil(userId) };
}

export async function gostoDoPerfil(userId: string): Promise<Gosto | null> {
  const linhas = await query<{ genres: string | null }>("SELECT c.genres FROM anime_favorites f JOIN anime_catalog c ON c.anilist_id = f.anime_id WHERE f.user_id = ?", [userId]);
  return gostoEmAnimes(linhas.map((l) => { const g = json<unknown>(l.genres, []); return Array.isArray(g) ? g.filter((x): x is string => typeof x === "string").map(genrePt) : []; }));
}

/** Ids dos meus favoritos, para o navegador contar os iguais aos do perfil aberto. */
export const meusFavoritos = async (userId: string) => (await query<{ id: number }>("SELECT anime_id AS id FROM anime_favorites WHERE user_id = ?", [userId])).map((l) => Number(l.id));
