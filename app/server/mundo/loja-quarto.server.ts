// Loja do quarto (docs/plano-quarto-lacos-loja.md): comprar móveis com AP Coins e vender de volta pela metade do preço.
// Tudo pela porta única da carteira (`operacao`): saldo travado, chave por pedido (repetir não cobra de novo), extrato.
// O kit inicial é grátis e sem limite: não se compra nem se vende. Vender só o que sobra fora do quarto SALVO.
import type { Movel } from "~/components/mundo/EditorLugar";
import { inicioSemana } from "~/lib/economia/regras";
import { semanaSeguinte, sortearVitrine } from "~/lib/mundo/vitrine-semana";
import { lerConfig } from "~/server/economia/config.server";
import { exec, query } from "~/server/db.server";
import { ErroEconomia, operacao, SaldoInsuficiente } from "~/server/economia/carteira.server";
import { registrarEvento } from "~/server/missoes/progresso.server";
import { obterItem, type ItemMundo } from "./catalogo.server";
import { paraMovel } from "./editor-lugar.server";

/** Metade do preço, arredondada para baixo (mínimo 1 se o item custa algo). */
export const valorDeVenda = (preco: number) => (preco > 0 ? Math.max(1, Math.floor(preco / 2)) : 0);
/** Cópias de um mesmo móvel por pessoa. */
export const MAX_COPIAS = 20;
const PEDIDO = /^[A-Za-z0-9_-]{6,40}$/;

export type MovelDaLoja = Movel & { preco: number; semana?: boolean };

/** Os móveis "só na vitrine" sorteados para a semana de `agora` (ou a semana dada). */
export async function idsDaVitrine(semana = inicioSemana(new Date())): Promise<number[]> {
  const linhas = await query<{ id: number }>("SELECT id FROM world_items WHERE kind = 'movel' AND status = 'active' AND starter = 0 AND currency = 'coins' AND price > 0 AND weekly_only = 1 ORDER BY id");
  return sortearVitrine(linhas.map((l) => Number(l.id)), semana, (await lerConfig())["quarto.vitrine_qtd"]);
}

const itensDe = async (ids: number[]) => (await Promise.all(ids.map((id) => obterItem(id)))).filter((i): i is ItemMundo => i !== null);

/** Móveis à venda (ativos, fora do kit inicial, em AP Coins): primeiro os da semana, depois a loja fixa. */
export async function vitrineDaLoja(): Promise<MovelDaLoja[]> {
  const linhas = await query<{ id: number }>("SELECT id FROM world_items WHERE kind = 'movel' AND status = 'active' AND starter = 0 AND currency = 'coins' AND price > 0 AND weekly_only = 0 ORDER BY price, sort_order, id");
  const [semana, fixos] = await Promise.all([idsDaVitrine().then(itensDe), itensDe(linhas.map((l) => Number(l.id)))]);
  return [...semana.map((i) => ({ ...paraMovel(i), preco: i.price, semana: true })), ...fixos.map((i) => ({ ...paraMovel(i), preco: i.price }))];
}

export type MovelDoTrilho = { id: number; name: string; thumbUrl: string | null; preco: number; aviso: string | null };

/** Móveis mostrados no início do quarto: os que só ficam até domingo, depois os mais novos da loja. Leve: sem os modelos 3D. */
export async function moveisDoTrilho(n = 8): Promise<MovelDoTrilho[]> {
  const semana = await idsDaVitrine();
  const linhas = await query<{ id: number; name: string; thumb_url: string | null; price: number }>(
    `SELECT id, name, thumb_url, price FROM world_items WHERE kind = 'movel' AND status = 'active' AND starter = 0 AND currency = 'coins' AND price > 0
       AND (weekly_only = 0${semana.length ? " OR id IN (?)" : ""}) ORDER BY ${semana.length ? "(id IN (?)) DESC, " : ""}id DESC LIMIT ${Math.max(1, Math.min(n, 24))}`,
    semana.length ? [semana, semana] : [],
  );
  const daSemana = new Set(semana);
  return linhas.map((l) => ({ id: Number(l.id), name: l.name, thumbUrl: l.thumb_url, preco: Number(l.price), aviso: daSemana.has(Number(l.id)) ? "só até domingo" : null }));
}

