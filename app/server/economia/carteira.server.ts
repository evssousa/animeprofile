// A porta única da carteira (docs/plano-economia-etapa2.md, "Regras do banco"): toda mudança de AP Coins, Rubis, XP e saves
// passa por `operacao`. Transação com a carteira travada (FOR UPDATE), chave única por operação (repetir devolve o mesmo
// resultado, sem pagar de novo) e uma linha do extrato (`wallet_ledger`) para cada moeda mexida.
import type { PoolConnection } from "mysql2/promise";
import { premiumLigado } from "./premium.server";
import { levelForXp } from "~/lib/nivel";
import type { Config } from "~/lib/economia/config-chaves";
import { inicioMes, inicioSemana, maxSaves } from "~/lib/economia/regras";
import { exec, query, tx } from "../db.server";
import { notificar } from "../notificacoes/notificacoes.server";
import { lerConfig } from "./config.server";
import { pagarNiveisPendentes } from "./niveis.server";

export type Carteira = {
  ap_coins: number;
  rubis: number;
  xp: number;
  level: number;
  streak_days: number;
  last_check_in: string | null;
  max_streak_days: number;
  streak_saves: number;
  bought_streak_saves: number;
  premium_until: string | null;
  premium_plan: string | null;
  total_coins_earned: number;
  total_rubis_spent: number;
  weekly_xp: number;
  weekly_coins: number;
  weekly_period_start: string | null;
  monthly_xp: number;
  monthly_coins: number;
  monthly_period_start: string | null;
};

export type Moeda = "ap" | "rubi" | "xp" | "save";

export class SaldoInsuficiente extends Error {
  constructor(
    public moeda: "ap" | "rubi",
    public falta: number,
  ) {
    super(`Saldo insuficiente de ${moeda}: faltam ${falta}`);
  }
}

/** Erro de regra com texto para o usuário e status HTTP (409 já feito/sem saldo, 429 limite...). */
export class ErroEconomia extends Error {
  constructor(
    public codigo: string,
    mensagem: string,
    public status = 409,
  ) {
    super(mensagem);
  }
}

export type Ctx = {
  conn: PoolConnection;
  userId: string;
  opId: number;
  carteira: Carteira;
  cfg: Config;
  agora: Date;
  /** Sistema Premium aberto para a conta. Desligado: a carteira chega sem plano e os Rubis viram AP (lib/economia/rubis.ts). */
  premium: boolean;
  creditar(moeda: "ap" | "rubi" | "xp", n: number, source: string): Promise<void>;
  debitar(moeda: "ap" | "rubi", n: number, source: string): Promise<void>;
  /** Devolve AP que a pessoa já tinha gasto (venda de móvel): volta ao saldo sem contar como ganho (pódio, totais da semana e do mês). */
  devolver(n: number, source: string): void;
  /** Dá até `n` saves, respeitando o máximo do plano; devolve quantos entraram (o resto se perde). */
  darSave(n: number, source: string, comprado?: boolean): Promise<number>;
  /** Gasta saves (os grátis antes dos comprados). */
  gastarSaves(n: number, source: string): void;
  notificar(type: string, message: string, link?: string | null, ator?: string | null): Promise<void>;
};

type Linha = { currency: Moeda; delta: number; balance_after: number; source: string };

const COLUNAS: (keyof Carteira)[] = [
  "ap_coins", "rubis", "xp", "level", "streak_days", "last_check_in", "max_streak_days", "streak_saves", "bought_streak_saves",
  "total_coins_earned", "total_rubis_spent", "weekly_xp", "weekly_coins", "weekly_period_start", "monthly_xp", "monthly_coins", "monthly_period_start",
];
const NUMERICAS = new Set<keyof Carteira>(COLUNAS.filter((c) => !["last_check_in", "weekly_period_start", "monthly_period_start"].includes(c)));

function lerCarteira(row: Record<string, unknown>): Carteira {
  const c = { ...row } as Record<string, unknown>;
  for (const k of NUMERICAS) c[k] = Number(c[k] ?? 0);
  return c as unknown as Carteira;
}

/** Zera os acumulados da semana/mês quando virou o período (segunda-feira e dia 1, em Brasília). */
function rolarPeriodos(c: Carteira, agora: Date) {
  const sem = inicioSemana(agora);
  if (c.weekly_period_start !== sem) {
    c.weekly_xp = 0;
    c.weekly_coins = 0;
    c.weekly_period_start = sem;
  }
  const mes = inicioMes(agora);
  if (c.monthly_period_start !== mes) {
    c.monthly_xp = 0;
    c.monthly_coins = 0;
    c.monthly_period_start = mes;
  }
}

export type Resultado<T> = { resultado: T; repetido: boolean };

/**
 * Roda `regra` como uma operação única. `idemKey` repetida devolve o resultado guardado (`repetido: true`) sem rodar a regra.
 * A regra lê o estado com FOR UPDATE; o que ela lançar desfaz tudo (saldo, extrato, a própria operação).
 */
