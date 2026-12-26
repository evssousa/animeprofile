// Compra de estilos do quarto (piso, papel, clima, tamanho) e de conjuntos prontos, com AP Coins, pela porta única da carteira. Cada estilo
// se compra uma vez e fica em world_unlocks. docs/plano-quarto-otaku-2.md
import type { PoolConnection } from "mysql2/promise";
import type { ConjuntoDaLoja, LojaDeEstilos } from "~/components/mundo/usuario/GavetaEstilos";
import { ateQuando, epocasAbertas, janelaAberta, nomeDaEpoca } from "~/lib/mundo/epocas";
import { CONJUNTOS, conjuntoDe, contaDoConjunto } from "~/lib/mundo/conjuntos";
import { codigosUsados, produtoEstilo } from "~/lib/mundo/estilos";
import type { Estilo } from "~/lib/mundo/lugar";
import { exec, query } from "~/server/db.server";
import { ErroEconomia, operacao } from "~/server/economia/carteira.server";
import { registrarEvento } from "~/server/missoes/progresso.server";
import { debitarAp, PEDIDO } from "./loja-quarto.server";

export async function estilosDoUsuario(userId: string, conn?: PoolConnection): Promise<string[]> {
  return (await query<{ code: string }>("SELECT code FROM world_unlocks WHERE user_id = ? ORDER BY created_at, code", [userId], conn)).map((l) => l.code);
}

/** Estilos pagos que o quarto novo usa sem a pessoa ter. O que já estava salvo nele continua valendo. */
export async function problemaDosEstilos(conn: PoolConnection, userId: string, novo: { estilo: Estilo; w: number }, antes: { estilo: Estilo; w: number }): Promise<string | null> {
  const ja = new Set(codigosUsados(antes.estilo, antes.w));
  const falta = codigosUsados(novo.estilo, novo.w).filter((c) => !ja.has(c));
  if (!falta.length) return null;
  const tem = new Set(await estilosDoUsuario(userId, conn));
  const sem = falta.find((c) => !tem.has(c));
  return sem ? `Você ainda não tem “${produtoEstilo(sem)!.nome}”.` : null;
}

type ItemDoConjunto = { id: number; slug: string; name: string; price: number; thumb_url: string | null };
async function itensDosConjuntos(slugs: string[], conn?: PoolConnection): Promise<Map<string, ItemDoConjunto>> {
  if (!slugs.length) return new Map();
  const l = await query<ItemDoConjunto>("SELECT id, slug, name, price, thumb_url FROM world_items WHERE kind = 'movel' AND status = 'active' AND starter = 0 AND currency = 'coins' AND slug IN (?)", [slugs], conn);
  return new Map(l.map((i) => [i.slug, { ...i, id: Number(i.id), price: Number(i.price) }]));
}

/** O que a gaveta precisa: épocas abertas (com a data final) e os conjuntos à venda hoje, os da época primeiro. */
export async function lojaDeEstilos(): Promise<LojaDeEstilos> {
  const abertas = epocasAbertas();
  const ativos = CONJUNTOS.filter((c) => !c.epoca || abertas.includes(c.epoca));
  const itens = await itensDosConjuntos([...new Set(ativos.flatMap((c) => c.itens))]);
  const conjuntos = ativos
    .filter((c) => c.itens.every((s) => itens.has(s)))
    .map((c): ConjuntoDaLoja => ({ ...c, itens: c.itens.map((s) => { const i = itens.get(s)!; return { id: i.id, slug: s, nome: i.name, preco: i.price, thumbUrl: i.thumb_url }; }), ate: c.epoca ? ateQuando(c.epoca) : null }));
  return { epocas: Object.fromEntries(abertas.map((e) => [e, ateQuando(e) ?? ""])), conjuntos: [...conjuntos.filter((c) => c.ate), ...conjuntos.filter((c) => !c.ate)] };
}

export type RespostaEstilo = { ok: true; saldo: number; estilos: string[]; qtds?: Record<number, number>; msg: string } | { ok: false; msg: string };

