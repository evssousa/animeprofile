// "Quem tem" (painel): ver os donos de uma moldura, emblema da Loja ou emblema personalizado, e dar ou tirar por @.
// Dar grava a posse com preço 0 e avisa no sino; tirar apaga a posse e desequipa. Tudo registrado em admin_log.
import { randomUUID } from "node:crypto";
import type { PoolConnection } from "mysql2/promise";
import { exec, json, query, tx } from "../db.server";
import { limparVisual } from "../loja/visual.server";
import { notificar } from "../notificacoes/notificacoes.server";
import { log } from "./log.server";

export const TIPOS_ITEM = ["moldura", "emblema", "especial"] as const;
export type TipoItem = (typeof TIPOS_ITEM)[number];
export const ehTipoItem = (v: unknown): v is TipoItem => (TIPOS_ITEM as readonly unknown[]).includes(v);

const DEF = {
  moldura: { catalogo: "profile_frames", nome: "label", posse: "user_profile_frames", coluna: "frame_id", desde: "unlocked_at", preco: "o.price_paid", usando: "e.equipped_frame_id = o.frame_id", texto: "a moldura" },
  emblema: { catalogo: "cosmetic_items", nome: "label", posse: "user_nick_emblems", coluna: "emblem_id", desde: "unlocked_at", preco: "o.price_paid", usando: "e.equipped_nick_emblem = o.emblem_id", texto: "o emblema" },
  especial: { catalogo: "custom_emblem_templates", nome: "name", posse: "user_custom_emblems", coluna: "template_id", desde: "granted_at", preco: "0", usando: "JSON_CONTAINS(COALESCE(e.equipped_custom_emblem_ids, JSON_ARRAY()), JSON_QUOTE(o.template_id))", texto: "o emblema" },
} as const;

export const POR_PAGINA_DONOS = 30;

export async function donosDe(tipo: TipoItem, id: string, pagina = 1) {
  const d = DEF[tipo];
  const p = Math.max(1, Math.floor(pagina) || 1);
  const linhas = await query<{ username: string | null; nome: string | null; foto: string | null; desde: string | null; preco: number; usando: number }>(
    `SELECT p.username, p.display_name AS nome, p.avatar_url AS foto, o.${d.desde} AS desde, ${d.preco} AS preco, COALESCE(${d.usando}, 0) AS usando
       FROM ${d.posse} o LEFT JOIN profiles p ON p.id = o.user_id LEFT JOIN user_equipped e ON e.user_id = o.user_id
      WHERE o.${d.coluna} = ? ORDER BY o.${d.desde} DESC, o.user_id LIMIT ${POR_PAGINA_DONOS + 1} OFFSET ${(p - 1) * POR_PAGINA_DONOS}`,
    [id],
  );
  return {
    donos: linhas.slice(0, POR_PAGINA_DONOS).map((l) => ({ username: l.username, nome: l.nome || l.username || "Sem nome", foto: l.foto, desde: l.desde, preco: Number(l.preco), usando: !!Number(l.usando) })),
    mais: linhas.length > POR_PAGINA_DONOS,
  };
}

export type ResultadoDono = { ok: true; msg: string } | { ok: false; erro: string };

async function alvo(tipo: TipoItem, id: string, arroba: string, conn: PoolConnection) {
  const d = DEF[tipo];
  const username = arroba.trim().replace(/^@/, "");
  const [item] = await query<{ nome: string }>(`SELECT ${d.nome} AS nome FROM ${d.catalogo} WHERE id = ?${tipo === "emblema" ? " AND kind = 'emblema'" : ""}`, [id], conn);
  if (!item) return { erro: "Item não encontrado." };
  const [conta] = username ? await query<{ id: string; username: string }>("SELECT p.id, p.username FROM profiles p JOIN users u ON u.id = p.id WHERE p.username = ? AND u.status <> 'excluido'", [username], conn) : [];
  if (!conta) return { erro: `Não achei ninguém com @${username}.` };
  return { item: item.nome, conta };
}

export async function darItem(tipo: TipoItem, id: string, arroba: string): Promise<ResultadoDono> {
  const d = DEF[tipo];
  const r = await tx(async (conn) => {
    const a = await alvo(tipo, id, arroba, conn);
    if (!a.conta) return { erro: a.erro! };
    const feito =
      tipo === "especial"
        ? await exec("INSERT IGNORE INTO user_custom_emblems (id, user_id, template_id, is_equipped) VALUES (?, ?, ?, 0)", [randomUUID(), a.conta.id, id], conn)
        : await exec(`INSERT IGNORE INTO ${d.posse} (user_id, ${d.coluna}, price_paid) VALUES (?, ?, 0)`, [a.conta.id, id], conn);
    if (!feito.affected) return { erro: `@${a.conta.username} já tem.` };
    await notificar(conn, a.conta.id, { type: tipo === "moldura" ? `presente:moldura:${id}` : "presente", message: `Você ganhou ${d.texto} “${a.item}”.`, link: "/loja?ver=meus" });
    return { conta: a.conta };
  });
  if (!r.conta) return { ok: false, erro: r.erro };
  limparVisual(r.conta.id);
  await log(r.conta.id, "loja_dar", { tipo, id });
  return { ok: true, msg: `Entregue a @${r.conta.username}.` };
}

export async function tirarItem(tipo: TipoItem, id: string, arroba: string): Promise<ResultadoDono> {
  const d = DEF[tipo];
  const r = await tx(async (conn) => {
    const a = await alvo(tipo, id, arroba, conn);
    if (!a.conta) return { erro: a.erro! };
    const feito = await exec(`DELETE FROM ${d.posse} WHERE user_id = ? AND ${d.coluna} = ?`, [a.conta.id, id], conn);
    if (!feito.affected) return { erro: `@${a.conta.username} não tem este item.` };
    if (tipo === "moldura") await exec("UPDATE user_equipped SET equipped_frame_id = NULL WHERE user_id = ? AND equipped_frame_id = ?", [a.conta.id, id], conn);
    else if (tipo === "emblema") await exec("UPDATE user_equipped SET equipped_nick_emblem = NULL WHERE user_id = ? AND equipped_nick_emblem = ?", [a.conta.id, id], conn);
    else {
      const [e] = await query<{ ids: unknown }>("SELECT equipped_custom_emblem_ids AS ids FROM user_equipped WHERE user_id = ? FOR UPDATE", [a.conta.id], conn);
      if (e) await exec("UPDATE user_equipped SET equipped_custom_emblem_ids = ?, equipped_custom_emblem_id = IF(equipped_custom_emblem_id = ?, NULL, equipped_custom_emblem_id) WHERE user_id = ?", [JSON.stringify(json<string[]>(e.ids, []).filter((x) => x !== id)), id, a.conta.id], conn);
    }
    return { conta: a.conta };
  });
  if (!r.conta) return { ok: false, erro: r.erro };
  limparVisual(r.conta.id);
  await log(r.conta.id, "loja_tirar", { tipo, id });
  return { ok: true, msg: `Tirado de @${r.conta.username}.` };
}
