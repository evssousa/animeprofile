// Regras puras das Missões (docs/plano-missoes.md): chaves de período, repetição, estado, ordem e orçamento.
import type { Config } from "../economia/config-chaves";
import { diaCheckin } from "../economia/regras";
import { eventoPorTipo } from "./eventos";

export type Periodo = "diaria" | "semanal" | "unica";
export type EstadoMissao = "andamento" | "pronta" | "resgatada" | "bloqueada";

const soma = (dia: string, n: number) => {
  const [y, m, d] = dia.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};
/** Dias desde a segunda-feira da semana de `dia` (segunda = 0). */
const desdeSegunda = (dia: string) => (new Date(`${dia}T00:00:00Z`).getUTCDay() + 6) % 7;

/** Chave do dia lógico (a mesma virada do check-in). */
export const chaveDia = (agora: Date, hora: number) => diaCheckin(agora, hora);

/** `S-` + segunda-feira do dia lógico: domingo às 11h59 (virada 12h) ainda é a semana anterior; segunda 12h00 é a nova. */
export function chaveSemana(agora: Date, hora: number): string {
  const dia = diaCheckin(agora, hora);
  return `S-${soma(dia, -desdeSegunda(dia))}`;
}

export function chavePeriodo(periodo: Periodo, agora: Date, hora: number): string {
  return periodo === "diaria" ? chaveDia(agora, hora) : periodo === "semanal" ? chaveSemana(agora, hora) : "unica";
}

/** Quando a próxima semana começa (ISO): a próxima segunda-feira na hora da virada, Brasília (UTC−3 o ano todo). */
export function proximaViradaSemana(agora: Date, hora: number): string {
  const dia = diaCheckin(agora, hora);
  const proxima = soma(dia, 7 - desdeSegunda(dia));
  return new Date(Date.parse(`${proxima}T00:00:00Z`) + (hora + 3) * 3_600_000).toISOString();
}

export const REF_VALIDA = /^[A-Za-z0-9_.:-]{1,64}$/;

/** Chave de repetição do evento: `d:<dia>:<ref>`, `s:<ref>` ou `null` (livre). Ref inválida lança erro. */
export function chaveRepeticao(repeticao: "livre" | "ref_dia" | "ref_sempre", dia: string, ref?: string | null): string | null {
  if (repeticao === "livre") return null;
  if (!ref || !REF_VALIDA.test(ref)) throw new Error("ref inválida");
  return repeticao === "ref_dia" ? `d:${dia}:${ref}` : `s:${ref}`;
}

export function estadoDaMissao(m: { progresso: number; meta: number; concluida?: boolean; resgatada?: boolean; bloqueio?: string | null }): EstadoMissao {
  if (m.resgatada) return "resgatada";
  if (m.bloqueio) return "bloqueada";
  return m.concluida || m.progresso >= m.meta ? "pronta" : "andamento";
}

const GRUPO: Record<EstadoMissao, number> = { pronta: 0, andamento: 1, bloqueada: 2, resgatada: 3 };
/** Prontas, depois em andamento, depois bloqueadas e por último resgatadas; dentro de cada grupo, por `ordem` (sort_order). */
export function ordenar<T extends { estado: EstadoMissao; ordem: number }>(lista: readonly T[]): T[] {
  return [...lista].sort((a, b) => GRUPO[a.estado] - GRUPO[b.estado] || a.ordem - b.ordem);
}

export type MissaoCatalogo = { code: string; event: string; period: string; target: number; coins: number; xp: number; ativa: boolean };

/** Confere o catálogo: formato, evento existente, tipo `valor` só em única e os tetos (diárias + bônus; semanais). */
export function validarOrcamento(missoes: readonly MissaoCatalogo[], cfg: Config): string[] {
  const erros: string[] = [];
  const codigos = new Set<string>();
  for (const m of missoes) {
    if (!/^[a-z0-9_]{3,40}$/.test(m.code)) erros.push(`Código inválido: ${m.code}.`);
    if (codigos.has(m.code)) erros.push(`Código repetido: ${m.code}.`);
    codigos.add(m.code);
    const ev = eventoPorTipo(m.event);
    if (!ev) erros.push(`${m.code}: o tipo de evento "${m.event}" não existe.`);
    if (!["diaria", "semanal", "unica"].includes(m.period)) erros.push(`${m.code}: período inválido.`);
    if (!Number.isInteger(m.target) || m.target < 1) erros.push(`${m.code}: a meta precisa ser pelo menos 1.`);
    if (ev?.modo === "valor" && m.period !== "unica") erros.push(`${m.code}: missão de "${ev.rotulo}" só pode ser única.`);
  }
  const ativas = missoes.filter((m) => m.ativa);
  const soma = (p: Periodo, campo: "coins" | "xp") => ativas.filter((m) => m.period === p).reduce((s, m) => s + m[campo], 0);
  const ap = soma("diaria", "coins") + cfg["missoes.bonus_dia_coins"];
  const xp = soma("diaria", "xp") + cfg["missoes.bonus_dia_xp"];
  if (ap > cfg["missoes.teto_diario_ap"]) erros.push(`As diárias mais o bônus pagam ${ap} AP por dia, acima do teto de ${cfg["missoes.teto_diario_ap"]}.`);
  if (xp > cfg["missoes.teto_diario_xp"]) erros.push(`As diárias mais o bônus pagam ${xp} XP por dia, acima do teto de ${cfg["missoes.teto_diario_xp"]}.`);
  const semanal = soma("semanal", "coins");
  if (semanal > cfg["missoes.teto_semanal_ap"]) erros.push(`As semanais pagam ${semanal} AP, acima do teto de ${cfg["missoes.teto_semanal_ap"]}.`);
  return erros;
}
