// Catálogo da Loja visto do painel (docs/plano-painel-molduras-emblemas-receita.md). Molduras e emblemas.
import { randomUUID } from "node:crypto";
import { NOME_PROTEGIDO, abaDaMoldura, type DadosCosmetico, type DadosMoldura, type DadosPersonalizado } from "~/lib/loja/admin-regras";
import { exec, json, query, tx } from "../db.server";
import { limparCatalogo } from "../loja/catalogo.server";
import { log } from "./log.server";

type Linha = {
  id: string; label: string; anime: string; description: string; category: string; tier: string; price: number; currency: string; image_url: string;
  scale: number; offset_x: number; offset_y: number; rotation: number; active: number; sort_order: number; level_required: number | null;
  available_from: string | null; available_until: string | null; promo_price: number | null; promo_until: string | null;
};

const ORDEM = "sort_order, created_at, id";

export async function listarMolduras() {
  const [linhas, donos, usando, vendas] = await Promise.all([
    query<Linha>(`SELECT * FROM profile_frames ORDER BY ${ORDEM}`),
    query<{ id: string; n: number }>("SELECT frame_id AS id, COUNT(*) AS n FROM user_profile_frames GROUP BY frame_id"),
    query<{ id: string; n: number }>("SELECT equipped_frame_id AS id, COUNT(*) AS n FROM user_equipped WHERE equipped_frame_id IS NOT NULL GROUP BY equipped_frame_id"),
    query<{ id: string; n: number; ap: number }>(
      `SELECT f.frame_id AS id, COUNT(*) AS n, SUM(IF(p.currency = 'coins', f.price_paid, 0)) AS ap
         FROM user_profile_frames f JOIN profile_frames p ON p.id = f.frame_id
        WHERE f.imported_at IS NULL AND f.price_paid > 0 AND f.unlocked_at >= UTC_TIMESTAMP(3) - INTERVAL 30 DAY GROUP BY f.frame_id`,
    ),
  ]);
  const mapa = (l: { id: string; n: number }[]) => new Map(l.map((x) => [x.id, Number(x.n)]));
  const d = mapa(donos);
  const u = mapa(usando);
  const v = mapa(vendas);
  const [pessoas] = await query<{ n: number }>("SELECT COUNT(*) AS n FROM user_equipped WHERE equipped_frame_id IS NOT NULL");
  return {
    molduras: linhas.map((l) => ({
      id: l.id, nome: l.label, anime: l.anime, descricao: l.description, categoria: l.category, raridade: l.tier, preco: Number(l.price), moeda: l.currency,
      imagem: l.image_url, encaixe: { scale: Number(l.scale), x: Number(l.offset_x), y: Number(l.offset_y), rot: Number(l.rotation) },
      ativa: !!Number(l.active), ordem: Number(l.sort_order), nivel: l.level_required == null ? null : Number(l.level_required),
      de: l.available_from, ate: l.available_until, promo: l.promo_price == null ? null : Number(l.promo_price), promoAte: l.promo_until,
      donos: d.get(l.id) ?? 0, usando: u.get(l.id) ?? 0, vendas30: v.get(l.id) ?? 0,
    })),
    pessoasUsando: Number(pessoas?.n ?? 0),
    vendas30: vendas.reduce((s, x) => s + Number(x.n), 0),
    ap30: vendas.reduce((s, x) => s + Number(x.ap), 0),
  };
}
export type MolduraAdmin = Awaited<ReturnType<typeof listarMolduras>>["molduras"][number];

