// Catálogo da Loja de perfil: molduras (profile_frames) + cores do nome e emblemas de nick (cosmetic_items), num formato só.
import type { ItemLoja } from "~/lib/loja/regras";
import { cached, invalidar } from "../cache.server";
import { iso, query, type Executor } from "../db.server";

type Moldura = {
  id: string; label: string; anime: string; category: string; tier: string; price: number; currency: string; image_url: string;
  scale: string; offset_x: string; offset_y: string; rotation: string; active: number; sort_order: number; level_required: number | null;
  available_from: string | null; available_until: string | null; promo_price: number | null; promo_until: string | null;
};
type Cosmetico = {
  kind: "cor" | "emblema"; id: string; label: string; category: string; price: number; currency: string; level_required: number | null;
  value: string; value_light: string | null; tint: string | null; active: number; sort_order: number; promo_price: number | null; promo_until: string | null;
};

const CATEGORIAS = ["comum", "especial", "animada", "evento"] as const;
const categoria = (v: string): ItemLoja["categoria"] => ((CATEGORIAS as readonly string[]).includes(v) ? (v as ItemLoja["categoria"]) : "comum");
const moeda = (v: string): ItemLoja["moeda"] => (v === "rubis" ? "rubis" : "coins");
const promo = (preco: number | null, ate: string | null) => (preco && ate ? { preco: Number(preco), ate: iso(ate)! } : null);

const COLS_MOLDURA = "id, label, anime, category, tier, price, currency, image_url, scale, offset_x, offset_y, rotation, active, sort_order, level_required, available_from, available_until, promo_price, promo_until";
const COLS_COSM = "kind, id, label, category, price, currency, level_required, value, value_light, tint, active, sort_order, promo_price, promo_until";

function deMoldura(m: Moldura): ItemLoja {
  return {
    tipo: "moldura", id: m.id, nome: m.label, sub: m.anime, categoria: categoria(m.category),
    raridade: m.tier === "raro" || m.tier === "epico" || m.tier === "lendario" ? m.tier : undefined,
    preco: Number(m.price), promo: promo(m.promo_price, m.promo_until), moeda: moeda(m.currency), nivel: m.level_required, ativo: Boolean(m.active),
    de: iso(m.available_from) ?? null, ate: iso(m.available_until) ?? null,
    visual: { imagem: m.image_url, encaixe: { scale: Number(m.scale), x: Number(m.offset_x), y: Number(m.offset_y), rot: Number(m.rotation) } },
  };
}

function deCosmetico(c: Cosmetico): ItemLoja {
  return {
    tipo: c.kind, id: c.id, nome: c.label, categoria: categoria(c.category),
    sub: c.kind === "cor" ? (c.value.startsWith("linear-gradient") ? "Degradê" : "Cor sólida") : "Ao lado do seu nome",
    preco: Number(c.price), promo: promo(c.promo_price, c.promo_until), moeda: moeda(c.currency), nivel: c.level_required, ativo: Boolean(c.active),
    visual: c.kind === "cor" ? { cor: c.value, corClara: c.value_light } : { icone: c.value, tom: c.tint ?? undefined, animado: c.category === "animada" || c.category === "especial" },
  };
}

async function carregar(): Promise<ItemLoja[]> {
  const [molduras, cosmeticos] = await Promise.all([
    query<Moldura>(`SELECT ${COLS_MOLDURA} FROM profile_frames ORDER BY sort_order, label`),
    query<Cosmetico>(`SELECT ${COLS_COSM} FROM cosmetic_items ORDER BY kind, sort_order, label`),
  ]);
  return [...molduras.map(deMoldura), ...cosmeticos.map(deCosmetico)];
}

/** Todos os itens (vendáveis ou não), do cache de 60 s. */
export const catalogoLoja = () => cached("loja:catalogo", 60_000, carregar);
export const limparCatalogo = () => invalidar("loja:catalogo");

/** Um item direto do banco (sem cache), na conexão da compra: o preço cobrado é o de agora. */
export async function itemLoja(tipo: ItemLoja["tipo"], id: string, conn?: Executor): Promise<ItemLoja | null> {
  if (tipo === "moldura") {
    const [m] = await query<Moldura>(`SELECT ${COLS_MOLDURA} FROM profile_frames WHERE id = ?`, [id], conn);
    return m ? deMoldura(m) : null;
  }
  const [c] = await query<Cosmetico>(`SELECT ${COLS_COSM} FROM cosmetic_items WHERE kind = ? AND id = ?`, [tipo, id], conn);
  return c ? deCosmetico(c) : null;
}
