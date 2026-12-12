// Laços do Quarto Otaku (docs/plano-quarto-lacos-loja.md): cada dupla que interage ganha pontos de laço, sobe de nível (com
// prêmio para os dois e interações liberadas) e mantém uma sequência de dias em que OS DOIS interagiram. Puro: o servidor
// grava, a tela mostra, os testes conferem.
import type { TipoInteracao } from "./interacoes";

/** Resumo do laço visto por um dos dois (janela de interação, hub). */
export type LacoVisto = {
  nivel: number; nome: string; pontos: number; proximo: string | null; falta: number; fracao: number;
  sequencia: number; estado: "viva" | "risco" | "nenhuma"; faltaEu: boolean; faltaOutro: boolean; melhor: number;
  estrelas: number;
  /** false = a amizade ainda falta: o laço para em Colegas, sem prêmio de sequência (docs/plano-quarto-amizades-retorno.md). */
  amigos: boolean;
};

export type NivelLaco = { n: number; id: string; nome: string; min: number; premio: number };

/** Pontos: 1 por interação (+1 quando retribui). O limite de 3 por pessoa por dia faz Nakama levar umas duas semanas. */
export const NIVEIS_LACO: readonly NivelLaco[] = [
  { n: 0, id: "conhecidos", nome: "Conhecidos", min: 0, premio: 0 },
  { n: 1, id: "colegas", nome: "Colegas", min: 5, premio: 5 },
  { n: 2, id: "parceiros", nome: "Parceiros", min: 15, premio: 15 },
  { n: 3, id: "melhores", nome: "Melhores amigos", min: 35, premio: 30 },
  { n: 4, id: "nakama", nome: "Nakama", min: 70, premio: 60 },
] as const;

/** Dias seguidos que pagam AP aos dois (uma vez na vida por dupla; valores em economy_config, social.marco_N). */
export const MARCOS_SEQUENCIA = [3, 7, 14, 30] as const;

/** O marco que a sequência acabou de cruzar, se cruzou algum. */
export const marcoAtingido = (antes: number, depois: number): number | null => MARCOS_SEQUENCIA.find((m) => antes < m && m <= depois) ?? null;

/** Uma estrela a cada 30 dias seguidos, até 5 (o banco guarda o máximo já alcançado). */
export const estrelasPara = (seq: number) => Math.min(5, Math.floor(seq / 30));

export function nivelDoLaco(pontos: number): NivelLaco {
  let atual = NIVEIS_LACO[0];
  for (const n of NIVEIS_LACO) if (pontos >= n.min) atual = n;
  return atual;
}

/** Progresso até o próximo nível (0 a 1; 1 no último). */
export function progressoLaco(pontos: number): { nivel: NivelLaco; proximo: NivelLaco | null; falta: number; fracao: number } {
  const nivel = nivelDoLaco(pontos);
  const proximo = NIVEIS_LACO[nivel.n + 1] ?? null;
  if (!proximo) return { nivel, proximo: null, falta: 0, fracao: 1 };
  return { nivel, proximo, falta: proximo.min - pontos, fracao: (pontos - nivel.min) / (proximo.min - nivel.min) };
}

/** Nível de laço que libera cada interação (as que não estão aqui valem desde Conhecidos). */
export const LIBERA_EM: Partial<Record<TipoInteracao, number>> = { danca: 1, batalha: 2, coracao: 3 };

export const liberada = (tipo: TipoInteracao, nivel: number) => nivel >= (LIBERA_EM[tipo] ?? 0);

// ---------- amizade (os dois se seguem) ----------

/** Sem amizade o laço para aqui (Colegas); os pontos continuam somando, guardados. */
export const NIVEL_MAX_SEM_AMIZADE = 1;

/** O nível que os pontos valem para a dupla. */
export const nivelEfetivo = (pontos: number, amigos: boolean) => (amigos ? nivelDoLaco(pontos).n : Math.min(nivelDoLaco(pontos).n, NIVEL_MAX_SEM_AMIZADE));

/** O nível que aparece: nunca abaixo do já gravado (deixar de seguir não tira nível). */
export const nivelVisto = (pontos: number, gravado: number, amigos: boolean) => Math.max(gravado, nivelEfetivo(pontos, amigos));

export const soEntreAmigos = (tipo: TipoInteracao) => (LIBERA_EM[tipo] ?? 0) > NIVEL_MAX_SEM_AMIZADE;

export const podeUsar = (tipo: TipoInteracao, nivel: number, amigos: boolean) => liberada(tipo, nivel) && (amigos || !soEntreAmigos(tipo));

/** Progresso a partir do nível que aparece (os pontos podem já passar do próximo, quando falta a amizade). */
export function progressoNoNivel(pontos: number, n: number) {
  const nivel = NIVEIS_LACO[n] ?? NIVEIS_LACO[0];
  const proximo = NIVEIS_LACO[nivel.n + 1] ?? null;
  if (!proximo) return { nivel, proximo, falta: 0, fracao: 1 };
  return { nivel, proximo, falta: Math.max(0, proximo.min - pontos), fracao: Math.min(1, Math.max(0, (pontos - nivel.min) / (proximo.min - nivel.min))) };
}

// ---------- sequência de dias ----------

/** Dia (AAAA-MM-DD) em Brasília. */
export const diaBR = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(d);

export function diaAnterior(dia: string): string {
  const d = new Date(`${dia}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

/** Estado da dupla (a < b pelos ids): último dia em que cada um mandou e a sequência fechada até `dia`. */
export type EstadoSequencia = { seq: number; dia: string | null; ultA: string | null; ultB: string | null; melhor: number };

/** Aplica uma interação de `quem` em `hoje`: o dia conta quando os dois mandaram nele; dia seguido soma, buraco recomeça. */
export function passoSequencia(e: EstadoSequencia, quem: "a" | "b", hoje: string): EstadoSequencia {
  const out = { ...e, ultA: quem === "a" ? hoje : e.ultA, ultB: quem === "b" ? hoje : e.ultB };
  if (out.ultA !== hoje || out.ultB !== hoje || e.dia === hoje) return out;
  out.seq = e.dia === diaAnterior(hoje) ? e.seq + 1 : 1;
  out.dia = hoje;
  out.melhor = Math.max(e.melhor, out.seq);
  return out;
}

/** Como a sequência está vista em `hoje`: viva (fechou hoje), em risco (fechou ontem; falta alguém hoje) ou acabou (0). */
export function situacaoSequencia(e: EstadoSequencia, hoje: string, euSouA: boolean): { dias: number; estado: "viva" | "risco" | "nenhuma"; faltaEu: boolean; faltaOutro: boolean } {
  const minha = euSouA ? e.ultA : e.ultB;
  const dele = euSouA ? e.ultB : e.ultA;
  if (e.dia === hoje) return { dias: e.seq, estado: "viva", faltaEu: false, faltaOutro: false };
  if (e.dia === diaAnterior(hoje) && e.seq > 0) return { dias: e.seq, estado: "risco", faltaEu: minha !== hoje, faltaOutro: dele !== hoje };
  return { dias: 0, estado: "nenhuma", faltaEu: minha !== hoje, faltaOutro: dele !== hoje };
}

/** Pontos de uma interação: 1, ou 2 quando retribui (a pessoa mandou para mim nas últimas 24 h depois da minha última). */
export const pontosDaInteracao = (retribui: boolean) => (retribui ? 2 : 1);
