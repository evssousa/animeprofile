// Avisos da conta (tabela notifications): criar (a economia usa `notificar` dentro da transação), listar, contar, marcar como lidas.
import { randomUUID } from "node:crypto";
import type { PoolConnection } from "mysql2/promise";
import { exec, iso, query } from "../db.server";
import { avisoEpisodio } from "~/lib/anime";

export async function notificar(conn: PoolConnection, userId: string, n: { type: string; message: string; link?: string | null }) {
  await exec("INSERT INTO notifications (id, user_id, type, message, link) VALUES (?, ?, ?, ?, ?)", [randomUUID(), userId, n.type.slice(0, 100), n.message, n.link ?? null], conn);
}

export type Aviso = { id: string; tipo: string; mensagem: string; link: string | null; lida: boolean; quando: string };

type Linha = { id: string; type: string; message: string | null; link: string | null; post_id: string | null; read_at: string | null; created_at: string; post_slug: string | null; post_type: string | null };

/** Endereço do aviso: o `link` gravado; senão pelo tipo (álbum quase completo) ou pela matéria. Nunca devolve endereço externo. */
export function linkDe(n: { type: string; link: string | null; post_slug?: string | null; post_type?: string | null }): string | null {
  if (n.link && n.link.startsWith("/") && !n.link.startsWith("//")) return n.link;
  const album = /^album_near_complete:([a-z0-9-]+)$/i.exec(n.type);
  if (album) return `/figurinhas/${album[1]}`;
  const ep = avisoEpisodio(n.type);
  if (ep) return ep.link;
  if (n.post_slug) return `/${n.post_type === "article" ? "artigos" : "noticias"}/${n.post_slug}`;
  return null;
}

const TEXTO_PADRAO = "Você tem um aviso novo.";

export async function listarAvisos(userId: string, o: { naoLidas?: boolean; antesDe?: string; limite?: number } = {}): Promise<{ avisos: Aviso[]; mais: boolean }> {
  const limite = Math.min(Math.max(o.limite ?? 30, 1), 100);
  const cond = ["n.user_id = ?"];
  const params: unknown[] = [userId];
  if (o.naoLidas) cond.push("n.read_at IS NULL");
  if (o.antesDe) {
    cond.push("n.created_at < ?");
    params.push(o.antesDe.replace("T", " ").replace("Z", ""));
  }
  const rows = await query<Linha>(
    `SELECT n.id, n.type, n.message, n.link, n.post_id, n.read_at, n.created_at, p.slug AS post_slug, p.post_type
       FROM notifications n LEFT JOIN posts p ON p.id = n.post_id
      WHERE ${cond.join(" AND ")} ORDER BY n.created_at DESC, n.id DESC LIMIT ?`,
    [...params, limite + 1],
  );
  return {
    mais: rows.length > limite,
    avisos: rows.slice(0, limite).map((r) => ({ id: r.id, tipo: r.type, mensagem: r.message?.trim() || avisoEpisodio(r.type)?.mensagem || TEXTO_PADRAO, link: linkDe(r), lida: r.read_at !== null, quando: iso(r.created_at) ?? r.created_at })),
  };
}

export async function contarNaoLidas(userId: string): Promise<number> {
  const [r] = await query<{ n: number }>("SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND read_at IS NULL", [userId]);
  return Number(r?.n ?? 0);
}

/** Marca avisos da própria conta como lidos (`"todas"` ou uma lista de ids). Devolve quantos mudaram. */
export async function marcarLidas(userId: string, ids: string[] | "todas"): Promise<number> {
  if (ids === "todas") return (await exec("UPDATE notifications SET read_at = UTC_TIMESTAMP(3) WHERE user_id = ? AND read_at IS NULL", [userId])).affected;
  if (ids.length === 0) return 0;
  return (await exec("UPDATE notifications SET read_at = UTC_TIMESTAMP(3) WHERE user_id = ? AND read_at IS NULL AND id IN (?)", [userId, ids.slice(0, 100)])).affected;
}

/** Apaga os já lidos com mais de 90 dias. */
export async function limparAntigas(): Promise<number> {
  return (await exec("DELETE FROM notifications WHERE read_at IS NOT NULL AND created_at < UTC_TIMESTAMP(3) - INTERVAL 90 DAY")).affected;
}
