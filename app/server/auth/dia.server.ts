import { sqlDate } from "../db.server";

/** Meia-noite de Brasília de hoje (UTC-3, sem horário de verão), no formato do banco. */
export function inicioDoDiaUtc(agora: Date): string {
  const br = new Date(agora.getTime() - 3 * 3600_000);
  return sqlDate(new Date(Date.UTC(br.getUTCFullYear(), br.getUTCMonth(), br.getUTCDate(), 3)));
}
