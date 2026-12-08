// Loja de perfil (docs/plano-loja-coins.md): estado da conta, comprar (porta única da carteira) e equipar (só confere a posse).
import { levelForXp } from "~/lib/nivel";
import { aVenda, descontoPremium, precoFinal, type TipoLoja } from "~/lib/loja/regras";
import { exec, json, query, tx, type Executor } from "../db.server";
import { ErroEconomia, SaldoInsuficiente, operacao } from "../economia/carteira.server";
import { lerConfig } from "../economia/config.server";
import { itemLoja } from "./catalogo.server";
import { limparVisual } from "./visual.server";

export type SlotLoja = "moldura" | "cor" | "emblema" | "especiais";
const TABELA: Record<TipoLoja, { tabela: string; coluna: string; equipado: string }> = {
  moldura: { tabela: "user_profile_frames", coluna: "frame_id", equipado: "equipped_frame_id" },
  cor: { tabela: "user_name_colors", coluna: "color_id", equipado: "equipped_name_color" },
  emblema: { tabela: "user_nick_emblems", coluna: "emblem_id", equipado: "equipped_nick_emblem" },
};

export type EstadoLoja = {
  saldo: number;
  nivel: number;
  plano: string | null;
  desconto: number;
  tem: Record<TipoLoja, string[]>;
  equipado: { moldura: string | null; cor: string | null; emblema: string | null; especiais: string[] };
  especiais: { id: string; nome: string; imagem: string | null }[];
};

export async function estadoLoja(userId: string, agora = new Date()): Promise<EstadoLoja> {
  const cfg = await lerConfig();
  const [w] = await query<{ ap_coins: number; xp: number; premium_plan: string | null; premium_until: string | null }>("SELECT ap_coins, xp, premium_plan, premium_until FROM wallets WHERE user_id = ?", [userId]);
  const desconto = w ? descontoPremium(w.premium_plan, w.premium_until, agora, cfg) : 0;
  const ids = async (t: TipoLoja) => (await query<{ i: string }>(`SELECT ${TABELA[t].coluna} i FROM ${TABELA[t].tabela} WHERE user_id = ?`, [userId])).map((r) => r.i);
  const [moldura, cor, emblema, eq, especiais] = await Promise.all([
    ids("moldura"),
    ids("cor"),
    ids("emblema"),
    query<{ f: string | null; c: string | null; n: string | null; ids: unknown; um: string | null }>(
      "SELECT equipped_frame_id f, equipped_name_color c, equipped_nick_emblem n, equipped_custom_emblem_ids ids, equipped_custom_emblem_id um FROM user_equipped WHERE user_id = ?",
      [userId],
    ),
    query<{ id: string; nome: string; imagem: string | null }>("SELECT t.id, t.name nome, t.image_url imagem FROM user_custom_emblems u JOIN custom_emblem_templates t ON t.id = u.template_id WHERE u.user_id = ? ORDER BY t.display_order", [userId]),
  ]);
  const e = eq[0];
  const posseEsp = new Set(especiais.map((x) => x.id));
  return {
    saldo: Number(w?.ap_coins ?? 0),
    nivel: levelForXp(Number(w?.xp ?? 0)),
    plano: w?.premium_plan ?? null,
    desconto,
    tem: { moldura, cor, emblema },
    // O que está "equipado sem ter" (sobra da importação) não conta.
    equipado: {
      moldura: e?.f && moldura.includes(e.f) ? e.f : null,
      cor: e?.c && cor.includes(e.c) ? e.c : null,
      emblema: e?.n && emblema.includes(e.n) ? e.n : null,
      especiais: [...new Set([e?.um, ...json<string[]>(e?.ids, [])].filter((x): x is string => Boolean(x) && posseEsp.has(x as string)))],
    },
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
      const item = await itemLoja(p.tipo, p.id, ctx.conn);
      if (!item) throw new ErroEconomia("nao_existe", "Este item não existe mais.", 404);
      const t = TABELA[p.tipo];
      const [tinha] = await query<{ x: number }>(`SELECT 1 x FROM ${t.tabela} WHERE user_id = ? AND ${t.coluna} = ? FOR UPDATE`, [userId, p.id], ctx.conn);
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
        await exec(`INSERT INTO ${t.tabela} (user_id, ${t.coluna}, price_paid) VALUES (?, ?, ?)`, [userId, p.id, pago], ctx.conn);
      }
      if (p.usar) await gravarEquipado(ctx.conn, userId, t.equipado, p.id);
      return { tipo: p.tipo, id: p.id, pago, jaTinha: Boolean(tinha), usando: p.usar };
    },
    agora,
  );
  limparVisual(userId);
  return r;
}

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
    const t = TABELA[p.slot];
    if (p.id) {
      const [tem] = await query<{ x: number }>(`SELECT 1 x FROM ${t.tabela} WHERE user_id = ? AND ${t.coluna} = ?`, [userId, p.id], conn);
      if (!tem) throw new ErroEconomia("sem_posse", "Você não tem este item.", 403);
    }
    await gravarEquipado(conn, userId, t.equipado, p.id ?? null);
  });
  limparVisual(userId);
}
