// Resgatar missões e o bônus "Dia completo", sempre pela porta única da carteira. docs/plano-missoes.md.
import { eventoPorTipo } from "~/lib/missoes/eventos";
import { chaveDia, chavePeriodo } from "~/lib/missoes/regras";
import { query, exec } from "../db.server";
import { ErroEconomia, operacao, type Ctx } from "../economia/carteira.server";
import { abertoParaConta, eventoAbertoParaTodos, missoesAtivas, type Missao } from "./catalogo.server";
import { avisarProntas, legadosResgatados, prontasDaConta } from "./progresso.server";

export type ResultadoResgate = { code: string; coins: number; xp: number; cortado: boolean };

async function pagoNoPeriodo(ctx: Ctx, chave: string): Promise<{ ap: number; xp: number }> {
  const [p] = await query<{ ap: number; xp: number }>("SELECT COALESCE(SUM(coins_paid),0) ap, COALESCE(SUM(xp_paid),0) xp FROM mission_progress WHERE user_id = ? AND period_key = ?", [ctx.userId, chave], ctx.conn);
  const [b] = await query<{ ap: number; xp: number }>("SELECT COALESCE(SUM(coins),0) ap, COALESCE(SUM(xp),0) xp FROM mission_bonus WHERE user_id = ? AND period_key = ?", [ctx.userId, chave], ctx.conn);
  return { ap: Number(p.ap) + Number(b.ap), xp: Number(p.xp) + Number(b.xp) };
}

export async function resgatarMissao(userId: string, code: string, agora = new Date()): Promise<{ resultado: ResultadoResgate; repetido: boolean }> {
  const m = (await missoesAtivas()).find((x) => x.code === code);
  if (!m || !(await abertoParaConta(userId, "missoes")) || !(await eventoAbertoParaTodos(eventoPorTipo(m.event)?.sistema ?? null))) throw new ErroEconomia("indisponivel", "Esta missão não está disponível.", 404);
  const r = await operacao(userId, "missao", await chaveOperacao(userId, m, agora), (ctx) => regraResgate(ctx, m), agora);
  if (!r.repetido) await avisarProntas(userId, agora);
  return r;
}

async function chaveOperacao(userId: string, m: Missao, agora: Date) {
  const { lerConfig } = await import("../economia/config.server");
  const hora = (await lerConfig())["checkin.virada_hora"];
  return `missao:${userId}:${m.code}:${chavePeriodo(m.period, agora, hora)}`;
}

async function regraResgate(ctx: Ctx, m: Missao): Promise<ResultadoResgate> {
  const hora = ctx.cfg["checkin.virada_hora"];
  const chave = chavePeriodo(m.period, ctx.agora, hora);
  const [p] = await query<{ completed_at: string | null; claimed_at: string | null }>(
    "SELECT completed_at, claimed_at FROM mission_progress WHERE user_id = ? AND mission_id = ? AND period_key = ? FOR UPDATE",
    [ctx.userId, m.id, chave],
    ctx.conn,
  );
  if (m.legacy_code && (await legadosResgatados(ctx.userId, [m], ctx.conn)).has(m.legacy_code)) throw new ErroEconomia("ja_resgatada", "Você já resgatou esta missão no site antigo.");
  if (!p?.completed_at) throw new ErroEconomia("nao_pronta", "Esta missão ainda não foi completada.");
  if (p.claimed_at) throw new ErroEconomia("ja_resgatada", "Você já resgatou esta missão.");

  let coins = m.coins;
  let xp = m.xp;
  if (m.period === "diaria") {
    const pago = await pagoNoPeriodo(ctx, chave);
    coins = Math.min(coins, Math.max(0, ctx.cfg["missoes.teto_diario_ap"] - pago.ap));
    xp = Math.min(xp, Math.max(0, ctx.cfg["missoes.teto_diario_xp"] - pago.xp));
  } else if (m.period === "semanal") {
    const pago = await pagoNoPeriodo(ctx, chave);
    coins = Math.min(coins, Math.max(0, ctx.cfg["missoes.teto_semanal_ap"] - pago.ap));
  }
  if (coins === 0 && xp === 0 && (m.coins > 0 || m.xp > 0)) throw new ErroEconomia("teto", m.period === "diaria" ? "Teto de hoje atingido. Volta amanhã." : "Teto da semana atingido. Volta na segunda.");
  await ctx.creditar("ap", coins, "missao");
  await ctx.creditar("xp", xp, "missao");
  await exec("UPDATE mission_progress SET claimed_at = UTC_TIMESTAMP(3), coins_paid = ?, xp_paid = ?, op_id = ? WHERE user_id = ? AND mission_id = ? AND period_key = ?", [coins, xp, ctx.opId, ctx.userId, m.id, chave], ctx.conn);
  return { code: m.code, coins, xp, cortado: coins < m.coins || xp < m.xp };
}

