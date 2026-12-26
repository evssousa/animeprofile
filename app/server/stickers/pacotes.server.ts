// Pacotes de figurinhas (docs/plano-economia-etapa2.md): oferta, abrir pacote e evoluir. Tudo roda dentro de `operacao`
// (carteira travada, chave única por pedido): preço, desconto, sorteio, repetidas e álbum completo são decididos aqui.
import { randomInt, randomUUID } from "node:crypto";
import { PACOTES, TIPOS_GERAIS, type TipoPacote } from "~/lib/economia/pacotes";
import { diaBrasilia, diaCheckin, proximaVirada } from "~/lib/economia/regras";
import { livresParaVenda, precosVenda, type PorRaridade } from "~/lib/economia/venda";
import { ORDEM_FALLBACK, custoEvolucao, figurinhaDoDia, ORDEM, pesosGerais, precoComDesconto, sortearRaridade, type Raridade, type Rng } from "~/lib/economia/sorteio";
import { exec, query } from "../db.server";
import { ErroEconomia, SaldoInsuficiente, operacao, type Ctx } from "../economia/carteira.server";
import { lerConfig } from "../economia/config.server";
import { numerosDasFigurinhas, weeklyFeaturedAlbum } from "./stickers.server";
import { registrarEvento } from "../missoes/progresso.server";

export type { TipoPacote };

type Figurinha = { id: string; rarity: Raridade; xp: number; album_id: string | null; name: string | null; thumb: string | null };
export type Sorteada = { id: string; rarity: Raridade; novo: boolean; name: string | null; thumb: string | null; /** Nome do álbum e número nele, para a carta. */ anime?: string | null; numero?: number };

export type ResultadoPacote = {
  tipo: TipoPacote;
  figurinhas: Sorteada[];
  dourado: boolean;
  xp: number;
  novas: number;
  fragmentos: number;
  custo: { ap: number; desconto: number };
  albumCompleto: { nome: string; coins: number; xp: number } | null;
};

const rngPadrao: Rng = (max) => randomInt(max);

/** Quanto custa cada tipo agora, em AP Coins (com desconto do destaque no pacote de álbum). */
async function precos(cfg: Awaited<ReturnType<typeof lerConfig>>, albumId: string | null) {
  const destaque = await weeklyFeaturedAlbum().catch(() => null);
  const desconto = albumId && destaque?.album.id === albumId ? destaque.discountPct : 0;
  const album5 = cfg["pacote.album5"];
  return {
    desconto,
    destaque,
    ap: { gratis: 0, diario: 0, album5: desconto ? precoComDesconto(album5, desconto) : album5, ...Object.fromEntries(TIPOS_GERAIS.map((t) => [t, cfg[`pacote.${t}`]])) } as Record<TipoPacote, number>,
  };
}

export async function primeiroGratisDisponivel(userId: string): Promise<boolean> {
  const [r] = await query<{ n: number }>("SELECT (SELECT COUNT(*) FROM user_stickers WHERE user_id = ?) + (SELECT COUNT(*) FROM sticker_pulls WHERE user_id = ?) AS n", [userId, userId]);
  return Number(r?.n ?? 0) === 0;
}

/** O pacote do dia vira na mesma hora do check-in e não acumula. */
const chaveDiario = (userId: string, agora: Date, viradaHora: number) => `diario:${userId}:${diaCheckin(agora, viradaHora)}`;

/** Os dois pacotes de graça. O presente vem antes: ele só vale para quem ainda não tem figurinha, e o do dia tiraria a vez dele. */
export async function pacotesGratis(userId: string, agora = new Date()): Promise<{ gratis: boolean; diario: boolean }> {
  if (await primeiroGratisDisponivel(userId)) return { gratis: true, diario: false };
  const hora = (await lerConfig())["checkin.virada_hora"];
  return { gratis: false, diario: !(await query("SELECT 1 FROM economy_ops WHERE idem_key = ?", [chaveDiario(userId, agora, hora)])).length };
}

