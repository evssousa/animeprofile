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

// ---- Check-in ----

/** Dia lógico do check-in: o dia de Brasília deslocado pela hora de virada (padrão 12: o dia vira ao meio-dia). */
export const diaCheckin = (agora: Date, viradaHora: number) => diaBrasilia(new Date(agora.getTime() - viradaHora * 3_600_000));

const soma = (dia: string, n: number) => {
  const [y, m, d] = dia.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};
const diasEntre = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);

/** Quando o próximo dia lógico começa (ISO). Brasília está em UTC−3 o ano todo (sem horário de verão desde 2019). */
export function proximaVirada(agora: Date, viradaHora: number): string {
  const amanha = soma(diaCheckin(agora, viradaHora), 1);
  return new Date(Date.parse(`${amanha}T00:00:00Z`) + (viradaHora + 3) * 3_600_000).toISOString();
}

export const CICLO = 30;
/** Dia dentro do ciclo de 30 (o dia 31 da sequência vale como 1). */
export const diaDoCiclo = (seq: number) => ((Math.max(1, seq) - 1) % CICLO) + 1;

export function recompensaDoDia(diaCiclo: number, cfg: Config) {
  return { coins: cfg["checkin.base_coins"] + diaCiclo * cfg["checkin.coins_por_dia"], xp: cfg["checkin.base_xp"] + diaCiclo * cfg["checkin.xp_por_dia"] };
}

/** Multiplicador dos AP Coins do dia (1 sem Premium ativo). */
export function multiplicadorPremium(plano: string | null, ate: string | null, agora: Date, cfg: Config): number {
  if (!premiumAtivo(plano, ate, agora)) return 1;
  const pct = plano === "ouro" ? cfg["premium.mult_ouro_pct"] : plano === "prata" ? cfg["premium.mult_prata_pct"] : cfg["premium.mult_bronze_pct"];
  return (pct ?? 100) / 100;
}

export type EntradaSequencia = {
  ultimo: string | null; // dia lógico do último check-in
  seq: number;
  saves: number; // grátis
  comprados: number;
  hoje: string;
  corte: string; // AAAA-MM-DD: quem parou até aqui não perde a sequência pelos dias do site fora do ar
  maxSeq: number;
};

/** Sequência importada do site antigo ainda viva no corte (os dias parados até o corte cabem nos saves)? Quem já tinha quebrado recomeça no dia 1. */
function guardadaViva(e: EntradaSequencia): boolean {
  return Boolean(e.ultimo) && e.ultimo! <= e.corte && e.seq > 0 && diasEntre(e.ultimo!, e.corte) - 1 <= e.saves + e.comprados;
}

/** "nova" = nunca resgatou (ou a sequência antiga já tinha quebrado antes do corte); "guardada" = sequência importada ainda viva, sem resgate no site novo; null = já joga aqui. */
export function inicioJornada(e: EntradaSequencia): "nova" | "guardada" | null {
  if (!e.ultimo) return "nova";
  if (e.ultimo > e.corte) return null;
  return guardadaViva(e) ? "guardada" : "nova";
}

/** O que acontece com a sequência ao resgatar hoje. Até o 1º resgate no site novo nada corre: dias fora não contam, saves não gastam. */
export function calcularSequencia(e: EntradaSequencia) {
  let nova: number;
  let savesDepois = e.saves;
  let compradosDepois = e.comprados;
  let savesUsados = 0;
  let perdeu = false;
  let faltou = 0;
  if (!e.ultimo) nova = 1;
  else if (e.ultimo <= e.corte) nova = guardadaViva(e) ? e.seq + 1 : 1;
  else {
    faltou = Math.max(0, diasEntre(e.ultimo, e.hoje) - 1);
    if (faltou <= 0) nova = e.seq + 1;
    else if (e.saves + e.comprados >= faltou) {
      savesUsados = faltou;
      const gratis = Math.min(faltou, e.saves);
      savesDepois = e.saves - gratis;
      compradosDepois = e.comprados - (faltou - gratis);
      nova = e.seq + 1;
    } else {
      savesDepois = 0;
      compradosDepois = 0;
      perdeu = true;
      nova = 1;
    }
  }
  if (nova > e.maxSeq) nova = 1;
  return { nova, savesDepois, compradosDepois, savesUsados, perdeu, faltou };
}

