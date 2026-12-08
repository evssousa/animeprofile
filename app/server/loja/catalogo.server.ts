// Catálogo da Loja de perfil: molduras (profile_frames) + cores do nome e emblemas de nick (cosmetic_items), num formato só.
import { TIPOS, type ItemLoja, type TipoLoja } from "~/lib/loja/regras";
import { cached, invalidar } from "../cache.server";
import { iso, query, type Executor } from "../db.server";

type Moldura = {
  id: string; label: string; anime: string; category: string; tier: string; price: number; currency: string; image_url: string;
  scale: string; offset_x: string; offset_y: string; rotation: string; active: number; sort_order: number; level_required: number | null;
  available_from: string | null; available_until: string | null; promo_price: number | null; promo_until: string | null;
};
type Cosmetico = {
  kind: string; id: string; label: string; category: string; price: number; currency: string; level_required: number | null;
  value: string; value_light: string | null; tint: string | null; active: number; sort_order: number; promo_price: number | null; promo_until: string | null;
  available_from: string | null; available_until: string | null;
};

/** Texto pequeno sob o nome do item, por tipo (cor e emblema dependem do valor). */
const SUB: Record<string, string> = {
  titulo: "Abaixo do seu nome", capa: "Capa do perfil", efeito: "Efeito no nome", comentario: "Nos seus comentários", forma: "Forma da foto",
  aura: "Atrás da foto", destaque: "Cor do seu perfil", fundo: "Fundo do perfil", modelo: "Layout do perfil", visita: "Ao abrir seu perfil",
  fonte: "Fonte do Sobre mim", favoritos: "Vagas de favoritos", status: "Vale por 24 horas", pilula: "Atrás do seu nome",
  curtida: "Curtir nos seus comentários", assinatura: "Abaixo dos seus comentários", marca: "Cor do site para você", cartao: "Imagem para compartilhar",
};

const CATEGORIAS = ["comum", "especial", "animada", "evento"] as const;
const categoria = (v: string): ItemLoja["categoria"] => ((CATEGORIAS as readonly string[]).includes(v) ? (v as ItemLoja["categoria"]) : "comum");
const moeda = (v: string): ItemLoja["moeda"] => (v === "rubis" ? "rubis" : "coins");
const promo = (preco: number | null, ate: string | null) => (preco && ate ? { preco: Number(preco), ate: iso(ate)! } : null);

const COLS_MOLDURA = "id, label, anime, category, tier, price, currency, image_url, scale, offset_x, offset_y, rotation, active, sort_order, level_required, available_from, available_until, promo_price, promo_until";
const COLS_COSM = "kind, id, label, category, price, currency, level_required, value, value_light, tint, active, sort_order, promo_price, promo_until, available_from, available_until";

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
  const tipo = c.kind as TipoLoja;
  const visual: ItemLoja["visual"] =
    tipo === "cor" ? { cor: c.value, corClara: c.value_light }
    : tipo === "emblema" ? { icone: c.value, tom: c.tint ?? undefined, animado: c.category === "animada" || c.category === "especial" }
    : { chave: c.value, tom: c.tint ?? undefined, corClara: c.value_light, qtd: Number.isFinite(Number(c.value)) ? Number(c.value) : undefined };
  return {
    tipo, id: c.id, nome: c.label, categoria: categoria(c.category),
    sub: tipo === "cor" ? (c.value.startsWith("linear-gradient") ? "Degradê" : "Cor sólida") : tipo === "emblema" ? "Ao lado do seu nome" : (SUB[tipo] ?? ""),
    preco: Number(c.price), promo: promo(c.promo_price, c.promo_until), moeda: moeda(c.currency), nivel: c.level_required, ativo: Boolean(c.active),
    de: iso(c.available_from) ?? null, ate: iso(c.available_until) ?? null,
    visual,
  };
}

async function carregar(): Promise<ItemLoja[]> {
  const [molduras, cosmeticos] = await Promise.all([
    query<Moldura>(`SELECT ${COLS_MOLDURA} FROM profile_frames ORDER BY sort_order, label`),
    query<Cosmetico>(`SELECT ${COLS_COSM} FROM cosmetic_items ORDER BY kind, sort_order, label`),
  ]);
  return [...molduras.map(deMoldura), ...cosmeticos.filter((c) => (TIPOS as readonly string[]).includes(c.kind)).map(deCosmetico)];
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