/** Saldo, preço do pacote mais barato e o que está de graça, para a faixa "Próximo pacote" das missões. */
export async function metaPacote(userId: string): Promise<{ ap: number; alvo: number; gratis: boolean; diario: boolean }> {
  const [w] = await query<{ ap_coins: number }>("SELECT ap_coins FROM wallets WHERE user_id = ?", [userId]);
  return { ap: Number(w?.ap_coins ?? 0), alvo: (await lerConfig())["pacote.geral5_comum"], ...(await pacotesGratis(userId)) };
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
  const p = await precos(cfg, albumId ?? null);
  const [w] = await query<{ ap_coins: number; rubis: number }>("SELECT ap_coins, rubis FROM wallets WHERE user_id = ?", [userId]);
  const ativas = await query<Figurinha>("SELECT id, rarity, xp, album_id, name, COALESCE(thumb_url, image_url) AS thumb FROM sticker_catalog WHERE active = 1 AND rarity IN ('epico','lendario') AND image_url IS NOT NULL");
  const diaId = figurinhaDoDia(ativas.map((f) => f.id), diaBrasilia(agora));
  const dia = ativas.find((f) => f.id === diaId);
  let albumAtivas = 0;
  if (albumId) albumAtivas = Number((await query<{ n: number }>("SELECT COUNT(*) AS n FROM sticker_catalog WHERE album_id = ? AND active = 1", [albumId]))[0]?.n ?? 0);
  return {
    saldo: { ap: Number(w?.ap_coins ?? 0), rubis: Number(w?.rubis ?? 0) },
    ...(await pacotesGratis(userId, agora)),
    /** Quando o próximo pacote do dia fica disponível (ISO). */
    proximoDiario: proximaVirada(agora, cfg["checkin.virada_hora"]),
    venda: precosVenda(cfg),
    ap: p.ap,
    /** Preço do pacote de álbum sem o desconto. */
    baseAlbum: cfg["pacote.album5"],
    desconto: p.desconto,
    destaque: p.destaque ? { slug: p.destaque.album.slug, nome: p.destaque.album.name, capa: p.destaque.album.coverUrl, id: p.destaque.album.id, desconto: p.destaque.discountPct } : null,
    albumSorteavel: albumId ? albumAtivas > 0 : null,
    figurinhaDoDia: dia ? { id: dia.id, nome: dia.name, thumb: dia.thumb, rarity: dia.rarity } : null,
    chances: { ...pesosGerais(cfg), douradoPct: cfg["sorteio.dourado_bp"] / 100, figDiaPct: cfg["sorteio.fig_dia_pct"] },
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

export type PedidoPacote = { tipo: TipoPacote; albumId?: string | null; pedido: string; precoVisto?: { ap?: number } };

/** Abre um pacote. `pedido` é um UUID gerado na tela: repetir devolve o mesmo resultado sem cobrar de novo. */
export async function abrirPacote(userId: string, p: PedidoPacote, rng: Rng = rngPadrao, agora = new Date()) {
  const { quantas: n, minima, dourado: podeDourado } = PACOTES[p.tipo];
  const ehAlbum = p.tipo === "album5";
  if (ehAlbum && !p.albumId) throw new ErroEconomia("sem_album", "Escolha um álbum.", 400);
  const albumId = ehAlbum ? p.albumId! : null;
  const viradaHora = (await lerConfig())["checkin.virada_hora"];
  const chave = p.tipo === "gratis" ? `gratis:${userId}` : p.tipo === "diario" ? chaveDiario(userId, agora, viradaHora) : `pacote:${userId}:${p.pedido}`;
  const r = await operacao(
    userId,
    "pacote",
    chave,
    async (ctx) => {
      const cfg = ctx.cfg;
      const [recentes] = await query<{ n: number }>("SELECT COUNT(*) AS n FROM economy_ops WHERE user_id = ? AND kind = 'pacote' AND created_at > UTC_TIMESTAMP(3) - INTERVAL 1 MINUTE", [userId], ctx.conn);
      if (Number(recentes.n) > cfg["pacote.limite_minuto"]) throw new ErroEconomia("limite", "Calma: muitos pacotes em pouco tempo.", 429);

      if (p.tipo === "gratis" && !(await primeiroGratisDisponivel(userId))) throw new ErroEconomia("gratis_indisponivel", "O pacote grátis já foi usado.");
      if (p.tipo === "diario" && (await primeiroGratisDisponivel(userId))) throw new ErroEconomia("presente_antes", "Abra primeiro o seu presente de boas-vindas.");
      const pr = await precos(cfg, albumId);
      const custoAp = pr.ap[p.tipo];
      if (p.precoVisto?.ap !== undefined && p.precoVisto.ap !== custoAp) throw new ErroEconomia("preco_mudou", `O preço mudou para ${custoAp} AP Coins. Confirme de novo.`);
      try {
        if (custoAp) await ctx.debitar("ap", custoAp, "pacote");
      } catch (e) {
        if (e instanceof SaldoInsuficiente) throw new ErroEconomia("sem_saldo", `Faltam ${e.falta} AP Coins para este pacote.`);
        throw e;
      }

      const ativas = await query<Figurinha>(
        `SELECT id, rarity, xp, album_id, name, COALESCE(thumb_url, image_url) AS thumb FROM sticker_catalog WHERE active = 1 ${albumId ? "AND album_id = ?" : ""} ORDER BY id`,
        albumId ? [albumId] : [],
        ctx.conn,
      );
      // Pacote com raridade mínima: as de baixo nem entram, então a promessa vale mesmo se faltar figurinha de alguma raridade.
      const pool = ativas.filter((f) => ORDEM.indexOf(f.rarity) >= ORDEM.indexOf(minima));
      if (pool.length === 0) throw new ErroEconomia("sem_figurinhas", "Não há figurinhas no sorteio agora.");
      const porRaridade = (r: Raridade) => pool.filter((f) => f.rarity === r);
      const escolher = (r: Raridade) => {
        for (const alvo of ORDEM_FALLBACK[r]) {
          const l = porRaridade(alvo);
          if (l.length) return l[rng(l.length)];
        }
        return pool[rng(pool.length)];
      };

      const dourado = podeDourado && rng(10000) < cfg["sorteio.dourado_bp"];
      const doDia = !ehAlbum ? figurinhaDoDia(ativas.filter((f) => (f.rarity === "epico" || f.rarity === "lendario") && f.thumb).map((f) => f.id), diaBrasilia(agora)) : null;
      const sorteadas: Figurinha[] = [];
      for (let i = 0; i < n; i++) {
        const rar = dourado ? "lendario" : sortearRaridade(rng, pesosGerais(cfg), minima);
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
        [ctx.opId, userId, p.tipo, albumId, n, custoAp, 0, pr.desconto, dourado ? 1 : 0, xp, JSON.stringify(saida.map((s) => ({ id: s.id, rarity: s.rarity, novo: s.novo })))],
        ctx.conn,
      );
      const resultado: ResultadoPacote = { tipo: p.tipo, figurinhas: saida, dourado, xp, novas, fragmentos, custo: { ap: custoAp, desconto: pr.desconto }, albumCompleto };
      return resultado;
    },
    agora,
  );
  if (!r.repetido) await registrarEvento(userId, "abrir_pacote", { agora });
  await comNomeDoAlbum(r.resultado.figurinhas).catch(() => {});
  return r;
}

/** Nome do anime e número de cada figurinha na carta. Fora da transação: se falhar, o pacote continua valendo. */
async function comNomeDoAlbum(figs: Sorteada[]) {
  const ids = [...new Set(figs.map((f) => f.id))];
  if (!ids.length) return;
  const [numeros, albuns] = await Promise.all([
    numerosDasFigurinhas(ids),
    query<{ id: string; nome: string }>(`SELECT c.id, a.name AS nome FROM sticker_catalog c JOIN sticker_albums a ON a.id = c.album_id WHERE c.id IN (${ids.map(() => "?").join(",")})`, ids),
  ]);
  const nomes = new Map(albuns.map((a) => [a.id, a.nome]));
  for (const f of figs) {
    f.anime = nomes.get(f.id) ?? null;
    f.numero = numeros.get(f.id);
  }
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

export type PedidoVenda = { pedido: string; /** Quanto a tela disse que a pessoa receberia. */ apVisto: number } & ({ itens: { id: string; qtd: number }[] } | { raridades: Raridade[] });

/** Quantas repetidas de cada raridade dá para vender agora. */
export async function repetidasLivres(userId: string): Promise<PorRaridade> {
  const linhas = await query<{ rarity: Raridade; n: number }>(
    "SELECT c.rarity, SUM(GREATEST(LEAST(us.count - 1, us.fragments), 0)) AS n FROM user_stickers us JOIN sticker_catalog c ON c.id = us.sticker_id WHERE us.user_id = ? AND us.count > 1 GROUP BY c.rarity",
    [userId],
  );
  return { comum: 0, raro: 0, epico: 0, lendario: 0, ...Object.fromEntries(linhas.map((l) => [l.rarity, Number(l.n)])) };
}

/** Vende repetidas por AP Coins. A última cópia nunca sai, e cada venda gasta o fragmento da repetida (vender ou evoluir, não os dois). */
export async function venderFigurinhas(userId: string, p: PedidoVenda) {
  return operacao(userId, "venda_figurinha", `venda-fig:${userId}:${p.pedido}`, async (ctx) => {
    const precos = precosVenda(ctx.cfg);
    const pedidas = "itens" in p ? new Map(p.itens.map((i) => [i.id, i.qtd])) : null;
    const chaves = "itens" in p ? p.itens.map((i) => i.id) : p.raridades;
    if (!chaves.length) throw new ErroEconomia("nada", "Escolha o que vender.", 400);
    const linhas = await query<{ sticker_id: string; count: number; fragments: number; rarity: Raridade }>(
      `SELECT us.sticker_id, us.count, us.fragments, c.rarity FROM user_stickers us JOIN sticker_catalog c ON c.id = us.sticker_id
        WHERE us.user_id = ? AND us.count > 1 AND ${pedidas ? "us.sticker_id" : "c.rarity"} IN (${chaves.map(() => "?").join(",")}) ORDER BY us.sticker_id FOR UPDATE`,
      [userId, ...chaves],
      ctx.conn,
    );
    let ap = 0;
    let qtd = 0;
    for (const l of linhas) {
      const livres = livresParaVenda(Number(l.count), Number(l.fragments));
      const n = pedidas ? pedidas.get(l.sticker_id)! : livres;
      if (n > livres) throw new ErroEconomia("mudou", "Suas repetidas mudaram. Confira e tente de novo.");
      if (!n) continue;
      await exec("UPDATE user_stickers SET count = count - ?, fragments = fragments - ? WHERE user_id = ? AND sticker_id = ?", [n, n, userId, l.sticker_id], ctx.conn);
      ap += n * precos[l.rarity];
      qtd += n;
    }
    if (!qtd) throw new ErroEconomia("nada", "Você não tem repetidas livres para vender.");
    if (ap !== p.apVisto || (pedidas && linhas.length !== pedidas.size)) throw new ErroEconomia("mudou", "Suas repetidas ou os preços mudaram. Confira e tente de novo.");
    ctx.devolver(ap, "venda_figurinha"); // não conta como ganho: senão abrir e vender em círculo inflaria os totais da semana e do mês
    return { qtd, ap, saldo: ctx.carteira.ap_coins };
  });
}
