// Check-in diário (docs/plano-economia-etapa2.md): o dia vira ao meio-dia de Brasília; AP Coins e XP do dia do ciclo de 30,
// Premium multiplica os AP Coins, marcos nos dias 7/14/21 (save, Premium), 30 (AP) e em 365 dias seguidos (AP + emblema).
// Tudo roda dentro de `operacao` (uma vez por dia por conta, mesmo com duas abas ou clique duplo).
import { randomInt, randomUUID } from "node:crypto";
import { emAp } from "~/lib/economia/rubis";
import { premiumLigado, semPlano } from "./premium.server";
import { levelForXp, progressoNivel } from "~/lib/nivel";
import { CICLO, calcularSequencia, corteIso, diaCheckin, diaDoCiclo, inicioJornada, marcoDoDia, maxSaves, multiplicadorPremium, premiumAtivo, proximaVirada, proximoMarco, recompensaDoDia, savesParaSalvar, sequenciaVisivel, sortearBau, tabelaBau, type NivelBau } from "~/lib/economia/regras";
import { exec, query } from "../db.server";
import { ErroEconomia, SaldoInsuficiente, operacao, type Ctx } from "./carteira.server";
import { primeiroGratisDisponivel } from "../stickers/pacotes.server";
import { lerConfig } from "./config.server";
import { registrarEvento } from "../missoes/progresso.server";

export type EstadoCheckin = {
  jaFeito: boolean;
  proxima: string; // ISO do próximo dia lógico
  sequencia: number; // visível (0 se perdeu de vez)
  recorde: number;
  diaCiclo: number; // dia do ciclo que vale hoje (se já feito, o de hoje; senão, o que será resgatado)
  premio: { coins: number; xp: number; mult: number; plano: string | null };
  marco: { save: boolean; marco7: boolean; coins30: number; ano: boolean; coinsAno: number };
  faltou: number; // dias fora (para o aviso de risco)
  saves: { tem: number; max: number; usariam: number; perderia: boolean; salvavel: number | null };
  rubis: number;
  apCoins: number;
  xp: number;
  custoSave: number;
  /** Moeda do save: Rubis com o Premium ligado; AP Coins com ele desligado. */
  moedaSave: "rubis" | "ap";
  ciclo: { coins: number; xp: number }[]; // prêmio de cada dia 1..30 (sem Premium)
  viradaHora: number;
  bau: { nivel: NivelBau; bp: number; coins: number; xp: number }[];
  /** "nova" = nunca resgatou; "guardada" = sequência importada ainda sem resgate no site novo; null = já joga aqui (ou já resgatou hoje). */
  inicio: "nova" | "guardada" | null;
  amanha: { diaCiclo: number; coins: number; xp: number };
  metas: {
    pacote: { alvo: number; gratis: boolean };
    nivel: { nivel: number; proximo: number; xpFalta: number; xpNoNivel: number; xpDoNivel: number; premio: PremioNivel | null };
    marco: { dia: number; faltam: number; coins: number; save: boolean; ano: boolean };
  };
  hojeBau: { nivel: NivelBau; coins: number; xp: number } | null;
  resgatesHoje: number;
  totalCheckins: number;
};

export type PremioNivel = { coins: number; rubis: number; saves: number; moldura: boolean; corNome: boolean; emblema: boolean };

// Quantas pessoas já resgataram em cada dia lógico (cache de 60 s; só o número, sem nomes).
const cacheResgates = new Map<string, { n: number; ate: number }>();
export async function resgatesHoje(hoje: string, agora = Date.now()): Promise<number> {
  const c = cacheResgates.get(hoje);
  if (c && c.ate > agora) return c.n;
  const [r] = await query<{ n: number }>("SELECT COUNT(*) AS n FROM check_ins WHERE check_in_date = ?", [hoje]);
  const n = Number(r?.n ?? 0);
  cacheResgates.set(hoje, { n, ate: agora + 60_000 });
  if (cacheResgates.size > 4) cacheResgates.delete(cacheResgates.keys().next().value!);
  return n;
}

/** Tudo da tela para quem não tem conta (sem dados pessoais). */
export async function previaCheckin(agora = new Date()) {
  const cfg = await lerConfig();
  const hora = cfg["checkin.virada_hora"];
  return {
    ciclo: Array.from({ length: CICLO }, (_, i) => recompensaDoDia(i + 1, cfg)),
    viradaHora: hora,
    marco30: cfg["checkin.marco30_coins"],
    bau: tabelaBau(cfg),
    resgatesHoje: await resgatesHoje(diaCheckin(agora, hora)),
  };
}
export type PreviaCheckin = Awaited<ReturnType<typeof previaCheckin>>;

