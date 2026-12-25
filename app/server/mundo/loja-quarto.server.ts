// Loja do quarto (docs/plano-quarto-lacos-loja.md e plano-quarto-otaku-2.md): móveis e roupas do boneco com AP Coins; vender móveis de
// volta pela metade do preço. Tudo pela porta única da carteira (`operacao`): saldo travado, chave por pedido (repetir não cobra de
// novo), extrato. O kit inicial é grátis e sem limite. Item de época só é vendido na época; quem comprou fica com ele.
import type { AVenda, MovelDaLoja } from "~/components/mundo/EditorLugar";
import type { Roupa, RoupaDaLoja } from "~/components/mundo/Provador";
import { inicioSemana } from "~/lib/economia/regras";
import { ateQuando, epocasAbertas, janelaAberta, nomeDaEpoca } from "~/lib/mundo/epocas";
import { semanaSeguinte, sortearVitrine } from "~/lib/mundo/vitrine-semana";
import { lerConfig } from "~/server/economia/config.server";
import { exec, query } from "~/server/db.server";
import { ErroEconomia, operacao, SaldoInsuficiente, type Ctx } from "~/server/economia/carteira.server";
import { registrarEvento } from "~/server/missoes/progresso.server";
import { itensAVenda, obterItem, obterItens, type ItemMundo, type TipoItem } from "./catalogo.server";
import { paraMovel } from "./editor-lugar.server";

/** Metade do preço, arredondada para baixo (mínimo 1 se o item custa algo). */
export const valorDeVenda = (preco: number) => (preco > 0 ? Math.max(1, Math.floor(preco / 2)) : 0);
/** Cópias de um mesmo móvel por pessoa. */
export const MAX_COPIAS = 20;
export const PEDIDO = /^[A-Za-z0-9_-]{6,40}$/;

const daEpoca = (i: ItemMundo): Pick<AVenda, "epoca"> => (i.season ? { epoca: { id: i.season, nome: nomeDaEpoca(i.season), ate: ateQuando(i.season) ?? "" } } : {});
/** Os de época primeiro (a venda acaba logo); o resto, na ordem que veio. */
const epocaPrimeiro = <T extends AVenda>(l: T[]): T[] => [...l.filter((i) => i.epoca), ...l.filter((i) => !i.epoca)];

export const paraRoupa = (i: ItemMundo): Roupa => ({ id: i.id, name: i.name, slot: i.slot, freeColors: i.freeColors, model: i.model, thumbUrl: i.thumbUrl, status: i.status });

/** Os móveis "só na vitrine" sorteados para a semana de `agora` (ou a semana dada). */
export async function idsDaVitrine(semana = inicioSemana(new Date())): Promise<number[]> {
  const linhas = await query<{ id: number }>("SELECT id FROM world_items WHERE kind = 'movel' AND status = 'active' AND starter = 0 AND currency = 'coins' AND price > 0 AND weekly_only = 1 AND season IS NULL ORDER BY id");
  return sortearVitrine(linhas.map((l) => Number(l.id)), semana, (await lerConfig())["quarto.vitrine_qtd"]);
}

/** Móveis à venda (ativos, fora do kit inicial, em AP Coins): os da época, os da semana e depois a loja fixa. */
export async function vitrineDaLoja(): Promise<MovelDaLoja[]> {
  const [semana, fixos] = await Promise.all([idsDaVitrine().then(obterItens), itensAVenda("movel", epocasAbertas())]);
  const lista = fixos.map((i): MovelDaLoja => ({ ...paraMovel(i), preco: i.price, ...daEpoca(i) }));
  return [...lista.filter((i) => i.epoca), ...semana.map((i) => ({ ...paraMovel(i), preco: i.price, semana: true })), ...lista.filter((i) => !i.epoca)];
}

/** Roupas, cabelos e acessórios à venda, os da época primeiro. */
export async function roupasDaLoja(): Promise<RoupaDaLoja[]> {
  return epocaPrimeiro((await itensAVenda("vestivel", epocasAbertas())).map((i) => ({ ...paraRoupa(i), preco: i.price, ...daEpoca(i) })));
}

export type MovelDoTrilho = { id: number; name: string; thumbUrl: string | null; preco: number; aviso: string | null };