export async function salvarMoldura(id: string, dados: DadosMoldura): Promise<boolean> {
  const [antes] = await query<Record<string, unknown>>("SELECT * FROM profile_frames WHERE id = ?", [id]);
  if (!antes) return false;
  const campos = Object.keys(dados) as (keyof DadosMoldura)[];
  await exec(`UPDATE profile_frames SET ${campos.map((c) => `\`${c}\` = ?`).join(", ")}, updated_at = UTC_TIMESTAMP(3) WHERE id = ?`, [...campos.map((c) => dados[c]), id]);
  await log(null, "loja_item", { tipo: "moldura", id, de: Object.fromEntries(campos.map((c) => [c, antes[c]])), para: dados });
  limparCatalogo();
  return true;
}

export async function alternarMoldura(id: string, ativa: boolean): Promise<boolean> {
  const r = await exec("UPDATE profile_frames SET active = ?, updated_at = UTC_TIMESTAMP(3) WHERE id = ?", [ativa ? 1 : 0, id]);
  if (!r.affected) return false;
  await log(null, "loja_item", { tipo: "moldura", id, para: { active: ativa } });
  limparCatalogo();
  return true;
}

/** Moldura nova nasce desligada: o dono confere antes de pôr à venda. */
export async function criarMoldura(id: string, dados: DadosMoldura): Promise<"ok" | "existe"> {
  const campos = Object.keys(dados) as (keyof DadosMoldura)[];
  try {
    await exec(
      `INSERT INTO profile_frames (id, active, ${campos.map((c) => `\`${c}\``).join(", ")}) VALUES (?, 0, ${campos.map(() => "?").join(", ")})`,
      [id, ...campos.map((c) => dados[c])],
    );
  } catch (e) {
    if ((e as { code?: string }).code === "ER_DUP_ENTRY") return "existe";
    throw e;
  }
  await log(null, "loja_item", { tipo: "moldura", id, criada: dados });
  limparCatalogo();
  return "ok";
}

/** Só apaga o que ninguém tem e que não é prêmio de nível; com dono, o caminho é desligar "À venda". */
export async function apagarMoldura(id: string): Promise<"ok" | "com_dono" | "de_nivel" | "nao_existe"> {
  const r = await tx(async (conn) => {
    const [m] = await query<{ id: string }>("SELECT id FROM profile_frames WHERE id = ? FOR UPDATE", [id], conn);
    if (!m) return "nao_existe" as const;
    const [n] = await query<{ donos: number; nivel: number }>(
      "SELECT (SELECT COUNT(*) FROM user_profile_frames WHERE frame_id = ?) AS donos, (SELECT COUNT(*) FROM level_rewards WHERE grant_frame_id = ?) AS nivel",
      [id, id], conn,
    );
    if (Number(n.donos)) return "com_dono" as const;
    if (Number(n.nivel)) return "de_nivel" as const;
    await exec("DELETE FROM profile_frames WHERE id = ?", [id], conn);
    return "ok" as const;
  });
  if (r === "ok") {
    await log(null, "loja_item", { tipo: "moldura", id, apagada: true });
    limparCatalogo();
  }
  return r;
}

/** Sobe ou desce dentro da aba. Regrava a ordem da aba inteira, porque as importadas podem repetir o número. */
export async function moverMoldura(id: string, direcao: -1 | 1): Promise<boolean> {
  const mudou = await tx(async (conn) => {
    const todas = await query<{ id: string; category: string; level_required: number | null; sort_order: number }>(
      `SELECT id, category, level_required, sort_order FROM profile_frames ORDER BY ${ORDEM} FOR UPDATE`, [], conn,
    );
    const aba = (l: (typeof todas)[number]) => abaDaMoldura({ categoria: l.category, nivel: l.level_required });
    const alvo = todas.find((l) => l.id === id);
    if (!alvo) return false;
    const grupo = todas.filter((l) => aba(l) === aba(alvo));
    const i = grupo.indexOf(alvo);
    const j = i + direcao;
    if (j < 0 || j >= grupo.length) return false;
    const numeros = grupo.map((l) => Number(l.sort_order));
    for (let k = 1; k < numeros.length; k++) numeros[k] = Math.max(numeros[k], numeros[k - 1] + 1);
    [grupo[i], grupo[j]] = [grupo[j], grupo[i]];
    for (const [k, l] of grupo.entries()) await exec("UPDATE profile_frames SET sort_order = ? WHERE id = ?", [numeros[k], l.id], conn);
    return true;
  });
  if (mudou) {
    await log(null, "loja_item", { tipo: "moldura", id, para: { mover: direcao } });
    limparCatalogo();
  }
  return mudou;
}

// ---------------------------------------------------------------------------------------------------- emblemas

export async function listarEmblemas() {
  const [nick, donos, mostrando, vendas, especiais, donosEsp, equipados] = await Promise.all([
    query<{ id: string; label: string; category: string; price: number; currency: string; level_required: number | null; value: string; tint: string | null; active: number; sort_order: number; available_from: string | null; available_until: string | null; promo_price: number | null; promo_until: string | null }>(
      "SELECT * FROM cosmetic_items WHERE kind = 'emblema' ORDER BY sort_order, label",
    ),
    query<{ id: string; n: number }>("SELECT emblem_id AS id, COUNT(*) AS n FROM user_nick_emblems GROUP BY emblem_id"),
    query<{ id: string; n: number }>("SELECT equipped_nick_emblem AS id, COUNT(*) AS n FROM user_equipped WHERE equipped_nick_emblem IS NOT NULL GROUP BY equipped_nick_emblem"),
    query<{ n: number }>("SELECT COUNT(*) AS n FROM user_nick_emblems WHERE imported_at IS NULL AND price_paid > 0 AND unlocked_at >= UTC_TIMESTAMP(3) - INTERVAL 30 DAY"),
    query<{ id: string; name: string; emoji: string | null; image_url: string | null; description: string | null; grants_role: string | null }>(
      "SELECT id, name, emoji, image_url, description, grants_role FROM custom_emblem_templates ORDER BY display_order, created_at, id",
    ),
    query<{ id: string; n: number }>("SELECT template_id AS id, COUNT(*) AS n FROM user_custom_emblems GROUP BY template_id"),
    query<{ ids: unknown; um: string | null }>("SELECT equipped_custom_emblem_ids AS ids, equipped_custom_emblem_id AS um FROM user_equipped WHERE equipped_custom_emblem_ids IS NOT NULL OR equipped_custom_emblem_id IS NOT NULL"),
  ]);
  const mapa = (l: { id: string; n: number }[]) => new Map(l.map((x) => [x.id, Number(x.n)]));
  const d = mapa(donos);
  const m = mapa(mostrando);
  const de = mapa(donosEsp);
  const me = new Map<string, number>();
  for (const e of equipados) for (const id of new Set([e.um, ...json<string[]>(e.ids, [])])) if (id) me.set(id, (me.get(id) ?? 0) + 1);
  return {
    daLoja: nick.map((l) => ({
      id: l.id, nome: l.label, categoria: l.category, preco: Number(l.price), moeda: l.currency, nivel: l.level_required == null ? null : Number(l.level_required), icone: l.value, tom: l.tint,
      ativo: !!Number(l.active), ordem: Number(l.sort_order), de: l.available_from, ate: l.available_until, promo: l.promo_price == null ? null : Number(l.promo_price), promoAte: l.promo_until,
      donos: d.get(l.id) ?? 0, mostrando: m.get(l.id) ?? 0,
    })),
    vendas30: Number(vendas[0]?.n ?? 0),
    personalizados: especiais.map((e) => ({ id: e.id, nome: e.name, emoji: e.emoji, imagem: e.image_url, descricao: e.description, papel: e.grants_role, donos: de.get(e.id) ?? 0, mostrando: me.get(e.id) ?? 0 })),
  };
}
export type EmblemaNickAdmin = Awaited<ReturnType<typeof listarEmblemas>>["daLoja"][number];
export type PersonalizadoAdmin = Awaited<ReturnType<typeof listarEmblemas>>["personalizados"][number];

export async function salvarEmblemaNick(id: string, dados: DadosCosmetico): Promise<boolean> {
  const [antes] = await query<Record<string, unknown>>("SELECT * FROM cosmetic_items WHERE kind = 'emblema' AND id = ?", [id]);
  if (!antes) return false;
  const campos = Object.keys(dados) as (keyof DadosCosmetico)[];
  await exec(`UPDATE cosmetic_items SET ${campos.map((c) => `\`${c}\` = ?`).join(", ")} WHERE kind = 'emblema' AND id = ?`, [...campos.map((c) => dados[c]), id]);
  await log(null, "loja_item", { tipo: "emblema", id, de: Object.fromEntries(campos.map((c) => [c, antes[c]])), para: dados });
  limparCatalogo();
  return true;
}

export async function alternarEmblema(id: string, ativo: boolean): Promise<boolean> {
  const r = await exec("UPDATE cosmetic_items SET active = ? WHERE kind = 'emblema' AND id = ?", [ativo ? 1 : 0, id]);
  if (!r.affected) return false;
  await log(null, "loja_item", { tipo: "emblema", id, para: { active: ativo } });
  limparCatalogo();
  return true;
}

export async function criarPersonalizado(d: DadosPersonalizado): Promise<string> {
  const id = randomUUID();
  await exec(
    "INSERT INTO custom_emblem_templates (id, name, description, emoji, image_url, display_order) SELECT ?, ?, ?, ?, ?, COALESCE(MAX(display_order), 0) + 1 FROM custom_emblem_templates",
    [id, d.name, d.description, d.emoji, d.image_url],
  );
  await log(null, "loja_item", { tipo: "especial", id, criado: d });
  return id;
}

export async function salvarPersonalizado(id: string, d: DadosPersonalizado): Promise<"ok" | "nome_fixo" | "nao_existe"> {
  const [antes] = await query<{ name: string }>("SELECT name, description, emoji, image_url FROM custom_emblem_templates WHERE id = ?", [id]);
  if (!antes) return "nao_existe";
  if (antes.name === NOME_PROTEGIDO && d.name !== NOME_PROTEGIDO) return "nome_fixo";
  await exec("UPDATE custom_emblem_templates SET name = ?, description = ?, emoji = ?, image_url = ? WHERE id = ?", [d.name, d.description, d.emoji, d.image_url, id]);
  await log(null, "loja_item", { tipo: "especial", id, de: antes, para: d });
  return "ok";
}

export async function moverPersonalizado(id: string, direcao: -1 | 1): Promise<boolean> {
  return tx(async (conn) => {
    const todos = await query<{ id: string }>("SELECT id FROM custom_emblem_templates ORDER BY display_order, created_at, id FOR UPDATE", [], conn);
    const i = todos.findIndex((t) => t.id === id);
    const j = i + direcao;
    if (i < 0 || j < 0 || j >= todos.length) return false;
    [todos[i], todos[j]] = [todos[j], todos[i]];
    for (const [k, t] of todos.entries()) await exec("UPDATE custom_emblem_templates SET display_order = ? WHERE id = ?", [k + 1, t.id], conn);
    return true;
  });
}

export async function apagarPersonalizado(id: string): Promise<"ok" | "com_dono" | "protegido" | "nao_existe"> {
  const r = await tx(async (conn) => {
    const [t] = await query<{ name: string }>("SELECT name FROM custom_emblem_templates WHERE id = ? FOR UPDATE", [id], conn);
    if (!t) return "nao_existe" as const;
    if (t.name === NOME_PROTEGIDO) return "protegido" as const;
    const [n] = await query<{ n: number }>("SELECT COUNT(*) AS n FROM user_custom_emblems WHERE template_id = ?", [id], conn);
    if (Number(n.n)) return "com_dono" as const;
    await exec("DELETE FROM custom_emblem_templates WHERE id = ?", [id], conn);
    return "ok" as const;
  });
  if (r === "ok") await log(null, "loja_item", { tipo: "especial", id, apagado: true });
  return r;
}