type Linha = { ap_coins?: number; xp?: number; streak_days: number; last_check_in: string | null; max_streak_days: number; streak_saves: number; bought_streak_saves: number; rubis: number; premium_plan: string | null; premium_until: string | null };

/** Só leitura: tudo o que a tela precisa. `userId` sem carteira conta como conta nova. */
export async function estadoCheckin(userId: string, agora = new Date()): Promise<EstadoCheckin> {
  const cfg = await lerConfig();
  const [w] = await query<Linha>("SELECT ap_coins, xp, streak_days, last_check_in, max_streak_days, streak_saves, bought_streak_saves, rubis, premium_plan, premium_until FROM wallets WHERE user_id = ?", [userId]);
  const ligado = await premiumLigado(userId);
  const c: Linha = semPlano(w ?? { streak_days: 0, last_check_in: null, max_streak_days: 0, streak_saves: 0, bought_streak_saves: 0, rubis: 0, premium_plan: null, premium_until: null }, ligado);
  const hora = cfg["checkin.virada_hora"];
  const hoje = diaCheckin(agora, hora);
  const base = { ultimo: c.last_check_in, seq: Number(c.streak_days), saves: Number(c.streak_saves), comprados: Number(c.bought_streak_saves), hoje, corte: corteIso(cfg["checkin.corte_importacao"]), maxSeq: cfg["checkin.max_sequencia"] };
  const jaFeito = c.last_check_in === hoje;
  const calc = calcularSequencia(base);
  const seqDeHoje = jaFeito ? base.seq : calc.nova;
  const diaCiclo = diaDoCiclo(seqDeHoje);
  const premium = premiumAtivo(c.premium_plan, c.premium_until, agora);
  const mult = multiplicadorPremium(c.premium_plan, c.premium_until, agora, cfg);
  const dia = recompensaDoDia(diaCiclo, cfg);
  const total = base.saves + base.comprados;
  const xp = Number(c.xp ?? 0);
  const nivel = levelForXp(xp);
  const prog = progressoNivel(xp, nivel);
  const [rw] = await query<{ coins: number; rubis: number; streak_saves: number; grant_frame_id: string | null; grant_name_color_id: string | null; grant_nick_emblem_id: string | null }>(
    "SELECT coins, rubis, streak_saves, grant_frame_id, grant_name_color_id, grant_nick_emblem_id FROM level_rewards WHERE level = ?",
    [nivel + 1],
  );
  // Premium desligado: os Rubis do prêmio de nível aparecem (e chegam) em AP.
  const premio: PremioNivel | null = rw ? { coins: Number(rw.coins) + (ligado ? 0 : emAp(Number(rw.rubis), "pacotes", cfg)), rubis: ligado ? Number(rw.rubis) : 0, saves: Number(rw.streak_saves), moldura: Boolean(rw.grant_frame_id), corNome: Boolean(rw.grant_name_color_id), emblema: Boolean(rw.grant_nick_emblem_id) } : null;
  const diaAmanha = diaDoCiclo(seqDeHoje + 1 > cfg["checkin.max_sequencia"] ? 1 : seqDeHoje + 1);
  const dAmanha = recompensaDoDia(diaAmanha, cfg);
  const maxS = maxSaves(c.premium_plan, c.premium_until, agora, cfg);
  const perderia = !jaFeito && calc.perdeu && calc.faltou > 0;
  let hojeBau: EstadoCheckin["hojeBau"] = null;
  if (jaFeito) {
    const [b] = await query<{ chest_tier: NivelBau | null; chest_coins: number | null; chest_xp: number | null }>("SELECT chest_tier, chest_coins, chest_xp FROM check_ins WHERE user_id = ? AND check_in_date = ?", [userId, hoje]);
    if (b?.chest_tier) hojeBau = { nivel: b.chest_tier, coins: Number(b.chest_coins ?? 0), xp: Number(b.chest_xp ?? 0) };
  }
  const ap = Number(c.ap_coins ?? 0);
  const [tc] = await query<{ n: number }>("SELECT COUNT(*) AS n FROM check_ins WHERE user_id = ?", [userId]);
  return {
    inicio: jaFeito ? null : inicioJornada(base),
    amanha: { diaCiclo: diaAmanha, coins: Math.floor(dAmanha.coins * mult), xp: dAmanha.xp },
    metas: {
      pacote: { alvo: cfg["pacote.geral5_comum"], gratis: await primeiroGratisDisponivel(userId) },
      nivel: { nivel, proximo: nivel + 1, xpFalta: Math.max(0, prog.xpProximo - prog.xp), xpNoNivel: prog.xp, xpDoNivel: prog.xpProximo, premio },
      marco: proximoMarco(diaCiclo, seqDeHoje, premium, cfg, jaFeito),
    },
    hojeBau,
    resgatesHoje: await resgatesHoje(hoje),
    totalCheckins: Number(tc?.n ?? 0),
    jaFeito,
    proxima: proximaVirada(agora, hora),
    sequencia: sequenciaVisivel(base),
    recorde: Number(c.max_streak_days),
    diaCiclo,
    premio: { coins: Math.floor(dia.coins * mult), xp: dia.xp, mult, plano: premium ? c.premium_plan : null },
    marco: marcoDoDia(diaCiclo, seqDeHoje, premium, cfg),
    faltou: jaFeito ? 0 : calc.faltou,
    saves: { tem: total, max: maxS, usariam: jaFeito ? 0 : calc.savesUsados, perderia, salvavel: perderia ? savesParaSalvar(calc.faltou, total, maxS) : null },
    rubis: Number(c.rubis),
    apCoins: ap,
    xp,
    custoSave: ligado ? cfg["save.custo_rubis"] : emAp(cfg["save.custo_rubis"], "pacotes", cfg),
    moedaSave: (ligado ? "rubis" : "ap") as "rubis" | "ap",
    ciclo: Array.from({ length: CICLO }, (_, i) => recompensaDoDia(i + 1, cfg)),
    viradaHora: hora,
    bau: tabelaBau(cfg),
  };
}

