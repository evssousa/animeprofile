// Loja de perfil (docs/plano-loja-coins.md): estado da conta, comprar (porta única da carteira) e equipar (só confere a posse).
import { itemEmAp } from "~/lib/economia/rubis";
import { premiumLigado, semPlano } from "../economia/premium.server";
import { levelForXp } from "~/lib/nivel";
import { SO_POSSE, TIPOS, aVenda, descontoPremium, ehTipoAntigo, precoFinal, type TipoLoja } from "~/lib/loja/regras";
import { exec, json, query, tx, type Executor } from "../db.server";
import { ErroEconomia, SaldoInsuficiente, operacao } from "../economia/carteira.server";
import { lerConfig } from "../economia/config.server";
import { itemLoja } from "./catalogo.server";
import { limparVisual } from "./visual.server";
import { registrarEvento } from "../missoes/progresso.server";

export type SlotLoja = TipoLoja | "especiais";
/** Tabelas importadas do site antigo (os 3 tipos de antes); os tipos novos usam `user_cosmetics` e `user_slots`. */
const TABELA: Record<"moldura" | "cor" | "emblema", { tabela: string; coluna: string; equipado: string }> = {
  moldura: { tabela: "user_profile_frames", coluna: "frame_id", equipado: "equipped_frame_id" },
  cor: { tabela: "user_name_colors", coluna: "color_id", equipado: "equipped_name_color" },
  emblema: { tabela: "user_nick_emblems", coluna: "emblem_id", equipado: "equipped_nick_emblem" },
};

/** Posse e equipado de um item, seja nas tabelas antigas ou nas genéricas. `conn` = a transação da compra. */
async function possui(conn: Executor | undefined, userId: string, tipo: TipoLoja, id: string, travar = false): Promise<boolean> {
  const f = travar ? " FOR UPDATE" : "";
  const [r] = ehTipoAntigo(tipo)
    ? await query<{ x: number }>(`SELECT 1 x FROM ${TABELA[tipo].tabela} WHERE user_id = ? AND ${TABELA[tipo].coluna} = ?${f}`, [userId, id], conn)
    : await query<{ x: number }>(`SELECT 1 x FROM user_cosmetics WHERE user_id = ? AND kind = ? AND item_id = ?${f}`, [userId, tipo, id], conn);
  return Boolean(r);
}
async function darItem(conn: Executor, userId: string, tipo: TipoLoja, id: string, pago: number) {
  if (ehTipoAntigo(tipo)) await exec(`INSERT INTO ${TABELA[tipo].tabela} (user_id, ${TABELA[tipo].coluna}, price_paid) VALUES (?, ?, ?)`, [userId, id, pago], conn);
  else await exec("INSERT INTO user_cosmetics (user_id, kind, item_id, price_paid) VALUES (?, ?, ?, ?)", [userId, tipo, id, pago], conn);
}
/** Tipos que se compram mas não se equipam (só vale a posse): as vagas extras de favoritos. */
/** Escolhe (ou tira, com `id` nulo) o item de um tipo. Status vale 24 h. */
async function gravarEscolha(conn: Executor, userId: string, tipo: TipoLoja, id: string | null) {
  if (ehTipoAntigo(tipo)) return gravarEquipado(conn, userId, TABELA[tipo].equipado, id);
  if (id === null) await exec("DELETE FROM user_slots WHERE user_id = ? AND slot = ?", [userId, tipo], conn);
  else await exec(`INSERT INTO user_slots (user_id, slot, item_id, expires_at) VALUES (?, ?, ?, ${tipo === "status" ? "NOW(3) + INTERVAL 24 HOUR" : "NULL"}) ON DUPLICATE KEY UPDATE item_id = VALUES(item_id), expires_at = VALUES(expires_at)`, [userId, tipo, id], conn);
}

export type EstadoLoja = {
  saldo: number;
  nivel: number;
  plano: string | null;
  desconto: number;
  tem: Record<TipoLoja, string[]>;
  equipado: Record<TipoLoja, string | null> & { especiais: string[] };
  especiais: { id: string; nome: string; imagem: string | null; emoji: string | null }[];
};

