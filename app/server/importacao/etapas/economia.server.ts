// Etapa Economia (docs/plano-contas-fase2.md, "Etapa 3" e 4.2): saldos de profiles → wallets, e os espelhos de
// check-ins, sequência, extratos de XP e Rubis, compras, recompensas de nível, baús, giros, volta e convites.
// Conferência por soma: AP Coins, Rubis e XP gravados em wallets = soma do dump (das contas importadas); linhas e
// soma de `delta` dos extratos = as do pacote.
import { query } from "~/server/db.server";
import { contagemVazia, type Ctx } from "../contexto";
import { converter, copiarTabela, gravar, idsUsuarios, somar } from "../copiar.server";
import { esquema, linhas } from "../pacote.server";

/** Colunas de profiles que vão para wallets (mesmo nome). */
export const COLUNAS_CARTEIRA = [
  "ap_coins", "rubis", "xp", "level", "streak_days", "last_check_in", "max_streak_days", "streak_saves", "bought_streak_saves",
  "xp_boost_until", "premium_until", "premium_plan", "last_free_reroll_on", "total_coins_earned", "total_rubis_spent",
  "weekly_xp", "weekly_coins", "weekly_period_start", "monthly_xp", "monthly_coins", "monthly_period_start", "last_monthly_boost_on",
] as const;

const PADRAO: Record<string, unknown> = { ap_coins: 0, rubis: 0, xp: 0, level: 1, streak_days: 0, max_streak_days: 0, streak_saves: 0, bought_streak_saves: 0, total_coins_earned: 0, total_rubis_spent: 0, weekly_xp: 0, weekly_coins: 0, monthly_xp: 0, monthly_coins: 0 };

/** Tabelas espelho da etapa: [origem, destino, colunas de dono]. */
const ESPELHOS: [string, string, string[]][] = [
  ["public.check_ins", "check_ins", ["user_id"]],
  ["public.user_streaks", "user_streaks", ["user_id"]],
  ["public.streak_rewards_log", "streak_rewards_log", ["user_id"]],
  ["public.streak_milestones_config", "streak_milestones_config", []],
  ["public.xp_ledger", "xp_ledger", ["user_id"]],
  ["public.rubi_ledger", "rubi_ledger", ["user_id"]],
  ["public.rubi_purchases", "rubi_purchases", ["user_id"]],
  ["public.premium_rubi_activations", "premium_rubi_activations", ["user_id"]],
  ["public.level_rewards", "level_rewards", []],
  ["public.level_reward_claims", "level_reward_claims", ["user_id"]],
  ["public.user_welcome_chests", "user_welcome_chests", ["user_id"]],
  ["public.user_lucky_spins", "user_lucky_spins", ["user_id"]],
  ["public.comeback_state", "comeback_state", ["user_id"]],
  ["public.comeback_rewards", "comeback_rewards", ["user_id"]],
  ["public.referral_codes", "referral_codes", ["user_id"]],
  ["public.referrals", "referrals", ["referred_user_id", "referrer_user_id"]],
  ["public.referrer_progress", "referrer_progress", ["user_id"]],
  ["public.creator_earnings", "creator_earnings", ["user_id"]],
];

const num = (v: unknown) => (v === null || v === undefined || v === "" ? 0 : Number(v));

