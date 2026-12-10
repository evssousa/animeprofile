// Números da economia que aparecem no topo de quem está logado (sequência de check-in, AP Coins, Rubis e nível), como no site antigo.
// Lê `wallets` (saldos importados do site antigo). O administrador das variáveis (id "admin") não tem carteira: começa do zero.
import { levelForXp, progressoNivel } from "~/lib/nivel";
import { corteIso, diaCheckin, sequenciaVisivel } from "~/lib/economia/regras";
import { lerConfig } from "./economia/config.server";
import { query } from "./db.server";
import { contarNaoLidas } from "./notificacoes/notificacoes.server";
import type { Viewer } from "./auth/viewer.server";
import { abertoParaConta } from "./missoes/catalogo.server";
import { prontasDaConta } from "./missoes/progresso.server";

/** Missões completas e ainda não resgatadas (0 se o sistema está fechado para a conta ou der erro). */
const missoesProntas = async (userId: string) => ((await abertoParaConta(userId, "missoes")) ? (await prontasDaConta(userId, new Date())).length : 0);

export type EconomiaTopo = { sequencia: number; apCoins: number; rubis: number; nivel: number; xp: number; xpProximo: number; checkinDisponivel: boolean; naoLidas: number; missoesProntas: number };

const VAZIA: EconomiaTopo = { sequencia: 0, apCoins: 0, rubis: 0, nivel: 1, xp: 0, xpProximo: 100, checkinDisponivel: false, naoLidas: 0, missoesProntas: 0 };

export async function economiaDoUsuario(viewer: Viewer): Promise<EconomiaTopo> {
  if (viewer.id === "admin") return VAZIA;
  try {
    const [w] = await query<{ ap_coins: number; rubis: number; xp: number; level: number; streak_days: number; last_check_in: string | null; streak_saves: number; bought_streak_saves: number }>(
      "SELECT ap_coins, rubis, xp, level, streak_days, last_check_in, streak_saves, bought_streak_saves FROM wallets WHERE user_id = ?",
      [viewer.id],
    );
    if (!w) return { ...VAZIA, checkinDisponivel: true, naoLidas: await contarNaoLidas(viewer.id).catch(() => 0) };
    const nivel = levelForXp(Number(w.xp)); // o nível sai do XP (a coluna level pode estar atrasada)
    const cfg = await lerConfig().catch(() => null);
    const hoje = cfg ? diaCheckin(new Date(), cfg["checkin.virada_hora"]) : null;
    const sequencia = cfg && hoje
      ? sequenciaVisivel({ ultimo: w.last_check_in, seq: Number(w.streak_days), saves: Number(w.streak_saves), comprados: Number(w.bought_streak_saves), hoje, corte: corteIso(cfg["checkin.corte_importacao"]), maxSeq: cfg["checkin.max_sequencia"] })
      : Number(w.streak_days);
    const naoLidas = await contarNaoLidas(viewer.id).catch(() => 0);
    const prontas = await missoesProntas(viewer.id).catch(() => 0);
    return { naoLidas, missoesProntas: prontas, checkinDisponivel: Boolean(hoje) && w.last_check_in !== hoje, sequencia, apCoins: Number(w.ap_coins), rubis: Number(w.rubis), nivel, ...progressoNivel(Number(w.xp), nivel) };
  } catch {
    return VAZIA;
  }
}
