// Conta apta a gerar AP social (docs/plano-quarto-amizades-retorno.md): ativa, com alguns dias de casa e um nível mínimo, para
// ninguém criar contas falsas só para colher prêmio de laço. Conta não apta interage normalmente, só não gera AP.
import { levelForXp } from "~/lib/nivel";
import { query } from "../db.server";
import { lerConfig } from "../economia/config.server";

export async function contaApta(userId: string): Promise<boolean> {
  const cfg = await lerConfig();
  const [c] = await query<{ xp: number | string | null }>(
    "SELECT w.xp FROM users u LEFT JOIN wallets w ON w.user_id = u.id WHERE u.id = ? AND u.status = 'ativo' AND u.created_at <= UTC_TIMESTAMP(3) - INTERVAL ? DAY",
    [userId, cfg["social.apto_dias"]],
  );
  return Boolean(c) && levelForXp(Number(c.xp ?? 0)) >= cfg["social.apto_nivel"];
}

/** Os dois do par precisam ser aptos para o par gerar AP. */
export const parApto = async (a: string, b: string) => (await contaApta(a)) && (await contaApta(b));