export async function estadoLoja(userId: string, agora = new Date()): Promise<EstadoLoja> {
  const cfg = await lerConfig();
  const [bruta] = await query<{ ap_coins: number; xp: number; premium_plan: string | null; premium_until: string | null }>("SELECT ap_coins, xp, premium_plan, premium_until FROM wallets WHERE user_id = ?", [userId]);
  const w = bruta ? semPlano(bruta, await premiumLigado(userId)) : bruta;
  const desconto = w ? descontoPremium(w.premium_plan, w.premium_until, agora, cfg) : 0;
  const ids = async (t: "moldura" | "cor" | "emblema") => (await query<{ i: string }>(`SELECT ${TABELA[t].coluna} i FROM ${TABELA[t].tabela} WHERE user_id = ?`, [userId])).map((r) => r.i);
  const [moldura, cor, emblema, eq, especiais, novos, slots] = await Promise.all([
    ids("moldura"),
    ids("cor"),
    ids("emblema"),
    query<{ f: string | null; c: string | null; n: string | null; ids: unknown; um: string | null }>(
      "SELECT equipped_frame_id f, equipped_name_color c, equipped_nick_emblem n, equipped_custom_emblem_ids ids, equipped_custom_emblem_id um FROM user_equipped WHERE user_id = ?",
      [userId],
    ),
    query<{ id: string; nome: string; imagem: string | null; emoji: string | null }>("SELECT t.id, t.name nome, t.image_url imagem, t.emoji FROM user_custom_emblems u JOIN custom_emblem_templates t ON t.id = u.template_id WHERE u.user_id = ? ORDER BY t.display_order", [userId]),
    query<{ kind: string; item_id: string }>("SELECT kind, item_id FROM user_cosmetics WHERE user_id = ?", [userId]),
    query<{ slot: string; item_id: string }>("SELECT slot, item_id FROM user_slots WHERE user_id = ? AND (expires_at IS NULL OR expires_at > NOW(3))", [userId]),
  ]);
  const e = eq[0];
  const posseEsp = new Set(especiais.map((x) => x.id));
  const tem = Object.fromEntries(TIPOS.map((t) => [t, [] as string[]])) as Record<TipoLoja, string[]>;
  tem.moldura = moldura; tem.cor = cor; tem.emblema = emblema;
  for (const n of novos) if ((TIPOS as readonly string[]).includes(n.kind)) tem[n.kind as TipoLoja].push(n.item_id);
  const equipado = Object.fromEntries(TIPOS.map((t) => [t, null])) as unknown as EstadoLoja["equipado"];
  // O que está "equipado sem ter" (sobra da importação) não conta.
  equipado.moldura = e?.f && moldura.includes(e.f) ? e.f : null;
  equipado.cor = e?.c && cor.includes(e.c) ? e.c : null;
  equipado.emblema = e?.n && emblema.includes(e.n) ? e.n : null;
  for (const sl of slots) if ((TIPOS as readonly string[]).includes(sl.slot) && !SO_POSSE.includes(sl.slot as TipoLoja) && tem[sl.slot as TipoLoja].includes(sl.item_id)) equipado[sl.slot as TipoLoja] = sl.item_id;
  equipado.especiais = [...new Set([e?.um, ...json<string[]>(e?.ids, [])].filter((x): x is string => Boolean(x) && posseEsp.has(x as string)))];
  return {
    saldo: Number(w?.ap_coins ?? 0),
    nivel: levelForXp(Number(w?.xp ?? 0)),
    plano: w?.premium_plan ?? null,
    desconto,
    tem,
    equipado,
    especiais,
  };
}

async function gravarEquipado(conn: Executor, userId: string, coluna: string, valor: string | null) {
  await exec(`INSERT INTO user_equipped (user_id, ${coluna}, edited_at) VALUES (?, ?, NOW(3)) ON DUPLICATE KEY UPDATE ${coluna} = VALUES(${coluna}), edited_at = NOW(3)`, [userId, valor], conn);
}

export type PedidoCompra = { tipo: TipoLoja; id: string; pedido: string; precoVisto: number; usar: boolean };

