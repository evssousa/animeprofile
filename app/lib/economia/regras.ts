// Regras da economia que não precisam de banco (docs/plano-economia-etapa2.md). Datas no fuso de Brasília.
import type { Config } from "./config-chaves";

const FMT = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" });
const diaDe = (d: Date) => FMT.format(d); // AAAA-MM-DD

/** Dia civil de Brasília de `agora`. */
export const diaBrasilia = (agora: Date) => diaDe(agora);

/** Segunda-feira (AAAA-MM-DD) da semana de Brasília de `agora`. */
export function inicioSemana(agora: Date): string {
  const [y, m, d] = diaDe(agora).split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() - ((dt.getUTCDay() + 6) % 7));
  return dt.toISOString().slice(0, 10);
}

/** Primeiro dia (AAAA-MM-DD) do mês de Brasília de `agora`. */
export const inicioMes = (agora: Date) => `${diaDe(agora).slice(0, 7)}-01`;

/** "premium_until" ainda vale? (`ate` vem do banco, UTC.) */
export function premiumAtivo(plano: string | null, ate: string | null, agora: Date) {
  return Boolean(plano) && Boolean(ate) && new Date(`${ate!.replace(" ", "T")}Z`).getTime() > agora.getTime();
}

/** Máximo de saves de sequência: o do plano (se ativo) ou o de quem não tem plano; nunca menos que 1. */
export function maxSaves(plano: string | null, ate: string | null, agora: Date, cfg: Config): number {
  const ativo = premiumAtivo(plano, ate, agora);
  const v = !ativo ? cfg["premium.saves_sem_plano"] : plano === "ouro" ? cfg["premium.saves_ouro"] : plano === "prata" ? cfg["premium.saves_prata"] : cfg["premium.saves_bronze"];
  return Math.max(1, v ?? 1);
}