export async function etapaEconomia(ctx: Ctx) {
  const ids = await idsUsuarios(ctx.conn);
  const { colunas } = await esquema("public.profiles");
  const tipo = new Map(colunas.map((c) => [c.coluna, c.udt_name]));
  const cols = COLUNAS_CARTEIRA.filter((c) => tipo.has(c));
  for (const c of COLUNAS_CARTEIRA) if (!tipo.has(c)) await ctx.log("aviso", `profiles do antigo não tem a coluna ${c} (fica com o padrão)`);

  // Carteiras
  const cont = contagemVazia();
  const registros: Record<string, unknown>[] = [];
  const soma = { ap_coins: 0, rubis: 0, xp: 0 };
  const extras = { saldo_negativo: 0, premium_ativo: 0, premium_vencido: 0 };
  const agora = Date.now();
  for await (const p of linhas("public.profiles")) {
    cont.origem++;
    const id = String(p.id);
    if (!ids.has(id)) {
      cont.orfaos++;
      continue;
    }
    const w: Record<string, unknown> = { user_id: id };
    for (const c of cols) w[c] = p[c] === null || p[c] === undefined ? (PADRAO[c] ?? null) : converter(p[c], tipo.get(c));
    for (const k of ["ap_coins", "rubis", "xp"] as const) soma[k] += num(w[k]);
    if (num(w.ap_coins) < 0 || num(w.rubis) < 0 || num(w.xp) < 0) {
      extras.saldo_negativo++;
      cont.conflitos++;
      await ctx.conflito({ tipo: "saldo_negativo", origemId: id, bloqueia: false, detalhe: { ap_coins: w.ap_coins, rubis: w.rubis, xp: w.xp } });
    }
    if (p.premium_until) new Date(String(p.premium_until)).getTime() > agora ? extras.premium_ativo++ : extras.premium_vencido++;
    registros.push(w);
  }
  await ctx.progresso(0, registros.length, "Gravando wallets");
  const g = await gravar(ctx, "wallets", registros, ["user_id"]);
  cont.criar = g.criar;
  cont.atualizar = g.atualizar;
  somar(ctx, "wallets", cont);

  // Conferência por soma das carteiras (o que ficou gravado agora, inclusive linhas protegidas por edited_at)
  const [s] = await query<{ ap: number; ru: number; xp: number }>(
    "SELECT COALESCE(SUM(ap_coins), 0) ap, COALESCE(SUM(rubis), 0) ru, COALESCE(SUM(xp), 0) xp FROM wallets WHERE imported_at = ? AND edited_at IS NULL",
    [ctx.inicio],
    ctx.conn,
  );
  const [ed] = await query<{ n: number }>("SELECT COUNT(*) n FROM wallets WHERE imported_at = ? AND edited_at IS NOT NULL", [ctx.inicio], ctx.conn);
  if (!Number(ed.n)) {
    for (const [k, gravado] of [["ap_coins", s.ap], ["rubis", s.ru], ["xp", s.xp]] as const) {
      if (Number(gravado) !== soma[k]) throw new Error(`Conferência não bateu na soma de ${k}: esperado ${soma[k]}, gravado ${Number(gravado)}`);
    }
  }
  Object.assign(ctx.extras, { soma_ap_coins: soma.ap_coins, soma_rubis: soma.rubis, soma_xp: soma.xp, ...extras });

  // Espelhos
  let i = 0;
  for (const [origem, destino, dono] of ESPELHOS) {
    await ctx.progresso(++i, ESPELHOS.length, `Gravando ${destino}`);
    await copiarTabela(ctx, { origem, destino, dono });
  }

  // Extratos: soma de delta gravada = soma do pacote (das contas importadas)
  for (const t of ["xp_ledger", "rubi_ledger"]) {
    let esperado = 0;
    for await (const l of linhas(`public.${t}`)) if (ids.has(String(l.user_id))) esperado += num(l.delta);
    const [r] = await query<{ s: number }>(`SELECT COALESCE(SUM(delta), 0) s FROM \`${t}\` WHERE imported_at = ?`, [ctx.inicio], ctx.conn);
    if (Number(r.s) !== esperado) throw new Error(`Conferência não bateu na soma de ${t}: esperado ${esperado}, gravado ${Number(r.s)}`);
  }

  // Avisos informativos: compras de Rubis que não terminaram
  const [pend] = await query<{ n: number }>("SELECT COUNT(*) n FROM rubi_purchases WHERE imported_at = ? AND status NOT IN ('paid', 'completed', 'succeeded', 'approved', 'refunded')", [ctx.inicio], ctx.conn);
  ctx.extras.compras_nao_concluidas = Number(pend.n);
  await ctx.progresso(ESPELHOS.length, ESPELHOS.length, "Economia pronta");
}
