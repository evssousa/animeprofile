// Ponte com o banco do site (ESPECÍFICO DO SITE: ao copiar o módulo, ajuste estas poucas linhas).
import type { ResultSetHeader } from "mysql2/promise";
import { db } from "~/server/db.server";

export { hasDatabase, iso, json, query } from "~/server/db.server";

/** INSERT/UPDATE/DELETE: devolve as linhas afetadas. */
export async function exec(sql: string, params: unknown[] = []) {
  const [res] = await db().query<ResultSetHeader>(sql, params);
  return { affected: res.affectedRows, insertId: res.insertId };
}

/** Tabela de chave/valor do site. */
export const TABELA_CONFIG = "system_config";