/** Sequência a mostrar no topo: 0 se já se perdeu e nenhum save cobre. */
export function sequenciaVisivel(e: EntradaSequencia): number {
  if (!e.ultimo || e.seq <= 0) return 0;
  if (e.ultimo <= e.corte) return guardadaViva(e) ? e.seq : 0;
  const faltou = diasEntre(e.ultimo, e.hoje) - 1;
  if (faltou <= 0) return e.seq;
  return e.saves + e.comprados >= faltou ? e.seq : 0;
}

/** Marcos do dia: save nos dias 7, 14 e 21 (Premium), AP extra no dia 30 do ciclo e em 365 dias seguidos. */
export function marcoDoDia(diaCiclo: number, seq: number, premium: boolean, cfg: Config) {
  return {
    save: premium && [7, 14, 21].includes(diaCiclo),
    marco7: [7, 14, 21].includes(diaCiclo),
    coins30: diaCiclo === CICLO ? cfg["checkin.marco30_coins"] : 0,
    ano: seq === 365,
    coinsAno: seq === 365 ? cfg["checkin.marco365_coins"] : 0,
  };
}

/**
 * Próximo marco que paga algo, a partir de hoje (se ainda não resgatou) ou de amanhã (se já resgatou).
 * `faltam` = dias de resgate até lá (0 = é hoje). Dias 7/14/21 só contam com Premium (save); 30 paga AP; 365 seguidos paga AP e emblema.
 */
export function proximoMarco(diaCiclo: number, seq: number, premium: boolean, cfg: Config, jaFeito: boolean) {
  const primeiro = jaFeito ? 1 : 0;
  for (let k = primeiro; k <= CICLO; k++) {
    const d = ((diaCiclo - 1 + k) % CICLO) + 1;
    const s = seq + k;
    if (s === 365) return { dia: d, faltam: k - primeiro, coins: cfg["checkin.marco365_coins"], save: false, ano: true };
    if (d === CICLO) return { dia: d, faltam: k - primeiro, coins: cfg["checkin.marco30_coins"], save: false, ano: false };
    if (premium && [7, 14, 21].includes(d)) return { dia: d, faltam: k - primeiro, coins: 0, save: true, ano: false };
  }
  return { dia: CICLO, faltam: 0, coins: cfg["checkin.marco30_coins"], save: false, ano: false };
}

/** Quantos saves faltam comprar para cobrir `faltou` dias; null se nem no máximo do plano dá (ou nada a comprar). */
export function savesParaSalvar(faltou: number, tem: number, max: number): number | null {
  if (faltou <= 0 || faltou > max) return null;
  const falta = faltou - tem;
  return falta > 0 ? falta : null;
}

/** AAAAMMDD (corte da configuração) → AAAA-MM-DD. */
export const corteIso = (n: number) => `${String(n).slice(0, 4)}-${String(n).slice(4, 6)}-${String(n).slice(6, 8)}`;

// ---- Baú do dia ----
export type NivelBau = "comum" | "bom" | "incomum" | "raro" | "lendario";
export type PremioBau = { nivel: NivelBau; coins: number; xp: number };

/** Tabela do baú com os números da configuração: chance em pontos-base (de 10.000) e prêmio de cada nível. */
export function tabelaBau(cfg: Config): (PremioBau & { bp: number })[] {
  const comum = cfg["bau.comum_bp"], bom = cfg["bau.bom_bp"], incomum = cfg["bau.incomum_bp"], raro = cfg["bau.raro_bp"];
  return [
    { nivel: "comum", bp: comum, coins: cfg["bau.comum_coins"], xp: 0 },
    { nivel: "bom", bp: bom, coins: 0, xp: cfg["bau.bom_xp"] },
    { nivel: "incomum", bp: incomum, coins: cfg["bau.incomum_coins"], xp: cfg["bau.incomum_xp"] },
    { nivel: "raro", bp: raro, coins: cfg["bau.raro_coins"], xp: 0 },
    { nivel: "lendario", bp: Math.max(0, 10000 - comum - bom - incomum - raro), coins: cfg["bau.lendario_coins"], xp: 0 },
  ];
}

/** `roll` é um inteiro de 0 a 9999 (sorteado no servidor). Sem multiplicador Premium. */
export function sortearBau(roll: number, cfg: Config): PremioBau {
  let acumulado = 0;
  const tabela = tabelaBau(cfg);
  for (const t of tabela) {
    acumulado += t.bp;
    if (roll < acumulado) return { nivel: t.nivel, coins: t.coins, xp: t.xp };
  }
  const l = tabela[4];
  return { nivel: "lendario", coins: l.coins, xp: l.xp };
}
