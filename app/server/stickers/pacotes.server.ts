// Pacotes de figurinhas (docs/plano-economia-etapa2.md): oferta, abrir pacote e evoluir. Tudo roda dentro de `operacao`
// (carteira travada, chave única por pedido): preço, desconto, sorteio, repetidas e álbum completo são decididos aqui.
import { randomInt, randomUUID } from "node:crypto";
import { emAp } from "~/lib/economia/rubis";
import { premiumLigado } from "../economia/premium.server";
import { diaBrasilia } from "~/lib/economia/regras";
import { ORDEM_FALLBACK, custoEvolucao, figurinhaDoDia, pesosGerais, pesosRubiAlbum, precoComDesconto, sortearRaridade, type Raridade, type Rng } from "~/lib/economia/sorteio";
import { exec, query } from "../db.server";
import { ErroEconomia, SaldoInsuficiente, operacao, type Ctx } from "../economia/carteira.server";
import { lerConfig } from "../economia/config.server";
import { weeklyFeaturedAlbum } from "./stickers.server";
import { registrarEvento } from "../missoes/progresso.server";

export type TipoPacote = "ap1" | "ap10" | "album1" | "album3" | "rubi5_raro" | "rubi5_epico" | "rubi_album1" | "gratis";

type Figurinha = { id: string; rarity: Raridade; xp: number; album_id: string | null; name: string | null; thumb: string | null };
export type Sorteada = { id: string; rarity: Raridade; novo: boolean; name: string | null; thumb: string | null };

export type ResultadoPacote = {
  tipo: TipoPacote;
  figurinhas: Sorteada[];
  dourado: boolean;
  xp: number;
  novas: number;
  fragmentos: number;
  custo: { ap: number; rubis: number; desconto: number };
  albumCompleto: { nome: string; coins: number; xp: number } | null;
};

const rngPadrao: Rng = (max) => randomInt(max);

/**
 * Quanto custa cada tipo agora (com desconto do destaque nos pacotes de álbum). Com o Premium desligado, os pacotes
 * especiais (os "de Rubis") custam AP pela taxa de Custos, e `rubis` fica zerado (docs/plano-rubis-em-ap.md).
 */
async function precos(cfg: Awaited<ReturnType<typeof lerConfig>>, albumId: string | null, premium: boolean) {
  const destaque = await weeklyFeaturedAlbum().catch(() => null);
  const desconto = albumId && destaque?.album.id === albumId ? destaque.discountPct : 0;
  const com = (v: number) => (desconto ? precoComDesconto(v, desconto) : v);
  return {
    desconto,
    destaque,
    ap: {
      ap1: cfg["pacote.ap1"], ap10: cfg["pacote.ap10"], album1: com(cfg["pacote.album1"]), album3: com(cfg["pacote.album3"]),
      ...(premium ? {} : { rubi5_raro: emAp(cfg["pacote.rubi5_raro"], "pacotes", cfg), rubi5_epico: emAp(cfg["pacote.rubi5_epico"], "pacotes", cfg), rubi_album1: emAp(cfg["pacote.rubi_album1"], "pacotes", cfg) }),
    } as Record<string, number>,
    rubis: premium ? { rubi5_raro: cfg["pacote.rubi5_raro"], rubi5_epico: cfg["pacote.rubi5_epico"], rubi_album1: cfg["pacote.rubi_album1"] } : { rubi5_raro: 0, rubi5_epico: 0, rubi_album1: 0 },
    especiaisEmAp: !premium,
  };
}

const GERAL: TipoPacote[] = ["ap1", "ap10", "rubi5_raro", "rubi5_epico", "gratis"];
const QUANTAS: Record<TipoPacote, number> = { ap1: 1, ap10: 10, album1: 1, album3: 3, rubi5_raro: 5, rubi5_epico: 5, rubi_album1: 1, gratis: 10 };

export async function primeiroGratisDisponivel(userId: string): Promise<boolean> {
  const [r] = await query<{ n: number }>("SELECT (SELECT COUNT(*) FROM user_stickers WHERE user_id = ?) + (SELECT COUNT(*) FROM sticker_pulls WHERE user_id = ?) AS n", [userId, userId]);
  return Number(r?.n ?? 0) === 0;
}