/** Móveis mostrados no início do quarto: os da época e os da semana (a venda acaba), depois os mais novos. Leve: sem os modelos 3D. */
export async function moveisDoTrilho(n = 8): Promise<MovelDoTrilho[]> {
  const [semana, epocas] = [await idsDaVitrine(), epocasAbertas()];
  const linhas = await query<{ id: number; name: string; thumb_url: string | null; price: number; season: string | null }>(
    `SELECT id, name, thumb_url, price, season FROM world_items WHERE kind = 'movel' AND status = 'active' AND starter = 0 AND currency = 'coins' AND price > 0
       AND (season IS NULL OR season IN (?)) AND (weekly_only = 0 OR id IN (?)) ORDER BY (season IS NOT NULL) DESC, (id IN (?)) DESC, id DESC LIMIT 60`,
    [epocas.length ? epocas : [""], semana.length ? semana : [0], semana.length ? semana : [0]],
  );
  const daSemana = new Set(semana);
  // metade de época (um pouco de cada uma), o resto da semana e da loja
  const deEpoca = epocas.flatMap((e) => linhas.filter((l) => l.season === e).slice(0, Math.max(1, Math.floor(n / 2 / epocas.length))));
  const lista = [...deEpoca, ...linhas.filter((l) => !l.season), ...linhas.filter((l) => l.season && !deEpoca.includes(l))].slice(0, Math.max(1, Math.min(n, 24)));
  return lista.map((l) => {
    const e = epocas.find((x) => x === l.season);
    return { id: Number(l.id), name: l.name, thumbUrl: l.thumb_url, preco: Number(l.price), aviso: e ? ateQuando(e) : daSemana.has(Number(l.id)) ? "só até domingo" : null };
  });
}

/** Para o painel: os nomes desta semana e da próxima. */
export async function previaDaVitrine(): Promise<{ esta: string[]; proxima: string[] }> {
  const semana = inicioSemana(new Date());
  const [esta, proxima] = await Promise.all([idsDaVitrine(semana).then(obterItens), idsDaVitrine(semanaSeguinte(semana)).then(obterItens)]);
  return { esta: esta.map((i) => i.name), proxima: proxima.map((i) => i.name) };
}

export async function saldoAp(userId: string): Promise<number> {
  const [w] = await query<{ ap_coins: number }>("SELECT ap_coins FROM wallets WHERE user_id = ?", [userId]);
  return Number(w?.ap_coins ?? 0);
}

export type RespostaLoja = { ok: true; qtd: number; saldo: number; valor: number; msg: string } | { ok: false; msg: string };

function conferirItem(i: ItemMundo | null | undefined, tipo: TipoItem): ItemMundo {
  const este = tipo === "movel" ? "Este móvel" : "Esta peça";
  if (!i || i.kind !== tipo || i.status !== "active") throw new ErroEconomia("nao_existe", `${este} não está mais à venda.`, 404);
  if (i.starter) throw new ErroEconomia("kit", `${este} é do kit inicial: já é seu, sem limite.`, 409);
  if (i.currency !== "coins" || i.price <= 0) throw new ErroEconomia("nao_vende", `${este} não está à venda.`, 409);
  return i;
}
/** À venda hoje? (época aberta e, se for da vitrine, na semana dela) */
async function conferirVenda(i: ItemMundo): Promise<void> {
  if (i.season && !janelaAberta(i.season)) throw new ErroEconomia("fora_da_epoca", `${i.name} só é vendido na época: ${nomeDaEpoca(i.season)}.`, 409);
  if (i.weeklyOnly && !(await idsDaVitrine()).includes(i.id)) throw new ErroEconomia("fora_da_semana", "Esse móvel só é vendido na semana em que aparece na vitrine.", 409);
}

export async function debitarAp(ctx: Ctx, valor: number) {
  try {
    await ctx.debitar("ap", valor, "loja_quarto");
  } catch (e) {
    if (e instanceof SaldoInsuficiente) throw new ErroEconomia("sem_saldo", `Faltam ${e.falta} AP Coins. Missões e check-in rendem AP.`, 409);
    throw e;
  }
}

/** Compra 1 cópia. `precoVisto` detecta mudança de preço entre a tela e o clique. */
export async function comprarMovel(userId: string, itemId: number, pedido: string, precoVisto: number): Promise<RespostaLoja> {
  if (!PEDIDO.test(pedido)) return { ok: false, msg: "Pedido inválido." };
  try {
    const item = conferirItem(await obterItem(itemId), "movel");
    await conferirVenda(item);
    const r = await operacao(userId, "loja_quarto", `quarto:compra:${userId}:${pedido}`, async (ctx) => {
      if (item.price !== precoVisto) throw new ErroEconomia("preco_mudou", `O preço mudou para ${item.price} AP Coins. Confira e compre de novo.`, 409);
      const [inv] = await query<{ qty: number }>("SELECT qty FROM world_inventory WHERE user_id = ? AND item_id = ? FOR UPDATE", [userId, itemId], ctx.conn);
      const tem = Number(inv?.qty ?? 0);
      if (tem >= MAX_COPIAS) throw new ErroEconomia("limite", `Você já tem ${MAX_COPIAS} cópias deste móvel.`, 409);
      await debitarAp(ctx, item.price);
      await exec(
        "INSERT INTO world_inventory (user_id, item_id, qty, source) VALUES (?, ?, 1, 'loja') ON DUPLICATE KEY UPDATE qty = qty + 1, source = 'loja'",
        [userId, itemId],
        ctx.conn,
      );
      return { qtd: tem + 1, saldo: ctx.carteira.ap_coins, valor: item.price };
    });
    if (!r.repetido) {
      await registrarEvento(userId, "comprar_movel", { ref: `movel:${itemId}` });
      if (item.season) await registrarEvento(userId, "comprar_epoca", { ref: `item:${itemId}` });
    }
    return { ok: true, ...r.resultado, msg: `${item.name} comprado por ${item.price} AP Coins.` };
  } catch (e) {
    if (e instanceof ErroEconomia) return { ok: false, msg: e.message };
    throw e;
  }
}

