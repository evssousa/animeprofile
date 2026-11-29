// O que cada etapa recebe do runner (docs/plano-contas-fase2.md, 2.1).
import type { PoolConnection } from "mysql2/promise";
import type { EtapaId } from "./etapas";

export type Contagem = { origem: number; criar: number; atualizar: number; pular: number; orfaos: number; conflitos: number };
export const contagemVazia = (): Contagem => ({ origem: 0, criar: 0, atualizar: 0, pular: 0, orfaos: 0, conflitos: 0 });

export type Nivel = "info" | "aviso" | "erro";
export type Resolucao = "pendente" | "pular" | "renomear" | "manter" | "aceito";

export type ConflitoNovo = { tipo: string; origemId: string; detalhe?: Record<string, unknown>; bloqueia: boolean; valor?: string };

export type Ctx = {
  conn: PoolConnection;
  etapa: EtapaId;
  ensaio: boolean;
  runId: number;
  /** Hora da execução (UTC, "YYYY-MM-DD HH:MM:SS.mmm"); gravada em `imported_at` de toda linha tocada. */
  inicio: string;
  log: (nivel: Nivel, msg: string, ref?: string) => Promise<void>;
  progresso: (feitos: number, total: number, fase: string) => Promise<void>;
  /** Registra o conflito (se ainda não existir) e devolve a resolução atual. */
  conflito: (c: ConflitoNovo) => Promise<{ resolucao: Resolucao; valor: string | null }>;
  /** Resumo por tabela destino (vai para import_runs.resumo e para a conferência). */
  resumo: Record<string, Contagem>;
  /** Informações extras do resumo (ex.: contas com senha, só Google). */
  extras: Record<string, number>;
};
