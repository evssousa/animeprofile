// O que a tela /admin/importacao mostra além do pacote: contas já no banco, última execução de cada etapa e conflitos.
import { query } from "~/server/db.server";
import type { EtapaId } from "./etapas";

export type UltimaExecucao = { id: number; etapa: EtapaId; modo: "ensaio" | "aplicar"; status: "rodando" | "ok" | "erro"; pacote: string; started_at: string; finished_at: string | null };
export type ResumoImportacao = {
  contas: { total: number; comSenha: number; soGoogle: number };
  ultimas: Partial<Record<EtapaId, { ensaio?: UltimaExecucao; aplicar?: UltimaExecucao }>>;
  conflitos: { pendentes: number; bloqueiam: number };
};

export async function resumoImportacao(): Promise<ResumoImportacao> {
  const [c] = await query<{ total: number; com_senha: number; so_google: number }>(
    `SELECT COUNT(*) total, SUM(password_hash IS NOT NULL) com_senha,
            SUM(password_hash IS NULL AND EXISTS (SELECT 1 FROM user_identities i WHERE i.user_id = u.id AND i.provider = 'google')) so_google
       FROM users u WHERE origin = 'supabase'`,
  );
  const runs = await query<UltimaExecucao>(
    `SELECT r.id, r.etapa, r.modo, r.status, r.pacote, r.started_at, r.finished_at FROM import_runs r
       JOIN (SELECT etapa, modo, MAX(id) id FROM import_runs GROUP BY etapa, modo) m ON m.id = r.id`,
  );
  const ultimas: ResumoImportacao["ultimas"] = {};
  for (const r of runs) (ultimas[r.etapa] ??= {})[r.modo] = { ...r, id: Number(r.id) };
  const [k] = await query<{ pendentes: number; bloqueiam: number }>(
    "SELECT COUNT(*) pendentes, COALESCE(SUM(bloqueia), 0) bloqueiam FROM import_conflicts WHERE resolucao = 'pendente'",
  );
  return {
    contas: { total: Number(c?.total ?? 0), comSenha: Number(c?.com_senha ?? 0), soGoogle: Number(c?.so_google ?? 0) },
    ultimas,
    conflitos: { pendentes: Number(k?.pendentes ?? 0), bloqueiam: Number(k?.bloqueiam ?? 0) },
  };
}