export type ResultadoCheckin = {
  dia: string;
  sequencia: number;
  diaCiclo: number;
  coins: number;
  xp: number;
  mult: number;
  marcoCoins: number;
  saveGanho: number;
  savesUsados: number;
  perdeu: boolean;
  nivel: { antes: number; depois: number };
  emblema: boolean;
  bau: { nivel: NivelBau; coins: number; xp: number };
  ordem: number; // "você foi a pessoa nº N a resgatar hoje"
};

async function regraCheckin(ctx: Ctx, hoje: string, rng: () => number): Promise<ResultadoCheckin> {
  const { carteira: c, cfg, agora } = ctx;
  if (c.last_check_in === hoje) throw new ErroEconomia("ja_feito", "Você já resgatou o check-in de hoje.");
  const [dup] = await query<{ id: string }>("SELECT id FROM check_ins WHERE user_id = ? AND check_in_date = ? FOR UPDATE", [ctx.userId, hoje], ctx.conn);
  if (dup) throw new ErroEconomia("ja_feito", "Você já resgatou o check-in de hoje.");

  const calc = calcularSequencia({ ultimo: c.last_check_in, seq: c.streak_days, saves: c.streak_saves, comprados: c.bought_streak_saves, hoje, corte: corteIso(cfg["checkin.corte_importacao"]), maxSeq: cfg["checkin.max_sequencia"] });
  if (calc.savesUsados > 0) ctx.gastarSaves(calc.savesUsados, "save_uso");
  else if (calc.perdeu) ctx.gastarSaves(c.streak_saves + c.bought_streak_saves, "save_perdido");

  const diaCiclo = diaDoCiclo(calc.nova);
  const premium = premiumAtivo(c.premium_plan, c.premium_until, agora);
  const mult = multiplicadorPremium(c.premium_plan, c.premium_until, agora, cfg);
  const dia = recompensaDoDia(diaCiclo, cfg);
  const coins = Math.floor(dia.coins * mult);
  const marco = marcoDoDia(diaCiclo, calc.nova, premium, cfg);
  const marcoCoins = marco.coins30 + marco.coinsAno;
  const nivelAntes = c.level;

  c.streak_days = calc.nova;
  c.last_check_in = hoje;
  c.max_streak_days = Math.max(c.max_streak_days, calc.nova);

  await ctx.creditar("ap", coins, "checkin");
  if (marco.coins30) await ctx.creditar("ap", marco.coins30, "checkin_marco");
  if (marco.coinsAno) await ctx.creditar("ap", marco.coinsAno, "checkin_marco");
  const saveGanho = marco.save ? await ctx.darSave(1, "checkin_marco") : 0;
  await ctx.creditar("xp", dia.xp, "checkin");
  // Baú do dia: sorteio no servidor, sem multiplicador Premium.
  const bau = sortearBau(rng(), cfg);
  await ctx.creditar("ap", bau.coins, "checkin_bau");
  await ctx.creditar("xp", bau.xp, "checkin_bau");

  let emblema = false;
  if (marco.ano) {
    const [t] = await query<{ id: string }>("SELECT id FROM custom_emblem_templates WHERE name = 'Um ano de Anime Profile' LIMIT 1", [], ctx.conn);
    if (t) {
      const r = await exec("INSERT IGNORE INTO user_custom_emblems (id, user_id, template_id, is_equipped) VALUES (?, ?, ?, 0)", [randomUUID(), ctx.userId, t.id], ctx.conn);
      emblema = r.affected > 0;
    }
    await ctx.notificar("checkin_marco", `365 dias seguidos! Você ganhou +${marco.coinsAno} AP Coins${emblema ? " e o emblema “Um ano de Anime Profile”" : ""}.`, "/check-in");
  } else if (marco.coins30) {
    await ctx.notificar("checkin_marco", `Ciclo de 30 dias completo! Bônus de +${marco.coins30} AP Coins.`, "/check-in");
  }

  await exec(
    "INSERT INTO check_ins (id, user_id, check_in_date, streak_day, coins_earned, xp_earned, milestone_coins, saves_used, op_id, chest_tier, chest_coins, chest_xp) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [randomUUID(), ctx.userId, hoje, calc.nova, coins, dia.xp, marcoCoins, calc.savesUsados, ctx.opId, bau.nivel, bau.coins, bau.xp],
    ctx.conn,
  );
  const [o] = await query<{ n: number }>("SELECT COUNT(*) AS n FROM check_ins WHERE check_in_date = ?", [hoje], ctx.conn);
  cacheResgates.delete(hoje);
  return { ordem: Number(o?.n ?? 1), dia: hoje, sequencia: calc.nova, diaCiclo, coins, xp: dia.xp, mult, marcoCoins, saveGanho, savesUsados: calc.savesUsados, perdeu: calc.perdeu, nivel: { antes: nivelAntes, depois: levelForXp(c.xp) }, emblema, bau };
}

