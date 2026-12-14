// Visual público de cada conta (moldura, cor do nome, emblemas), só do que a conta TEM (o "equipado sem ter" da importação some).
import type { Encaixe } from "~/lib/visual";
import { guardar, invalidar, lido } from "../cache.server";
import { ehFormaComentario, ehTomTitulo, ehVisita } from "~/lib/visual-registro";
import { json, query } from "../db.server";

export type VisualConta = {
  moldura?: { imagem: string; encaixe: Encaixe };
  cor?: { cor: string; corClara: string | null };
  emblema?: { icone: string; tom: string | null; nome: string; animado?: boolean };
  visita?: { chave: string };
  titulo?: { texto: string; tom: string; raro: boolean };
  comentario?: { forma: string; cor: string; corClara: string | null };
  especiais: { nome: string; imagem: string | null; emoji?: string | null }[];
};

const marcas = (n: number) => Array.from({ length: n }, () => "?").join(",");

/** Visual de várias contas de uma vez: UMA consulta por fonte (não uma por conta). Só vale o que a conta TEM. */
async function carregarLote(ids: string[]): Promise<Record<string, VisualConta>> {
  const out: Record<string, VisualConta> = Object.fromEntries(ids.map((id) => [id, { especiais: [] } as VisualConta]));
  if (!ids.length) return out;
  const em = `IN (${marcas(ids.length)})`;
  const [eq, molduras, cores, emblemas, templates, slots] = await Promise.all([
    query<{ user_id: string; ids: unknown; um: string | null }>(`SELECT user_id, equipped_custom_emblem_ids ids, equipped_custom_emblem_id um FROM user_equipped WHERE user_id ${em}`, ids),
    query<{ user_id: string; image_url: string; scale: string; offset_x: string; offset_y: string; rotation: string }>(
      `SELECT e.user_id, f.image_url, f.scale, f.offset_x, f.offset_y, f.rotation FROM user_equipped e
         JOIN user_profile_frames u ON u.user_id = e.user_id AND u.frame_id = e.equipped_frame_id JOIN profile_frames f ON f.id = e.equipped_frame_id WHERE e.user_id ${em}`,
      ids,
    ),
    query<{ user_id: string; value: string; value_light: string | null }>(
      `SELECT e.user_id, i.value, i.value_light FROM user_equipped e
         JOIN user_name_colors u ON u.user_id = e.user_id AND u.color_id = e.equipped_name_color JOIN cosmetic_items i ON i.kind = 'cor' AND i.id = e.equipped_name_color WHERE e.user_id ${em}`,
      ids,
    ),
    query<{ user_id: string; value: string; tint: string | null; label: string; category: string }>(
      `SELECT e.user_id, i.value, i.tint, i.label, i.category FROM user_equipped e
         JOIN user_nick_emblems u ON u.user_id = e.user_id AND u.emblem_id = e.equipped_nick_emblem JOIN cosmetic_items i ON i.kind = 'emblema' AND i.id = e.equipped_nick_emblem WHERE e.user_id ${em}`,
      ids,
    ),
    query<{ user_id: string; template_id: string; name: string; image_url: string | null; emoji: string | null; display_order: number | null }>(
      `SELECT u.user_id, u.template_id, t.name, t.image_url, t.emoji, t.display_order FROM user_custom_emblems u JOIN custom_emblem_templates t ON t.id = u.template_id WHERE u.user_id ${em} ORDER BY t.display_order`,
      ids,
    ),
    // Tipos novos: o que está escolhido (`user_slots`), conferindo a posse e a validade (status do dia).
    query<{ user_id: string; slot: string; value: string; label: string; category: string; tint: string | null; value_light: string | null }>(
      `SELECT s.user_id, s.slot, i.value, i.label, i.category, i.tint, i.value_light FROM user_slots s
         JOIN user_cosmetics c ON c.user_id = s.user_id AND c.kind = s.slot AND c.item_id = s.item_id
         JOIN cosmetic_items i ON i.kind = s.slot AND i.id = s.item_id
        WHERE s.user_id ${em} AND (s.expires_at IS NULL OR s.expires_at > NOW(3))`,
      ids,
    ),
  ]);
  for (const s of slots) {
    if (s.slot === "visita" && ehVisita(s.value)) out[s.user_id].visita = { chave: s.value };
    // O texto do título vem do catálogo (label), nunca de formulário.
    if (s.slot === "comentario" && ehFormaComentario(s.value) && s.tint && /^#[0-9a-f]{6}$/i.test(s.tint)) out[s.user_id].comentario = { forma: s.value, cor: s.tint, corClara: s.value_light && /^#[0-9a-f]{6}$/i.test(s.value_light) ? s.value_light : null };
    if (s.slot === "titulo" && ehTomTitulo(s.value)) out[s.user_id].titulo = { texto: s.label, tom: s.value, raro: s.category === "especial" };
  }
  for (const m of molduras) if (m.image_url?.startsWith("/media/")) out[m.user_id].moldura = { imagem: m.image_url, encaixe: { scale: Number(m.scale), x: Number(m.offset_x), y: Number(m.offset_y), rot: Number(m.rotation) } };
  for (const c of cores) out[c.user_id].cor = { cor: c.value, corClara: c.value_light };
  for (const e of emblemas) out[e.user_id].emblema = { icone: e.value, tom: e.tint, nome: e.label, animado: e.category === "animada" || e.category === "especial" };
  for (const r of eq) {
    const querem = new Set([r.um, ...json<string[]>(r.ids, [])].filter((x): x is string => Boolean(x)));
    if (!querem.size) continue;
    out[r.user_id].especiais = templates.filter((t) => t.user_id === r.user_id && querem.has(t.template_id)).map((t) => ({ nome: t.name, imagem: t.image_url, emoji: t.emoji }));
  }
  return out;
}

/** Visual de várias contas (cache de 60 s por conta; só as que faltam vão ao banco, todas numa rodada). */
export async function visuaisDe(ids: string[]): Promise<Record<string, VisualConta>> {
  const unicos = [...new Set(ids)];
  const out: Record<string, VisualConta> = {};
  const faltam: string[] = [];
  for (const id of unicos) {
    const v = lido<VisualConta>(`visual:${id}`);
    if (v) out[id] = v;
    else faltam.push(id);
  }
  if (faltam.length) {
    const novos = await carregarLote(faltam);
    for (const id of faltam) {
      guardar(`visual:${id}`, 60_000, novos[id]);
      out[id] = novos[id];
    }
  }
  return out;
}

export const limparVisual = (userId: string) => invalidar(`visual:${userId}`);
