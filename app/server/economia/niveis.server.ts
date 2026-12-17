// Recompensa de nível, paga na mesma transação em que o XP sobe (docs/plano-economia-etapa2.md). Cada nível paga uma vez
// (`level_reward_claims` tem chave única por conta e nível; quem já recebeu no site antigo não recebe de novo).
import { randomUUID } from "node:crypto";
import { exec, query } from "../db.server";
import { emAp } from "~/lib/economia/rubis";
import type { Ctx } from "./carteira.server";

type Premio = { level: number; coins: number; rubis: number; streak_saves: number; grant_frame_id: string | null; grant_name_color_id: string | null; grant_nick_emblem_id: string | null };

export async function pagarNiveisPendentes(ctx: Ctx, nivelNovo: number) {
  const feitos = new Set((await query<{ level: number }>("SELECT level FROM level_reward_claims WHERE user_id = ? FOR UPDATE", [ctx.userId], ctx.conn)).map((r) => Number(r.level)));
  const premios = await query<Premio>("SELECT level, coins, rubis, streak_saves, grant_frame_id, grant_name_color_id, grant_nick_emblem_id FROM level_rewards WHERE level > 1 AND level <= ? ORDER BY level", [nivelNovo], ctx.conn);
  for (const p of premios) {
    const nivel = Number(p.level);
    if (feitos.has(nivel)) continue;
    // Premium desligado: os Rubis do prêmio chegam em AP Coins.
    const rubis = ctx.premium ? Number(p.rubis) : 0;
    const coins = Number(p.coins) + (ctx.premium ? 0 : emAp(Number(p.rubis), "pacotes", ctx.cfg));
    await ctx.creditar("ap", coins, "nivel");
    await ctx.creditar("rubi", rubis, "nivel");
    const saves = await ctx.darSave(Number(p.streak_saves), "nivel");
    if (p.grant_frame_id) await exec("INSERT IGNORE INTO user_profile_frames (user_id, frame_id) VALUES (?, ?)", [ctx.userId, p.grant_frame_id], ctx.conn);
    if (p.grant_name_color_id) await exec("INSERT IGNORE INTO user_name_colors (user_id, color_id) VALUES (?, ?)", [ctx.userId, p.grant_name_color_id], ctx.conn);
    if (p.grant_nick_emblem_id) await exec("INSERT IGNORE INTO user_nick_emblems (user_id, emblem_id) VALUES (?, ?)", [ctx.userId, p.grant_nick_emblem_id], ctx.conn);
    const granted = { coins, rubis, saves, frame: p.grant_frame_id, nameColor: p.grant_name_color_id, nickEmblem: p.grant_nick_emblem_id };
    await exec("INSERT INTO level_reward_claims (id, user_id, level, granted) VALUES (?, ?, ?, ?)", [randomUUID(), ctx.userId, nivel, JSON.stringify(granted)], ctx.conn);
    const partes = [coins > 0 && `+${coins} AP Coins`, rubis > 0 && `+${rubis} Rubis`, saves > 0 && `+${saves} save de sequência`, p.grant_frame_id && "uma moldura nova", p.grant_name_color_id && "uma cor de nome nova", p.grant_nick_emblem_id && "um emblema de nick novo"].filter(Boolean);
    await ctx.notificar("level_reward", `Nível ${nivel} alcançado!${partes.length ? ` Você recebeu ${partes.join(" · ")}.` : ""}`, null);
  }
}