/** Figurinha do dia (a mesma de `ofertaPacotes`), para a página pública de figurinhas. */
export async function figurinhaDoDiaHoje(agora = new Date()) {
  const ativas = await query<Figurinha & { slug: string | null }>("SELECT c.id, c.rarity, c.xp, c.album_id, c.name, COALESCE(c.thumb_url, c.image_url) AS thumb, a.slug FROM sticker_catalog c LEFT JOIN sticker_albums a ON a.id = c.album_id WHERE c.active = 1 AND c.rarity IN ('epico','lendario') AND c.image_url IS NOT NULL");
  const diaId = figurinhaDoDia(ativas.map((f) => f.id), diaBrasilia(agora));
  const dia = ativas.find((f) => f.id === diaId);
  if (!dia) return null;
  const cfg = await lerConfig();
  return { id: dia.id, nome: dia.name, thumb: dia.thumb, rarity: dia.rarity, albumSlug: dia.slug, pct: cfg["sorteio.fig_dia_pct"] };
}

/** Tudo o que a loja de pacotes precisa (só leitura). */
export async function ofertaPacotes(userId: string, albumId?: string | null, agora = new Date()) {
  const cfg = await lerConfig();
  const p = await precos(cfg, albumId ?? null, await premiumLigado(userId));
  const [w] = await query<{ ap_coins: number; rubis: number }>("SELECT ap_coins, rubis FROM wallets WHERE user_id = ?", [userId]);
  const ativas = await query<Figurinha>("SELECT id, rarity, xp, album_id, name, COALESCE(thumb_url, image_url) AS thumb FROM sticker_catalog WHERE active = 1 AND rarity IN ('epico','lendario') AND image_url IS NOT NULL");
  const diaId = figurinhaDoDia(ativas.map((f) => f.id), diaBrasilia(agora));
  const dia = ativas.find((f) => f.id === diaId);
  let albumAtivas = 0;
  if (albumId) albumAtivas = Number((await query<{ n: number }>("SELECT COUNT(*) AS n FROM sticker_catalog WHERE album_id = ? AND active = 1", [albumId]))[0]?.n ?? 0);
  return {
    saldo: { ap: Number(w?.ap_coins ?? 0), rubis: Number(w?.rubis ?? 0) },
    gratis: await primeiroGratisDisponivel(userId),
    ap: p.ap,
    base: { album1: cfg["pacote.album1"], album3: cfg["pacote.album3"] },
    rubis: p.rubis,
    /** Premium desligado: os pacotes especiais custam AP (preço em `ap`). */
    especiaisEmAp: p.especiaisEmAp,
    desconto: p.desconto,
    destaque: p.destaque ? { slug: p.destaque.album.slug, nome: p.destaque.album.name, capa: p.destaque.album.coverUrl, id: p.destaque.album.id, desconto: p.destaque.discountPct } : null,
    albumSorteavel: albumId ? albumAtivas > 0 : null,
    figurinhaDoDia: dia ? { id: dia.id, nome: dia.name, thumb: dia.thumb, rarity: dia.rarity } : null,
    chances: { ...pesosGerais(cfg), douradoPct: cfg["sorteio.dourado_bp"] / 100, figDiaPct: cfg["sorteio.fig_dia_pct"], rubiAlbum: pesosRubiAlbum(cfg) },
  };
}

async function conferirAlbum(ctx: Ctx, albumId: string): Promise<ResultadoPacote["albumCompleto"]> {
  const [al] = await query<{ name: string; slug: string }>("SELECT name, slug FROM sticker_albums WHERE id = ?", [albumId], ctx.conn);
  if (!al) return null;
  const [t] = await query<{ total: number; tem: number }>(
    "SELECT COUNT(*) AS total, SUM(EXISTS (SELECT 1 FROM user_stickers u WHERE u.user_id = ? AND u.sticker_id = s.id AND u.count > 0)) AS tem FROM sticker_catalog s WHERE s.album_id = ? AND s.active = 1",
    [ctx.userId, albumId],
    ctx.conn,
  );
  const total = Number(t.total);
  const tem = Number(t.tem ?? 0);
  if (total === 0) return null;
  if (tem >= total) {
    const feito = await query("SELECT 1 FROM user_album_completions WHERE user_id = ? AND album_id = ? FOR UPDATE", [ctx.userId, albumId], ctx.conn);
    if (feito.length) return null;
    const coins = ctx.cfg["album.completo_base_coins"] + total * ctx.cfg["album.completo_coins_por_fig"] + ctx.cfg["album.completo_bonus_coins"];
    const xp = ctx.cfg["album.completo_base_xp"] + total * ctx.cfg["album.completo_xp_por_fig"];
    await exec("INSERT INTO user_album_completions (id, user_id, album_id, reward_coins, reward_xp) VALUES (?, ?, ?, ?, ?)", [randomUUID(), ctx.userId, albumId, coins, xp], ctx.conn);
    await ctx.creditar("ap", coins, "album_completo");
    await ctx.creditar("xp", xp, "album_completo");
    await ctx.notificar("album_complete", `Álbum “${al.name}” completo! +${coins} AP Coins · +${xp} XP.`, `/figurinhas/${al.slug}`);
    return { nome: al.name, coins, xp };
  }
  const falta = total - tem;
  if (total > ctx.cfg["album.quase_max"] && falta >= 1 && falta <= ctx.cfg["album.quase_max"]) {
    const tipo = `album_near_complete:${al.slug}`.slice(0, 100);
    const ja = await query("SELECT 1 FROM notifications WHERE user_id = ? AND type = ? LIMIT 1", [ctx.userId, tipo], ctx.conn);
    if (!ja.length) await ctx.notificar(tipo, `Falta só ${falta} ${falta === 1 ? "figurinha" : "figurinhas"} para completar “${al.name}”.`, `/figurinhas/${al.slug}`);
  }
  return null;
}

