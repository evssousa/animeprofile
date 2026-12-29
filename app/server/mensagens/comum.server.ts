// O que leitura e escrita das Mensagens compartilham. Tudo parte do usuário da sessão e confere chat_participants.
import type { Pessoa } from "~/lib/mensagens";
import { contaDoAdmin } from "../auth/conta-admin.server";
import { query, type Executor } from "../db.server";
import { lerSistemas } from "../sistemas/sistemas.server";
import { contasDeTeste } from "./teste.server";

/** Com o sistema em "Para mim": quem pode conversar (o dono e as contas de teste). null = sem restrição. */
export async function publicoDeTeste(): Promise<Set<string> | null> {
  const e = (await lerSistemas()).mensagens;
  if (e.todos || !e.admin) return null;
  const dono = (await contaDoAdmin().catch(() => null))?.userId;
  return new Set([...(await contasDeTeste()), ...(dono ? [dono] : [])]);
}

export type MinhaConversa = {
  id: string;
  status: "aceita" | "pedido" | "recusada";
  requested_by: string | null;
  pair_key: string | null;
  last_seq: number;
  rev: number;
  last_read_seq: number;
  cleared_seq: number;
  muted_until: string | null;
};

/** A conversa de duas pessoas em que `eu` participo; qualquer outra (de terceiros, grupo, inexistente) volta undefined. */
export async function minhaConversa(eu: string, id: string, conn?: Executor, travar = false): Promise<MinhaConversa | undefined> {
  const [r] = await query<MinhaConversa>(
    `SELECT t.id, t.status, t.requested_by, t.pair_key, t.last_seq, t.rev, p.last_read_seq, p.cleared_seq, p.muted_until
     FROM chat_threads t JOIN chat_participants p ON p.thread_id = t.id AND p.user_id = ? WHERE t.id = ? AND t.is_group = 0${travar ? " FOR UPDATE" : ""}`,
    [eu, id],
    conn,
  );
  return r;
}

export const outroDe = async (eu: string, conversa: string, conn?: Executor) =>
  (await query<{ user_id: string }>("SELECT user_id FROM chat_participants WHERE thread_id = ? AND user_id <> ? LIMIT 1", [conversa, eu], conn))[0]?.user_id ?? null;

export type Outro = { id: string; status: string; saindo: number; username: string | null; display_name: string | null; avatar_url: string | null; dm_privacy: string | null };

export async function lerOutro(id: string, conn?: Executor): Promise<Outro | undefined> {
  const [r] = await query<Outro>(
    `SELECT u.id, u.status, (u.deletion_requested_at IS NOT NULL) AS saindo, p.username, p.display_name, p.avatar_url, p.dm_privacy
     FROM users u LEFT JOIN profiles p ON p.id = u.id WHERE u.id = ?`,
    [id],
    conn,
  );
  return r;
}

export const contaDisponivel = (o: Outro | undefined): o is Outro => Boolean(o && o.status === "ativo" && !Number(o.saindo) && o.username);

export const pessoaDe = (o: { username: string | null; display_name: string | null; avatar_url: string | null } | undefined): Pessoa =>
  o?.username ? { username: o.username, nome: o.display_name?.trim() || o.username, avatar: o.avatar_url } : { username: null, nome: "Conta removida", avatar: null };

/** Recusado parece "enviado" para quem pediu: a recusa nunca é contada a quem mandou. */
export const situacaoDe = (c: { status: string; requested_by: string | null }, eu: string) =>
  c.status === "aceita" ? ("aceita" as const) : c.requested_by === eu ? ("enviado" as const) : ("recebido" as const);
