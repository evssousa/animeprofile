// O funil de cada peça: entradas, pedidos de cadastro, contas, quem usou o site, quem voltou e o que foi gasto.
import { BIO, PECAS, pecaDe, valorDaVisita, type Peca } from "~/lib/divulgacao/catalogo";
import { exec, query } from "../db.server";

export type Periodo = 7 | 28 | 0; // 0 = tudo

export type Resultado = Peca & { entradas: number; pedidos: number; contas: number; usaram: number; voltaram: number; gastoCents: number; custoCents: number | null };

/** Dia de Brasília, como o resto das contagens. */
const HOJE = "DATE(UTC_TIMESTAMP() - INTERVAL 3 HOUR)";
const porChave = (linhas: { k: string; n: number | string }[]) => new Map(linhas.map((l) => [l.k, Number(l.n)]));

export async function resultados(periodo: Periodo): Promise<Resultado[]> {
  const dias = periodo ? periodo - 1 : 36500;
  const desde = `(${HOJE} - INTERVAL ${dias} DAY)`;
  const todas = [...PECAS, BIO];
  const [entradas, pedidos, contas, totais, gastos] = await Promise.all([
    query<{ k: string; n: number }>(`SELECT value AS k, SUM(n) AS n FROM visit_dims WHERE dim = 'campanha' AND day >= ${desde} AND value IN (${todas.map(() => "?").join(",")}) GROUP BY value`, todas.map(valorDaVisita)),
    query<{ k: string; n: number }>(`SELECT code AS k, SUM(requests) AS n FROM campaign_signups WHERE day >= ${desde} GROUP BY code`),
    query<{ k: string; n: number; usaram: number; voltaram: number }>(
      `SELECT u.signup_campaign AS k, COUNT(*) AS n,
         SUM(EXISTS(SELECT 1 FROM sticker_pulls s WHERE s.user_id = u.id AND s.kind = 'gratis')
             OR EXISTS(SELECT 1 FROM check_ins c WHERE c.user_id = u.id)
             OR EXISTS(SELECT 1 FROM places l WHERE l.user_id = u.id AND l.kind = 'quarto' AND l.version > 0)) AS usaram,
         SUM(EXISTS(SELECT 1 FROM check_ins c WHERE c.user_id = u.id AND c.check_in_date > DATE(u.created_at - INTERVAL 3 HOUR))) AS voltaram
       FROM users u WHERE u.signup_campaign IS NOT NULL AND DATE(u.created_at - INTERVAL 3 HOUR) >= ${desde} GROUP BY u.signup_campaign`,
    ),
    // O custo por conta usa o total: o gasto não é digitado por dia.
    query<{ k: string; n: number }>("SELECT signup_campaign AS k, COUNT(*) AS n FROM users WHERE signup_campaign IS NOT NULL GROUP BY signup_campaign"),
    query<{ k: string; n: number }>("SELECT code AS k, spend_cents AS n FROM promo_pieces"),
  ]);
  const e = porChave(entradas), p = porChave(pedidos), t = porChave(totais), g = porChave(gastos);
  const c = new Map(contas.map((l) => [l.k, l]));
  return todas.map((x) => {
    const gastoCents = g.get(x.codigo) ?? 0;
    const total = t.get(x.codigo) ?? 0;
    return {
      ...x,
      entradas: e.get(valorDaVisita(x)) ?? 0,
      pedidos: p.get(x.codigo) ?? 0,
      contas: Number(c.get(x.codigo)?.n ?? 0),
      usaram: Number(c.get(x.codigo)?.usaram ?? 0),
      voltaram: Number(c.get(x.codigo)?.voltaram ?? 0),
      gastoCents,
      custoCents: gastoCents && total ? Math.round(gastoCents / total) : null,
    };
  });
}

/** Soma um valor gasto na peça. Negativo corrige um valor digitado errado (o total nunca fica abaixo de zero). */
export async function somarGasto(codigo: string, cents: number): Promise<boolean> {
  if (!pecaDe(codigo) || !Number.isInteger(cents) || !cents || Math.abs(cents) > 1_000_000_00) return false;
  await exec("INSERT INTO promo_pieces (code) VALUES (?) ON DUPLICATE KEY UPDATE code = code", [codigo]);
  await exec("UPDATE promo_pieces SET spend_cents = GREATEST(0, CAST(spend_cents AS SIGNED) + ?) WHERE code = ?", [cents, codigo]);
  return true;
}

/** Um pedido de cadastro que chegou por uma peça. Falha aqui nunca pode derrubar o cadastro. */
export async function contarPedido(codigo: string): Promise<void> {
  try {
    await exec(`INSERT INTO campaign_signups (day, code, requests) VALUES (${HOJE}, ?, 1) ON DUPLICATE KEY UPDATE requests = requests + 1`, [codigo]);
  } catch (e) {
    console.error("[divulgacao] pedido não contado:", (e as Error).message);
  }
}
