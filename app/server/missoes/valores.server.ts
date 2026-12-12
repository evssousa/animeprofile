// Tipos "valor": o progresso é o valor atual lido do servidor (nível, sequência, perfil). docs/plano-missoes.md.
import { levelForXp } from "~/lib/nivel";
import type { TipoEvento } from "~/lib/missoes/eventos";
import { query } from "../db.server";

export const LEITORES: Partial<Record<TipoEvento, (userId: string) => Promise<number>>> = {
  async nivel(userId) {
    const [w] = await query<{ xp: number }>("SELECT xp FROM wallets WHERE user_id = ?", [userId]);
    return w ? levelForXp(Number(w.xp)) : 1;
  },
  async sequencia(userId) {
    const [w] = await query<{ m: number }>("SELECT max_streak_days m FROM wallets WHERE user_id = ?", [userId]);
    return w ? Number(w.m) : 0;
  },
  async sequencia_laco(userId) {
    const [r] = await query<{ m: number | null }>("SELECT MAX(best_streak) m FROM room_bonds WHERE user_a = ? OR user_b = ?", [userId, userId]);
    return Number(r?.m ?? 0);
  },
  /** 0 a 3: foto, capa e "Sobre você" (os mesmos itens de `itensFaltando`). */
  async completar_perfil(userId) {
    const [p] = await query<{ a: number; c: number; b: number }>(
      "SELECT (avatar_url IS NOT NULL AND avatar_url <> '') a, (cover_url IS NOT NULL AND cover_url <> '') c, (bio IS NOT NULL AND TRIM(bio) <> '') b FROM profiles WHERE id = ?",
      [userId],
    );
    return p ? Number(p.a) + Number(p.c) + Number(p.b) : 0;
  },
};