/** Compra com AP Coins. O preço vem SEMPRE do banco; `precoVisto` só detecta mudança. Já tem = não cobra. */
export async function comprarItem(userId: string, p: PedidoCompra, agora = new Date()) {
  const cfg = await lerConfig();
  const [{ n } = { n: 0 }] = await query<{ n: number }>("SELECT COUNT(*) n FROM economy_ops WHERE user_id = ? AND kind = 'loja' AND created_at > (NOW(3) - INTERVAL 1 MINUTE)", [userId]);
  if (Number(n) >= cfg["loja.limite_minuto"]) throw new ErroEconomia("limite", "Muitas compras seguidas. Espere um minuto.", 429);
  const r = await operacao(
    userId,
    "loja",
    `loja:${userId}:${p.pedido}`,
    async (ctx) => {
      const bruto = await itemLoja(p.tipo, p.id, ctx.conn);
      const item = bruto && !ctx.premium ? itemEmAp(bruto, ctx.cfg) : bruto; // sem o Premium, item em Rubis custa AP
      if (!item) throw new ErroEconomia("nao_existe", "Este item não existe mais.", 404);
      const tinha = await possui(ctx.conn, userId, p.tipo, p.id, true);
      let pago = 0;
      if (!tinha) {
        if (!aVenda(item, ctx.agora)) throw new ErroEconomia("nao_vende", "Este item não está à venda.", 409);
        const desconto = descontoPremium(ctx.carteira.premium_plan, ctx.carteira.premium_until, ctx.agora, ctx.cfg);
        pago = precoFinal(item, ctx.agora, desconto);
        if (pago !== p.precoVisto) throw new ErroEconomia("preco_mudou", `O preço mudou para ${pago} AP Coins. Confira e confirme de novo.`, 409);
        try {
          await ctx.debitar("ap", pago, "loja");
        } catch (e) {
          if (e instanceof SaldoInsuficiente) throw new ErroEconomia("sem_saldo", `Faltam ${e.falta} AP Coins.`, 409);
          throw e;
        }
        await darItem(ctx.conn, userId, p.tipo, p.id, pago);
      }
      const usar = p.usar && !SO_POSSE.includes(p.tipo);
      if (usar) await gravarEscolha(ctx.conn, userId, p.tipo, p.id);
      return { tipo: p.tipo, id: p.id, pago, jaTinha: tinha, usando: usar };
    },
    agora,
  );
  limparVisual(userId);
  if (!r.repetido) {
    if (!r.resultado.jaTinha) await registrarEvento(userId, "comprar_loja", { ref: refSegura(p.pedido), agora });
    if (r.resultado.usando) await registrarEvento(userId, "equipar_item", { ref: refSegura(`${p.tipo}:${p.id}`), agora });
  }
  return r;
}

/** Referência aceita pelas missões (letras, números e _ . : -; até 64). */
const refSegura = (s: string) => s.replace(/[^A-Za-z0-9_.:-]/g, "_").slice(0, 64);

export type PedidoEquipar = { slot: SlotLoja; id?: string | null; ids?: string[] };

/** Equipa (ou tira) um item que a conta TEM. Nada de saldo; só confere a posse no servidor. */
export async function equipar(userId: string, p: PedidoEquipar) {
  const cfg = await lerConfig();
  await tx(async (conn) => {
    if (p.slot === "especiais") {
      const ids = [...new Set(p.ids ?? [])];
      if (ids.length > cfg["loja.max_emblemas_especiais"]) throw new ErroEconomia("limite", `Use no máximo ${cfg["loja.max_emblemas_especiais"]} emblemas especiais.`, 409);
      if (ids.length) {
        const rows = await query<{ x: string }>(`SELECT template_id x FROM user_custom_emblems WHERE user_id = ? AND template_id IN (${ids.map(() => "?").join(",")})`, [userId, ...ids], conn);
        if (rows.length !== ids.length) throw new ErroEconomia("sem_posse", "Você não tem este emblema.", 403);
      }
      // JSON gravado como texto (nunca CAST ... AS JSON) e o campo antigo, de um só, é zerado.
      await exec("INSERT INTO user_equipped (user_id, equipped_custom_emblem_ids, equipped_custom_emblem_id, edited_at) VALUES (?, ?, NULL, NOW(3)) ON DUPLICATE KEY UPDATE equipped_custom_emblem_ids = VALUES(equipped_custom_emblem_ids), equipped_custom_emblem_id = NULL, edited_at = NOW(3)", [userId, JSON.stringify(ids)], conn);
      return;
    }
    if (SO_POSSE.includes(p.slot)) throw new ErroEconomia("so_posse", "Este item vale só por ter comprado.", 409);
    if (p.id && !(await possui(conn, userId, p.slot, p.id))) throw new ErroEconomia("sem_posse", "Você não tem este item.", 403);
    await gravarEscolha(conn, userId, p.slot, p.id ?? null);
  });
  limparVisual(userId);
  if (p.slot === "especiais" ? (p.ids?.length ?? 0) > 0 : !!p.id) await registrarEvento(userId, "equipar_item", { ref: refSegura(`${p.slot}:${p.id ?? (p.ids ?? []).join("+")}`) });
}
