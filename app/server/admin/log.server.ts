// Registro das ações do painel (tabela admin_log). `alvo` = id da conta afetada, quando houver.
import { exec } from "../db.server";

export async function log(alvo: string | null, acao: string, detalhe?: unknown, motivo?: string) {
  await exec("INSERT INTO admin_log (admin_id, target_user_id, action, detail, reason) VALUES (NULL, ?, ?, ?, ?)", [alvo, acao, detalhe ? JSON.stringify(detalhe) : null, motivo?.slice(0, 500) ?? null]);
}