/** Resgata o check-in do dia. Repetir (aba duplicada, rede) devolve o mesmo resultado com `repetido: true`. */
export async function fazerCheckin(userId: string, agora = new Date(), rng: () => number = () => randomInt(10000)) {
  const cfg = await lerConfig();
  const hoje = diaCheckin(agora, cfg["checkin.virada_hora"]);
  const r = await operacao(userId, "checkin", `checkin:${userId}:${hoje}`, (ctx) => regraCheckin(ctx, hoje, rng), agora);
  if (!r.repetido) {
    // Missões (docs/plano-missoes.md): depois do sucesso, sem nunca derrubar o check-in.
    await registrarEvento(userId, "check_in", { agora });
    await registrarEvento(userId, "sequencia", { valor: r.resultado.sequencia, agora });
  }
  return r;
}

/** Compra um save com Rubis, ou com AP enquanto o Premium está desligado (só se ainda não está no máximo do plano). `pedido` é um UUID gerado na tela. */
export async function comprarSave(userId: string, pedido: string, agora = new Date()) {
  return operacao(
    userId,
    "save_compra",
    `save_compra:${userId}:${pedido}`,
    async (ctx) => {
      const c = ctx.carteira;
      const max = maxSaves(c.premium_plan, c.premium_until, agora, ctx.cfg);
      if (c.streak_saves + c.bought_streak_saves >= max) throw new ErroEconomia("saves_cheio", "Você já está com o máximo de saves do seu plano.");
      try {
        if (ctx.premium) await ctx.debitar("rubi", ctx.cfg["save.custo_rubis"], "save_compra");
        else await ctx.debitar("ap", emAp(ctx.cfg["save.custo_rubis"], "pacotes", ctx.cfg), "save_compra");
      } catch (e) {
        if (e instanceof SaldoInsuficiente) throw new ErroEconomia("sem_saldo", e.moeda === "ap" ? `Faltam ${e.falta} AP Coins para comprar o save.` : `Faltam ${e.falta} Rubi${e.falta > 1 ? "s" : ""} para comprar o save.`);
        throw e;
      }
      await ctx.darSave(1, "save_compra", true);
      return { saves: c.streak_saves + c.bought_streak_saves, rubis: c.rubis, apCoins: c.ap_coins };
    },
    agora,
  );
}
