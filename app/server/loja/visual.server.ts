// Visual público de cada conta (moldura, cor do nome, emblemas), só do que a conta TEM (o "equipado sem ter" da importação some).
import type { Encaixe } from "~/lib/visual";
import { cached, invalidar } from "../cache.server";
import { json, query } from "../db.server";

export type VisualConta = {
  moldura?: { imagem: string; encaixe: Encaixe };
  cor?: { cor: string; corClara: string | null };
  emblema?: { icone: string; tom: string | null; nome: string; animado?: boolean };
  especiais: { nome: string; imagem: string | null }[];
};

const VAZIO: VisualConta = { especiais: [] };

async function carregar(userId: string): Promise<VisualConta> {
  const [eq] = await query<{ f: string | null; c: string | null; n: string | null; ids: unknown; um: string | null }>(
    "SELECT equipped_frame_id f, equipped_name_color c, equipped_nick_emblem n, equipped_custom_emblem_ids ids, equipped_custom_emblem_id um FROM user_equipped WHERE user_id = ?",
    [userId],
  );
  if (!eq) return VAZIO;
  const v: VisualConta = { especiais: [] };
  if (eq.f) {
    const [m] = await query<{ image_url: string; scale: string; offset_x: string; offset_y: string; rotation: string }>(
      "SELECT f.image_url, f.scale, f.offset_x, f.offset_y, f.rotation FROM user_profile_frames u JOIN profile_frames f ON f.id = u.frame_id WHERE u.user_id = ? AND u.frame_id = ?",
      [userId, eq.f],
    );
    if (m?.image_url?.startsWith("/media/")) v.moldura = { imagem: m.image_url, encaixe: { scale: Number(m.scale), x: Number(m.offset_x), y: Number(m.offset_y), rot: Number(m.rotation) } };
  }
  if (eq.c) {
    const [c] = await query<{ value: string; value_light: string | null }>("SELECT i.value, i.value_light FROM user_name_colors u JOIN cosmetic_items i ON i.kind = 'cor' AND i.id = u.color_id WHERE u.user_id = ? AND u.color_id = ?", [userId, eq.c]);
    if (c) v.cor = { cor: c.value, corClara: c.value_light };
  }
  if (eq.n) {
    const [e] = await query<{ value: string; tint: string | null; label: string; category: string }>("SELECT i.value, i.tint, i.label, i.category FROM user_nick_emblems u JOIN cosmetic_items i ON i.kind = 'emblema' AND i.id = u.emblem_id WHERE u.user_id = ? AND u.emblem_id = ?", [userId, eq.n]);
    if (e) v.emblema = { icone: e.value, tom: e.tint, nome: e.label, animado: e.category === "animada" || e.category === "especial" };
  }
  const lista = [...new Set([eq.um, ...json<string[]>(eq.ids, [])].filter((x): x is string => Boolean(x)))];
  if (lista.length) {
    const marcas = lista.map(() => "?").join(",");
    const rows = await query<{ name: string; image_url: string | null }>(
      `SELECT t.name, t.image_url FROM user_custom_emblems u JOIN custom_emblem_templates t ON t.id = u.template_id WHERE u.user_id = ? AND u.template_id IN (${marcas}) ORDER BY t.display_order`,
      [userId, ...lista],
    );
    v.especiais = rows.map((r) => ({ nome: r.name, imagem: r.image_url }));
  }
  return v;
}

/** Visual de várias contas (cache de 60 s por conta). */
export async function visuaisDe(ids: string[]): Promise<Record<string, VisualConta>> {
  const unicos = [...new Set(ids)];
  const lista = await Promise.all(unicos.map((id) => cached(`visual:${id}`, 60_000, () => carregar(id))));
  return Object.fromEntries(unicos.map((id, i) => [id, lista[i]]));
}

export const limparVisual = (userId: string) => invalidar(`visual:${userId}`);