export type PedidoPacote = { tipo: TipoPacote; albumId?: string | null; pedido: string; precoVisto?: { ap?: number; rubis?: number } };

/** Abre um pacote. `pedido` é um UUID gerado na tela: repetir devolve o mesmo resultado sem cobrar de novo. */
export async function abrirPacote(userId: string, p: PedidoPacote, rng: Rng = rngPadrao, agora = new Date()) {
  const ehAlbum = p.tipo === "album1" || p.tipo === "album3" || p.tipo === "rubi_album1";
  if (ehAlbum && !p.albumId) throw new ErroEconomia("sem_album", "Escolha um álbum.", 400);
  const albumId = ehAlbum ? p.albumId! : null;
  const chave = p.tipo === "gratis" ? `gratis:${userId}` : `pacote:${userId}:${p.pedido}`;
  const r = await operacao(
    userId,
    "pacote",
    chave,
    async (ctx) => {
      const cfg = ctx.cfg;
      const [recentes] = await query<{ n: number }>("SELECT COUNT(*) AS n FROM economy_ops WHERE user_id = ? AND kind = 'pacote' AND created_at > UTC_TIMESTAMP(3) - INTERVAL 1 MINUTE", [userId], ctx.conn);
      if (Number(recentes.n) > cfg["pacote.limite_minuto"]) throw new ErroEconomia("limite", "Calma: muitos pacotes em pouco tempo.", 429);

      if (p.tipo === "gratis" && !(await primeiroGratisDisponivel(userId))) throw new ErroEconomia("gratis_indisponivel", "O pacote grátis já foi usado.");
      const pr = await precos(cfg, albumId, ctx.premium);
      const custoAp = pr.ap[p.tipo] ?? 0;
      const custoRubis = p.tipo in pr.rubis ? pr.rubis[p.tipo as keyof typeof pr.rubis] : 0;
      if (p.precoVisto && ((p.precoVisto.ap !== undefined && p.precoVisto.ap !== custoAp) || (p.precoVisto.rubis !== undefined && p.precoVisto.rubis !== custoRubis))) {
        const novo = custoAp ? `${custoAp} AP Coins` : `${custoRubis} Rubis`;
        throw new ErroEconomia("preco_mudou", `O preço mudou para ${novo}. Confirme de novo.`);
      }
      try {
        if (custoAp) await ctx.debitar("ap", custoAp, "pacote");
        if (custoRubis) await ctx.debitar("rubi", custoRubis, "pacote");
      } catch (e) {
        if (e instanceof SaldoInsuficiente) throw new ErroEconomia("sem_saldo", `Faltam ${e.falta} ${e.moeda === "ap" ? "AP Coins" : "Rubis"} para este pacote.`);
        throw e;
      }

      const pool = await query<Figurinha>(
        `SELECT id, rarity, xp, album_id, name, COALESCE(thumb_url, image_url) AS thumb FROM sticker_catalog WHERE active = 1 ${albumId ? "AND album_id = ?" : ""} ORDER BY id`,
        albumId ? [albumId] : [],
        ctx.conn,
      );
      if (pool.length === 0) throw new ErroEconomia("sem_figurinhas", "Não há figurinhas no sorteio agora.");
      const porRaridade = (r: Raridade) => pool.filter((f) => f.rarity === r);
      const escolher = (r: Raridade) => {
        for (const alvo of ORDEM_FALLBACK[r]) {
          const l = porRaridade(alvo);
          if (l.length) return l[rng(l.length)];
        }
        return pool[rng(pool.length)];
      };

      const geral = GERAL.includes(p.tipo);
      const dourado = ["ap1", "ap10", "album1", "album3"].includes(p.tipo) && rng(10000) < cfg["sorteio.dourado_bp"];
      const doDia = geral ? figurinhaDoDia(pool.filter((f) => (f.rarity === "epico" || f.rarity === "lendario") && f.thumb).map((f) => f.id), diaBrasilia(agora)) : null;
      const n = QUANTAS[p.tipo];
      const sorteadas: Figurinha[] = [];
      for (let i = 0; i < n; i++) {
        let rar: Raridade;
        if (dourado) rar = "lendario";
        else if (p.tipo === "rubi_album1") rar = sortearRaridade(rng, pesosRubiAlbum(cfg), "raro");
        else if (i === n - 1 && p.tipo === "rubi5_raro") rar = sortearRaridade(rng, pesosGerais(cfg), "raro");
        else if (i === n - 1 && p.tipo === "rubi5_epico") rar = sortearRaridade(rng, pesosGerais(cfg), "epico");
        else rar = sortearRaridade(rng, pesosGerais(cfg));
        let f = escolher(rar);
        const fd = doDia ? pool.find((x) => x.id === doDia) : null;
        if (fd && fd.rarity === f.rarity && rng(100) < cfg["sorteio.fig_dia_pct"]) f = fd;
        sorteadas.push(f);
      }

      let novas = 0;
      let fragmentos = 0;
      const saida: Sorteada[] = [];
      for (const f of sorteadas) {
        const [tem] = await query<{ count: number }>("SELECT count FROM user_stickers WHERE user_id = ? AND sticker_id = ? FOR UPDATE", [userId, f.id], ctx.conn);
        if (tem && Number(tem.count) > 0) {
          await exec("UPDATE user_stickers SET count = count + 1, fragments = fragments + 1 WHERE user_id = ? AND sticker_id = ?", [userId, f.id], ctx.conn);
          fragmentos++;
          saida.push({ id: f.id, rarity: f.rarity, novo: false, name: f.name, thumb: f.thumb });
        } else {
          await exec("INSERT INTO user_stickers (user_id, sticker_id, count, stars, fragments) VALUES (?, ?, 1, 0, 0) ON DUPLICATE KEY UPDATE count = 1", [userId, f.id], ctx.conn);
          novas++;
          saida.push({ id: f.id, rarity: f.rarity, novo: true, name: f.name, thumb: f.thumb });
        }
      }
      const xp = sorteadas.reduce((s, f) => s + Number(f.xp), 0);
      await ctx.creditar("xp", xp, "pacote");

      let albumCompleto: ResultadoPacote["albumCompleto"] = null;
      for (const a of new Set(sorteadas.map((f) => f.album_id).filter((x): x is string => Boolean(x)))) {
        albumCompleto = (await conferirAlbum(ctx, a)) ?? albumCompleto;
      }

      await exec(
        "INSERT INTO sticker_pulls (op_id, user_id, kind, album_id, n, cost_ap, cost_rubis, discount_pct, gold, xp, drawn) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        [ctx.opId, userId, p.tipo, albumId, n, custoAp, custoRubis, pr.desconto, dourado ? 1 : 0, xp, JSON.stringify(saida.map((s) => ({ id: s.id, rarity: s.rarity, novo: s.novo })))],
        ctx.conn,
      );
      const resultado: ResultadoPacote = { tipo: p.tipo, figurinhas: saida, dourado, xp, novas, fragmentos, custo: { ap: custoAp, rubis: custoRubis, desconto: pr.desconto }, albumCompleto };
      return resultado;
    },
    agora,
  );
  if (!r.repetido) await registrarEvento(userId, "abrir_pacote", { agora });
  return r;
}