export async function comprarEstilo(userId: string, codigo: string, pedido: string, precoVisto: number): Promise<RespostaEstilo> {
  const p = produtoEstilo(codigo);
  if (!PEDIDO.test(pedido) || !p || p.preco <= 0) return { ok: false, msg: "Estilo inválido." };
  if (p.epoca && !janelaAberta(p.epoca)) return { ok: false, msg: `${p.nome} só é vendido na época: ${nomeDaEpoca(p.epoca)}.` };
  try {
    const r = await operacao(userId, "loja_quarto", `quarto:estilo:${userId}:${pedido}`, async (ctx) => {
      const tem = (await estilosDoUsuario(userId, ctx.conn)).includes(codigo);
      if (!tem) {
        if (p.preco !== precoVisto) throw new ErroEconomia("preco_mudou", `O preço mudou para ${p.preco} AP Coins. Confira e compre de novo.`, 409);
        await debitarAp(ctx, p.preco);
        await exec("INSERT INTO world_unlocks (user_id, code, price) VALUES (?, ?, ?)", [userId, codigo, p.preco], ctx.conn);
      }
      return { novo: !tem, saldo: ctx.carteira.ap_coins };
    });
    if (!r.repetido && r.resultado.novo) {
      await registrarEvento(userId, "comprar_estilo", { ref: `estilo:${codigo}` });
      if (p.epoca) await registrarEvento(userId, "comprar_epoca", { ref: `estilo:${codigo}` });
    }
    return { ok: true, saldo: r.resultado.saldo, estilos: [codigo], msg: `${p.nome} já é seu. Salve o quarto para ficar assim.` };
  } catch (e) {
    if (e instanceof ErroEconomia) return { ok: false, msg: e.message };
    throw e;
  }
}

/** Compra o que falta de um conjunto (móveis que a pessoa não tem nenhum e os dois estilos), com o desconto. */
export async function comprarConjunto(userId: string, id: string, pedido: string, precoVisto: number): Promise<RespostaEstilo> {
  const c = conjuntoDe(id);
  if (!PEDIDO.test(pedido) || !c) return { ok: false, msg: "Conjunto inválido." };
  if (c.epoca && !janelaAberta(c.epoca)) return { ok: false, msg: `${c.nome} só é vendido na época: ${nomeDaEpoca(c.epoca)}.` };
  try {
    const r = await operacao(userId, "loja_quarto", `quarto:conjunto:${userId}:${pedido}`, async (ctx) => {
      const itens = await itensDosConjuntos(c.itens, ctx.conn);
      if (c.itens.some((s) => !itens.has(s))) throw new ErroEconomia("nao_vende", "Este conjunto não está mais à venda.", 409);
      const ids = [...itens.values()].map((i) => i.id);
      const inv = new Set((await query<{ item_id: number }>("SELECT item_id FROM world_inventory WHERE user_id = ? AND item_id IN (?) FOR UPDATE", [userId, ids], ctx.conn)).map((l) => Number(l.item_id)));
      const estilos = new Set(await estilosDoUsuario(userId, ctx.conn));
      const conta = contaDoConjunto(c, (s) => itens.get(s)!.price, (k) => (itens.has(k) ? inv.has(itens.get(k)!.id) : estilos.has(k)));
      if (conta.total && conta.total !== precoVisto) throw new ErroEconomia("preco_mudou", `O valor mudou para ${conta.total} AP Coins. Confira e compre de novo.`, 409);
      if (conta.total) await debitarAp(ctx, conta.total);
      const novos = conta.falta.filter((k) => itens.has(k)).map((k) => itens.get(k)!.id), novosEstilos = conta.falta.filter((k) => !itens.has(k));
      for (const i of novos) await exec("INSERT INTO world_inventory (user_id, item_id, qty, source) VALUES (?, ?, 1, 'loja')", [userId, i], ctx.conn);
      for (const k of novosEstilos) await exec("INSERT INTO world_unlocks (user_id, code, price) VALUES (?, ?, ?)", [userId, k, produtoEstilo(k)!.preco], ctx.conn);
      return { novos, novosEstilos, saldo: ctx.carteira.ap_coins };
    });
    const { novos, novosEstilos, saldo } = r.resultado;
    if (!r.repetido) {
      for (const i of novos) await registrarEvento(userId, "comprar_movel", { ref: `movel:${i}` });
      for (const k of novosEstilos) await registrarEvento(userId, "comprar_estilo", { ref: `estilo:${k}` });
      if (c.epoca && novos.length) await registrarEvento(userId, "comprar_epoca", { ref: `item:${novos[0]}` });
    }
    return { ok: true, saldo, estilos: [`piso:${c.piso}`, `papel:${c.papel}`], qtds: Object.fromEntries(novos.map((i) => [i, 1])), msg: `${c.nome} é seu. Os móveis estão em Meus móveis; salve o quarto para guardar o piso e a parede.` };
  } catch (e) {
    if (e instanceof ErroEconomia) return { ok: false, msg: e.message };
    throw e;
  }
}
