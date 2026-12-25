// Regras puras do Ranking (docs/plano-ranking.md): filtros do endereço, início do período e textos.
import { diaCheckin } from "./economia/regras";

export type Metrica = "xp" | "checkin" | "colecao";
export type Periodo = "semana" | "mes" | "geral";
export type Escopo = "todos" | "seguindo";
export type Filtros = { metrica: Metrica; periodo: Periodo; escopo: Escopo };

export const METRICAS: readonly Metrica[] = ["xp", "checkin", "colecao"];
export const PERIODOS: readonly Periodo[] = ["semana", "mes", "geral"];
export const TOP = 100;

/** Colecionador só tem Geral (o poder da coleção não tem histórico por período). */
export const temPeriodo = (m: Metrica) => m !== "colecao";

/** Lê `?m=&p=&q=` e devolve filtros válidos (o que vier errado vira o padrão: XP da semana, todos). */
export function lerFiltros(params: URLSearchParams): Filtros {
  const m = params.get("m");
  const p = params.get("p");
  const metrica: Metrica = METRICAS.includes(m as Metrica) ? (m as Metrica) : "xp";
  const periodo: Periodo = !temPeriodo(metrica) ? "geral" : PERIODOS.includes(p as Periodo) ? (p as Periodo) : "semana";
  return { metrica, periodo, escopo: params.get("q") === "seguindo" ? "seguindo" : "todos" };
}

/** Endereço com os filtros; os valores padrão ficam fora para o link sair limpo. */
export function linkFiltros(f: Filtros): string {
  const sp = new URLSearchParams();
  if (f.metrica !== "xp") sp.set("m", f.metrica);
  if (temPeriodo(f.metrica) && f.periodo !== "semana") sp.set("p", f.periodo);
  if (f.escopo === "seguindo") sp.set("q", "seguindo");
  const s = sp.toString();
  return s ? `/ranking?${s}` : "/ranking";
}

const soma = (dia: string, n: number) => {
  const [y, m, d] = dia.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};

/**
 * Início do período no dia lógico do check-in (a mesma virada das missões): `dia` (AAAA-MM-DD, para `check_ins`) e
 * `utc` (instante "AAAA-MM-DD HH:MM:SS" em UTC, para o extrato). Brasília é UTC−3 o ano todo. Geral devolve null.
 */
export function inicioPeriodo(periodo: Periodo, agora: Date, hora: number): { dia: string; utc: string } | null {
  if (periodo === "geral") return null;
  const hoje = diaCheckin(agora, hora);
  const dia = periodo === "mes" ? `${hoje.slice(0, 7)}-01` : soma(hoje, -((new Date(`${hoje}T00:00:00Z`).getUTCDay() + 6) % 7));
  const utc = new Date(Date.parse(`${dia}T00:00:00Z`) + (hora + 3) * 3_600_000).toISOString().slice(0, 19).replace("T", " ");
  return { dia, utc };
}

/** Ontem no dia lógico: a sequência só conta no Geral se o último check-in foi hoje ou ontem. */
export const ontemLogico = (agora: Date, hora: number) => soma(diaCheckin(agora, hora), -1);

/** Unidade mostrada ao lado do número. */
export function unidade(m: Metrica, p: Periodo, n = 2): string {
  if (m === "xp") return "XP";
  if (m === "colecao") return "de poder";
  if (p === "geral") return n === 1 ? "dia seguido" : "dias seguidos";
  return n === 1 ? "check-in" : "check-ins";
}

/** Título do pódio. */
export const TITULOS: Record<Metrica, Record<Periodo, string>> = {
  xp: { semana: "Mais XP na semana", mes: "Mais XP no mês", geral: "Mais XP de todos os tempos" },
  checkin: { semana: "Mais check-ins na semana", mes: "Mais check-ins no mês", geral: "Maiores sequências" },
  colecao: { semana: "Coleções mais poderosas", mes: "Coleções mais poderosas", geral: "Coleções mais poderosas" },
};

export const DICAS: Record<Metrica, Record<Periodo, string>> = {
  xp: {
    semana: "XP ganho nesta semana, que começa toda segunda-feira na virada do check-in.",
    mes: "XP ganho neste mês, desde o dia 1.",
    geral: "Todo o XP acumulado, inclusive o que veio do site antigo.",
  },
  checkin: {
    semana: "Quantos check-ins a pessoa fez nesta semana.",
    mes: "Quantos check-ins a pessoa fez neste mês.",
    geral: "A sequência atual de check-ins (só conta se o último foi hoje ou ontem).",
  },
  colecao: {
    semana: "",
    mes: "",
    geral: "Poder da coleção de figurinhas: raridade e estrelas de cada uma.",
  },
};

/** Quanto falta para passar quem está logo acima (empate não passa: precisa de 1 a mais). */
export const faltaParaPassar = (meu: number, acima: number) => Math.max(1, acima - meu + 1);