/** Gasta fragmentos da própria figurinha para ganhar uma estrela (máximo 5). */
export async function evoluirFigurinha(userId: string, stickerId: string, pedido: string) {
  return operacao(userId, "evoluir", `evoluir:${userId}:${pedido}`, async (ctx) => {
    const [u] = await query<{ stars: number; fragments: number; count: number }>("SELECT stars, fragments, count FROM user_stickers WHERE user_id = ? AND sticker_id = ? FOR UPDATE", [userId, stickerId], ctx.conn);
    if (!u || Number(u.count) < 1) throw new ErroEconomia("nao_tem", "Você ainda não tem esta figurinha.");
    const estrelas = Number(u.stars);
    const custo = custoEvolucao(estrelas, ctx.cfg);
    if (custo === null) throw new ErroEconomia("maximo", "Esta figurinha já está com 5 estrelas.");
    if (Number(u.fragments) < custo) throw new ErroEconomia("sem_fragmentos", `Faltam ${custo - Number(u.fragments)} fragmentos.`);
    await exec("UPDATE user_stickers SET stars = stars + 1, fragments = fragments - ? WHERE user_id = ? AND sticker_id = ?", [custo, userId, stickerId], ctx.conn);
    return { estrelas: estrelas + 1, fragmentos: Number(u.fragments) - custo };
  });
}