/** Para o painel: os nomes desta semana e da próxima. */
export async function previaDaVitrine(): Promise<{ esta: string[]; proxima: string[] }> {
  const semana = inicioSemana(new Date());
  const [esta, proxima] = await Promise.all([idsDaVitrine(semana).then(itensDe), idsDaVitrine(semanaSeguinte(semana)).then(itensDe)]);
  return { esta: esta.map((i) => i.name), proxima: proxima.map((i) => i.name) };
}

export async function saldoAp(userId: string): Promise<number> {
  const [w] = await query<{ ap_coins: number }>("SELECT ap_coins FROM wallets WHERE user_id = ?", [userId]);
  return Number(w?.ap_coins ?? 0);
}

export type RespostaLoja = { ok: true; qtd: number; saldo: number; valor: number; msg: string } | { ok: false; msg: string };

function conferirMovel(i: ItemMundo | null): ItemMundo {
  if (!i || i.kind !== "movel" || i.status !== "active") throw new ErroEconomia("nao_existe", "Este móvel não está mais disponível.", 404);
  if (i.starter) throw new ErroEconomia("kit", "Este móvel é do kit inicial: já é seu, sem limite.", 409);
  if (i.currency !== "coins" || i.price <= 0) throw new ErroEconomia("nao_vende", "Este móvel não está à venda.", 409);
  return i;
}

/** Compra 1 cópia. `precoVisto` detecta mudança de preço entre a tela e o clique. */
export async function comprarMovel(userId: string, itemId: number, pedido: string, precoVisto: number): Promise<RespostaLoja> {
  if (!PEDIDO.test(pedido)) return { ok: false, msg: "Pedido inválido." };
  try {
    const item = conferirMovel(await obterItem(itemId));
    if (item.weeklyOnly && !(await idsDaVitrine()).includes(item.id)) return { ok: false, msg: "Esse móvel só é vendido na semana em que aparece na vitrine." };
    const r = await operacao(userId, "loja_quarto", `quarto:compra:${userId}:${pedido}`, async (ctx) => {
      if (item.price !== precoVisto) throw new ErroEconomia("preco_mudou", `O preço mudou para ${item.price} AP Coins. Confira e compre de novo.`, 409);
      const [inv] = await query<{ qty: number }>("SELECT qty FROM world_inventory WHERE user_id = ? AND item_id = ? FOR UPDATE", [userId, itemId], ctx.conn);
      const tem = Number(inv?.qty ?? 0);
      if (tem >= MAX_COPIAS) throw new ErroEconomia("limite", `Você já tem ${MAX_COPIAS} cópias deste móvel.`, 409);
      try {
        await ctx.debitar("ap", item.price, "loja_quarto");
      } catch (e) {
        if (e instanceof SaldoInsuficiente) throw new ErroEconomia("sem_saldo", `Faltam ${e.falta} AP Coins. Missões e check-in rendem AP.`, 409);
        throw e;
      }
      await exec(
        "INSERT INTO world_inventory (user_id, item_id, qty, source) VALUES (?, ?, 1, 'loja') ON DUPLICATE KEY UPDATE qty = qty + 1, source = 'loja'",
        [userId, itemId],
        ctx.conn,
      );
      return { qtd: tem + 1, saldo: ctx.carteira.ap_coins, valor: item.price };
    });
    if (!r.repetido) await registrarEvento(userId, "comprar_movel", { ref: `movel:${itemId}` });
    return { ok: true, ...r.resultado, msg: `${item.name} comprado por ${item.price} AP Coins.` };
  } catch (e) {
    if (e instanceof ErroEconomia) return { ok: false, msg: e.message };
    throw e;
  }
}

/** Vende 1 cópia pela metade do preço atual. Só o que sobra fora do quarto salvo. */
export async function venderMovel(userId: string, itemId: number, pedido: string): Promise<RespostaLoja> {
  if (!PEDIDO.test(pedido)) return { ok: false, msg: "Pedido inválido." };
  try {
    const item = conferirMovel(await obterItem(itemId));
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
