// Números da economia que aparecem no topo de quem está logado (sequência de check-in, AP Coins, Rubis e nível), como no site antigo.
// Lê `wallets` (saldos importados do site antigo). O administrador das variáveis (id "admin") não tem carteira: começa do zero.
import { levelForXp, progressoNivel } from "~/lib/nivel";
import { query } from "./db.server";
import type { Viewer } from "./auth/viewer.server";

export type EconomiaTopo = { sequencia: number; apCoins: number; rubis: number; nivel: number; xp: number; xpProximo: number };

const VAZIA: EconomiaTopo = { sequencia: 0, apCoins: 0, rubis: 0, nivel: 1, xp: 0, xpProximo: 100 };

export async function economiaDoUsuario(viewer: Viewer): Promise<EconomiaTopo> {
  if (viewer.id === "admin") return VAZIA;
  try {
    const [w] = await query<{ ap_coins: number; rubis: number; xp: number; level: number; streak_days: number }>(
      "SELECT ap_coins, rubis, xp, level, streak_days FROM wallets WHERE user_id = ?",
      [viewer.id],
    );
    if (!w) return VAZIA;
    const nivel = levelForXp(Number(w.xp)); // o nível sai do XP (a coluna level pode estar atrasada)
    return { sequencia: Number(w.streak_days), apCoins: Number(w.ap_coins), rubis: Number(w.rubis), nivel, ...progressoNivel(Number(w.xp), nivel) };
  } catch {
    return VAZIA;
  }
}
