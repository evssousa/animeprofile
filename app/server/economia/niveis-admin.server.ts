// Painel Níveis: resumo, quantas pessoas em cada nível, a trilha de recompensas (editável) e o simulador.
// Mudar a trilha vale para quem ainda não recebeu aquele nível; quem já recebeu (level_reward_claims) não recebe de novo.
import { levelForXp, xpForLevel } from "~/lib/nivel";
import { exec, query, tx } from "../db.server";

export type LinhaTrilha = {
  level: number;
  coins: number;
  rubis: number;
  streak_saves: number;
  unlock_label: string | null;
  description: string | null;
  grant_frame_id: string | null;
  grant_name_color_id: string | null;
  grant_nick_emblem_id: string | null;
};

export async function resumoNiveis() {
  const xps = (await query<{ xp: number }>("SELECT xp FROM wallets")).map((r) => Number(r.xp));
  const niveis = xps.map(levelForXp);
  const maior = niveis.reduce((m, n) => Math.max(m, n), 1);
  const distribuicao = Array.from({ length: maior }, (_, i) => ({ nivel: i + 1, pessoas: niveis.filter((n) => n === i + 1).length }));
  const [s] = await query<{ subidas: number }>("SELECT COUNT(*) subidas FROM level_reward_claims WHERE created_at > UTC_TIMESTAMP(3) - INTERVAL 30 DAY");
  const [p] = await query<{ ap: number }>("SELECT COALESCE(SUM(delta), 0) ap FROM wallet_ledger WHERE source = 'nivel' AND currency = 'ap' AND created_at > UTC_TIMESTAMP(3) - INTERVAL 30 DAY");
  const trilha = await query<LinhaTrilha & { recebidos: number }>(
    `SELECT r.level, r.coins, r.rubis, r.streak_saves, r.unlock_label, r.description, r.grant_frame_id, r.grant_name_color_id, r.grant_nick_emblem_id,
            (SELECT COUNT(*) FROM level_reward_claims c WHERE c.level = r.level) recebidos
       FROM level_rewards r ORDER BY r.level`,
  );
  return {
    numeros: { contas: xps.length, maior, subidas: Number(s.subidas), ap: Number(p.ap) },
    distribuicao,
    trilha: trilha.map((t) => ({ ...t, level: Number(t.level), coins: Number(t.coins), rubis: Number(t.rubis), streak_saves: Number(t.streak_saves), recebidos: Number(t.recebidos), xpTotal: xpForLevel(Number(t.level)), chegaram: niveis.filter((n) => n >= Number(t.level)).length })),
  };
}

const int = (v: unknown, max: number) => Math.min(max, Math.max(0, Math.trunc(Number(v) || 0)));
const txt = (v: unknown, n: number) => (String(v ?? "").trim().slice(0, n) || null);

export async function salvarTrilha(linhas: Partial<Record<string, unknown>>[]) {
  await tx(async (conn) => {
    for (const l of linhas) {
      const nivel = int(l.level, 1000);
      if (nivel < 2) continue;
      await exec(
        "UPDATE level_rewards SET coins = ?, rubis = ?, streak_saves = ?, unlock_label = ?, description = ?, grant_frame_id = ?, grant_name_color_id = ?, grant_nick_emblem_id = ? WHERE level = ?",
        [int(l.coins, 10_000_000), int(l.rubis, 10_000), int(l.streak_saves, 30), txt(l.unlock_label, 200), txt(l.description, 500), txt(l.grant_frame_id, 191), txt(l.grant_name_color_id, 191), txt(l.grant_nick_emblem_id, 191), nivel],
        conn,
      );
    }
  });
}

/** Acrescenta o próximo nível, sugerindo 50 + (L−1)×25 AP Coins. */
export async function adicionarNivel() {
  const [u] = await query<{ n: number | null }>("SELECT MAX(level) n FROM level_rewards");
  const nivel = Number(u?.n ?? 1) + 1;
  await exec("INSERT INTO level_rewards (level, coins, rubis, streak_saves) VALUES (?, ?, 0, 0)", [nivel, 50 + (nivel - 1) * 25]);
  return nivel;
}

/** Remove o último nível só se ninguém chegou nele (nem recebeu a recompensa). */
export async function removerUltimo(): Promise<{ ok: true; nivel: number } | { ok: false; erro: string }> {
  const [u] = await query<{ n: number | null }>("SELECT MAX(level) n FROM level_rewards");
  const nivel = Number(u?.n ?? 0);
  if (nivel < 2) return { ok: false, erro: "Não há nível para remover." };
  const [c] = await query<{ n: number }>("SELECT COUNT(*) n FROM wallets WHERE xp >= ?", [xpForLevel(nivel)]);
  const [r] = await query<{ n: number }>("SELECT COUNT(*) n FROM level_reward_claims WHERE level = ?", [nivel]);
  if (Number(c.n) > 0 || Number(r.n) > 0) return { ok: false, erro: `Alguém já chegou ao nível ${nivel}.` };
  await exec("DELETE FROM level_rewards WHERE level = ?", [nivel]);
  return { ok: true, nivel };
}
