// Avisos da conta (tabela notifications). Aqui só o que a economia precisa para avisar; a lista e o sino vêm na fatia 4.
import { randomUUID } from "node:crypto";
import type { PoolConnection } from "mysql2/promise";
import { exec } from "../db.server";

export async function notificar(conn: PoolConnection, userId: string, n: { type: string; message: string; link?: string | null }) {
  await exec("INSERT INTO notifications (id, user_id, type, message, link) VALUES (?, ?, ?, ?, ?)", [randomUUID(), userId, n.type.slice(0, 100), n.message, n.link ?? null], conn);
}