export type RespostaRoupas = { ok: true; comprados: number[]; saldo: number; msg: string } | { ok: false; msg: string };

/** Compra de uma vez as peças que o boneco está provando (1 cópia de cada; as que a pessoa já tem não são cobradas). `totalVisto`: o
 * valor que estava no botão. */
export async function comprarRoupas(userId: string, ids: number[], pedido: string, totalVisto: number): Promise<RespostaRoupas> {
  const unicos = [...new Set(ids)];
  if (!PEDIDO.test(pedido) || !unicos.length || unicos.length > 12) return { ok: false, msg: "Pedido inválido." };
  try {
    const achados = new Map((await obterItens(unicos)).map((i) => [i.id, i]));
    const itens = unicos.map((id) => conferirItem(achados.get(id), "vestivel"));
    for (const i of itens) await conferirVenda(i);
    const r = await operacao(userId, "loja_quarto", `quarto:roupa:${userId}:${pedido}`, async (ctx) => {
      const tem = new Set((await query<{ item_id: number }>(`SELECT item_id FROM world_inventory WHERE user_id = ? AND item_id IN (${unicos.map(() => "?").join(",")}) FOR UPDATE`, [userId, ...unicos], ctx.conn)).map((x) => Number(x.item_id)));
      const novos = itens.filter((i) => !tem.has(i.id));
      const total = novos.reduce((s, i) => s + i.price, 0);
      if (total && total !== totalVisto) throw new ErroEconomia("preco_mudou", `O valor mudou para ${total} AP Coins. Confira e compre de novo.`, 409);
      if (total) await debitarAp(ctx, total);
      for (const i of novos) await exec("INSERT INTO world_inventory (user_id, item_id, qty, source) VALUES (?, ?, 1, 'loja') ON DUPLICATE KEY UPDATE qty = qty", [userId, i.id], ctx.conn);
      return { comprados: novos.map((i) => i.id), saldo: ctx.carteira.ap_coins };
    });
    if (!r.repetido)
      for (const id of r.resultado.comprados) {
        await registrarEvento(userId, "comprar_roupa", { ref: `roupa:${id}` });
        if (achados.get(id)?.season) await registrarEvento(userId, "comprar_epoca", { ref: `item:${id}` });
      }
    const n = r.resultado.comprados.length;
    return { ok: true, ...r.resultado, msg: !n ? "Essas peças já são suas." : n === 1 ? `${achados.get(r.resultado.comprados[0])!.name} já é seu.` : `${n} peças novas são suas.` };
  } catch (e) {
    if (e instanceof ErroEconomia) return { ok: false, msg: e.message };
    throw e;
  }
}

/** Vende 1 cópia pela metade do preço atual. Só o que sobra fora do quarto salvo. */
export async function venderMovel(userId: string, itemId: number, pedido: string): Promise<RespostaLoja> {
  if (!PEDIDO.test(pedido)) return { ok: false, msg: "Pedido inválido." };
  try {
    const item = conferirItem(await obterItem(itemId), "movel");
    const valor = valorDeVenda(item.price);
    const r = await operacao(userId, "loja_quarto", `quarto:venda:${userId}:${pedido}`, async (ctx) => {
      const [inv] = await query<{ qty: number }>("SELECT qty FROM world_inventory WHERE user_id = ? AND item_id = ? FOR UPDATE", [userId, itemId], ctx.conn);
      const tem = Number(inv?.qty ?? 0);
      const [p] = await query<{ n: number }>(
        "SELECT COUNT(*) AS n FROM place_pieces pp JOIN places p ON p.id = pp.place_id WHERE p.user_id = ? AND p.kind = 'quarto' AND pp.item_id = ?",
        [userId, itemId],
        ctx.conn,
      );
      const noQuarto = Number(p?.n ?? 0);
      if (tem - noQuarto < 1) throw new ErroEconomia("no_quarto", tem ? "Todas as cópias estão no quarto salvo. Guarde uma e salve antes de vender." : "Você não tem este móvel.", 409);
      if (tem === 1) await exec("DELETE FROM world_inventory WHERE user_id = ? AND item_id = ?", [userId, itemId], ctx.conn);
      else await exec("UPDATE world_inventory SET qty = qty - 1 WHERE user_id = ? AND item_id = ?", [userId, itemId], ctx.conn);
      ctx.devolver(valor, "venda_quarto");
      return { qtd: tem - 1, saldo: ctx.carteira.ap_coins, valor };
    });
    return { ok: true, ...r.resultado, msg: `${item.name} vendido por ${r.resultado.valor} AP Coins.` };
  } catch (e) {
    if (e instanceof ErroEconomia) return { ok: false, msg: e.message };
    throw e;
  }
}