export async function operacao<T>(userId: string, kind: string, idemKey: string, regra: (ctx: Ctx) => Promise<T>, agora = new Date()): Promise<Resultado<T>> {
  const cfg = await lerConfig(); // antes da transação: não prende duas conexões do pool
  const premium = await premiumLigado(userId);
  return tx(async (conn) => {
    const travar = () => query<Record<string, unknown>>("SELECT * FROM wallets WHERE user_id = ? FOR UPDATE", [userId], conn);
    let [w] = await travar();
    if (!w) {
      // Só quando falta: com a carteira já criada, o INSERT IGNORE prende a linha para leitura e dois pedidos juntos da mesma pessoa se travavam.
      await exec("INSERT IGNORE INTO wallets (user_id) VALUES (?)", [userId], conn);
      [w] = await travar();
    }
    const [antes] = await query<{ result: string | null }>("SELECT result FROM economy_ops WHERE idem_key = ? FOR UPDATE", [idemKey], conn);
    if (antes) return { resultado: (antes.result ? JSON.parse(antes.result) : null) as T, repetido: true };

    const carteira = lerCarteira(w);
    if (!premium) Object.assign(carteira, { premium_plan: null, premium_until: null }); // só na memória: o plano não é regravado
    const { insertId: opId } = await exec("INSERT INTO economy_ops (user_id, kind, idem_key) VALUES (?, ?, ?)", [userId, kind, idemKey], conn);
    const linhas: Linha[] = [];

    const ctx: Ctx = {
      conn, userId, opId, carteira, cfg, agora, premium,
      async creditar(moeda, n, source) {
        if (!Number.isInteger(n) || n < 0) throw new Error("Valor de crédito inválido");
        if (n === 0) return;
        if (moeda === "ap") {
          rolarPeriodos(carteira, agora);
          carteira.ap_coins += n;
          carteira.total_coins_earned += n;
          carteira.weekly_coins += n;
          carteira.monthly_coins += n;
          linhas.push({ currency: "ap", delta: n, balance_after: carteira.ap_coins, source });
        } else if (moeda === "rubi") {
          carteira.rubis += n;
          linhas.push({ currency: "rubi", delta: n, balance_after: carteira.rubis, source });
        } else {
          rolarPeriodos(carteira, agora);
          carteira.xp += n;
          carteira.weekly_xp += n;
          carteira.monthly_xp += n;
          linhas.push({ currency: "xp", delta: n, balance_after: carteira.xp, source });
          const nivel = levelForXp(carteira.xp);
          if (nivel > carteira.level) {
            carteira.level = nivel;
            await pagarNiveisPendentes(ctx, nivel);
          }
        }
      },
      async debitar(moeda, n, source) {
        if (!Number.isInteger(n) || n < 0) throw new Error("Valor de débito inválido");
        if (n === 0) return;
        const saldo = moeda === "ap" ? carteira.ap_coins : carteira.rubis;
        if (saldo < n) throw new SaldoInsuficiente(moeda, n - saldo);
        if (moeda === "ap") carteira.ap_coins -= n;
        else {
          carteira.rubis -= n;
          carteira.total_rubis_spent += n;
        }
        linhas.push({ currency: moeda, delta: -n, balance_after: moeda === "ap" ? carteira.ap_coins : carteira.rubis, source });
      },
      devolver(n, source) {
        if (!Number.isInteger(n) || n < 0) throw new Error("Valor de devolução inválido");
        if (n === 0) return;
        carteira.ap_coins += n;
        linhas.push({ currency: "ap", delta: n, balance_after: carteira.ap_coins, source });
      },
      async darSave(n, source, comprado = false) {
        const max = maxSaves(carteira.premium_plan, carteira.premium_until, agora, cfg);
        const entram = Math.max(0, Math.min(n, max - carteira.streak_saves - carteira.bought_streak_saves));
        if (entram > 0) {
          if (comprado) carteira.bought_streak_saves += entram;
          else carteira.streak_saves += entram;
          linhas.push({ currency: "save", delta: entram, balance_after: carteira.streak_saves + carteira.bought_streak_saves, source });
        }
        return entram;
      },
      gastarSaves(n, source) {
        const gratis = Math.min(n, carteira.streak_saves);
        carteira.streak_saves -= gratis;
        carteira.bought_streak_saves = Math.max(0, carteira.bought_streak_saves - (n - gratis));
        if (n > 0) linhas.push({ currency: "save", delta: -n, balance_after: carteira.streak_saves + carteira.bought_streak_saves, source });
      },
      notificar: (type, message, link, ator) => notificar(conn, userId, { type, message, link, ator }),
    };

    const resultado = await regra(ctx);

    for (const l of linhas) {
      await exec("INSERT INTO wallet_ledger (op_id, user_id, currency, delta, balance_after, source) VALUES (?, ?, ?, ?, ?, ?)", [opId, userId, l.currency, l.delta, l.balance_after, l.source], conn);
    }
    const sets = COLUNAS.map((c) => `${c} = ?`).join(", ");
    await exec(`UPDATE wallets SET ${sets} WHERE user_id = ?`, [...COLUNAS.map((c) => carteira[c]), userId], conn);
    await exec("UPDATE economy_ops SET result = ? WHERE id = ?", [JSON.stringify(resultado ?? null), opId], conn);
    return { resultado, repetido: false };
  });
}

/** Últimas linhas do extrato (ficha do usuário no painel). */
export async function extrato(userId: string, limite = 20) {
  return query<{ created_at: string; source: string; currency: Moeda; delta: number; balance_after: number }>(
    "SELECT created_at, source, currency, delta, balance_after FROM wallet_ledger WHERE user_id = ? ORDER BY id DESC LIMIT ?",
    [userId, limite],
  );
}