/** Resgata todas as prontas (uma por vez, cada uma com a sua chave; até 30). Erros de uma missão não param as outras. */
export async function resgatarTodas(userId: string, agora = new Date()) {
  const prontas = (await prontasDaConta(userId, agora)).slice(0, 30);
  const feitas: ResultadoResgate[] = [];
  const erros: { code: string; erro: string }[] = [];
  for (const m of prontas) {
    try {
      const r = await resgatarMissao(userId, m.code, agora);
      if (!r.repetido) feitas.push(r.resultado);
    } catch (e) {
      if (e instanceof ErroEconomia) erros.push({ code: m.code, erro: e.message });
      else throw e;
    }
  }
  return { feitas, erros, coins: feitas.reduce((s, r) => s + r.coins, 0), xp: feitas.reduce((s, r) => s + r.xp, 0) };
}

export async function resgatarBonus(userId: string, agora = new Date()): Promise<{ resultado: { coins: number; xp: number; cortado: boolean }; repetido: boolean }> {
  if (!(await abertoParaConta(userId, "missoes"))) throw new ErroEconomia("indisponivel", "As missões não estão disponíveis.", 404);
  const { lerConfig } = await import("../economia/config.server");
  const dia = chaveDia(agora, (await lerConfig())["checkin.virada_hora"]);
  return operacao(userId, "missao_bonus", `missao_bonus:${userId}:${dia}`, async (ctx) => {
    const visiveis = [] as Missao[];
    for (const m of await missoesAtivas()) if (m.period === "diaria" && (await eventoAbertoParaTodos(eventoPorTipo(m.event)?.sistema ?? null))) visiveis.push(m);
    if (visiveis.length === 0) throw new ErroEconomia("nao_pronta", "Não há missões diárias hoje.");
    const [{ n }] = await query<{ n: number }>(
      "SELECT COUNT(*) n FROM mission_progress WHERE user_id = ? AND period_key = ? AND claimed_at IS NOT NULL AND mission_id IN (?) FOR UPDATE",
      [userId, dia, visiveis.map((m) => m.id)],
      ctx.conn,
    );
    if (Number(n) < visiveis.length) throw new ErroEconomia("nao_pronta", "Resgate todas as missões do dia primeiro.");
    const pago = await pagoNoPeriodo(ctx, dia);
    const coins = Math.min(ctx.cfg["missoes.bonus_dia_coins"], Math.max(0, ctx.cfg["missoes.teto_diario_ap"] - pago.ap));
    const xp = Math.min(ctx.cfg["missoes.bonus_dia_xp"], Math.max(0, ctx.cfg["missoes.teto_diario_xp"] - pago.xp));
    await exec("INSERT INTO mission_bonus (user_id, period_key, coins, xp, op_id) VALUES (?, ?, ?, ?, ?)", [userId, dia, coins, xp, ctx.opId], ctx.conn);
    await ctx.creditar("ap", coins, "missao_bonus");
    await ctx.creditar("xp", xp, "missao_bonus");
    return { coins, xp, cortado: coins < ctx.cfg["missoes.bonus_dia_coins"] || xp < ctx.cfg["missoes.bonus_dia_xp"] };
  }, agora);
}
