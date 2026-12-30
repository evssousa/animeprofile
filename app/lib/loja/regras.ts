// Regras da Loja de perfil que não precisam de banco (docs/plano-loja-coins.md). Puro: serve ao servidor e ao navegador.
import type { Config } from "~/lib/economia/config-chaves";
import { premiumAtivo } from "~/lib/economia/regras";
import { CENAS, chaveValida, ehCena } from "../visual-registro";
import { RECURSOS, type Recurso } from "./recursos";

/** Um tipo de item por recurso de personalização (mesmos nomes). */
export type TipoLoja = Recurso;
export const TIPOS: readonly TipoLoja[] = RECURSOS;
/** Posse e equipado nas tabelas importadas do site antigo; os demais usam `user_cosmetics` e `user_slots`. */
export const TIPOS_ANTIGOS = ["moldura", "cor", "emblema"] as const;
export const ehTipoAntigo = (t: TipoLoja): t is (typeof TIPOS_ANTIGOS)[number] => (TIPOS_ANTIGOS as readonly string[]).includes(t);

export type ItemLoja = {
  tipo: TipoLoja;
  id: string;
  nome: string;
  sub: string;
  categoria: "comum" | "especial" | "animada" | "evento";
  raridade?: "raro" | "epico" | "lendario";
  preco: number;
  promo?: { preco: number; ate: string } | null;
  moeda: "coins" | "rubis";
  nivel?: number | null;
  ativo: boolean;
  de?: string | null;
  ate?: string | null;
  visual: { imagem?: string; encaixe?: { scale: number; x: number; y: number; rot: number }; cor?: string; corClara?: string | null; icone?: string; tom?: string; animado?: boolean; chave?: string; qtd?: number };
};

/** Tipos que valem só por ter comprado (não há "usar" nem "tirar"): ficam como "Comprado". */
export const SO_POSSE: readonly TipoLoja[] = ["favoritos", "cartao"];

/** Grupos da vitrine, os mesmos três em toda aba: simples, o "de destaque" (animadas / coloridas / animados) e de recompensa. */
export type Grupo = "simples" | "destaque" | "recompensa" | "elegante" | "quadrinho" | "neon" | "animado" | "luta" | "magia" | "aventura";
export const GRUPOS: Grupo[] = ["luta", "magia", "aventura", "simples", "destaque", "elegante", "quadrinho", "neon", "animado", "recompensa"];
const grupos = (destaque: string): Partial<Record<Grupo, string>> => ({ simples: "Simples", destaque, recompensa: "De recompensa" });
/** Os estilos de comentário se dividem por jeito (e não só simples/destaque): o grupo vem da forma. */
export const GRUPO_DA_FORMA: Record<string, Grupo> = {
  barra: "simples", contorno: "simples", pontilhado: "simples",
  realce: "elegante", nevoa: "elegante", aspas: "elegante", dupla: "elegante", fita: "elegante", cantos: "elegante", vidro: "elegante",
  manga: "quadrinho", balao: "quadrinho", reticula: "quadrinho", acao: "quadrinho", kawaii: "quadrinho",
  neon: "neon", pulso: "animado", brilho: "animado", estrelas: "animado", arco: "animado",
};
export const ROTULO_GRUPO: Record<TipoLoja, Partial<Record<Grupo, string>>> = {
  moldura: grupos("Animadas"), cor: { simples: "Uma cor", destaque: "Degradês", recompensa: "De recompensa" }, emblema: grupos("Animados"),
  titulo: { simples: "Do dia a dia", destaque: "Raros", recompensa: "De recompensa" }, capa: grupos("Estampadas"), efeito: grupos("Intensos"), comentario: { simples: "Simples", elegante: "Elegantes", quadrinho: "Mangá e anime", neon: "Neon", animado: "Animados", recompensa: "De recompensa" },
  aura: grupos("Pulsantes"), fundo: grupos("Temáticos"), modelo: grupos("Especiais"), visita: { luta: "Luta", magia: "Magia", aventura: "Aventura", destaque: "Da época", simples: "Simples", recompensa: "De recompensa" },
  fonte: grupos("Especiais"), favoritos: grupos("Grandes"), status: grupos("Raros"), pilula: grupos("Especiais"), curtida: grupos("Especiais"),
  assinatura: grupos("Especiais"), marca: grupos("Especiais"), cartao: grupos("Especiais"),
};

/** Recompensa: vem de nível ou de evento. Destaque: moldura animada (categoria ou GIF/APNG), cor em degradê, emblema animado. */
export function grupoDe(i: Pick<ItemLoja, "tipo" | "categoria" | "nivel" | "visual">): Grupo {
  if (i.nivel != null || i.categoria === "evento") return "recompensa";
  if (i.tipo === "comentario") return GRUPO_DA_FORMA[i.visual.chave ?? ""] ?? "simples";
  if (i.tipo === "visita" && ehCena(i.visual.chave)) return CENAS[i.visual.chave].tipo;
  if (i.tipo === "moldura") return i.categoria === "animada" || /\.(gif|apng)(\?|$)/i.test(i.visual.imagem ?? "") ? "destaque" : "simples";
  if (i.tipo === "cor") return i.categoria === "especial" || i.visual.cor?.startsWith("linear-gradient") ? "destaque" : "simples";
  // emblema e os tipos novos: "especial" (ou "animada") é o grupo de destaque
  return i.categoria === "animada" || i.categoria === "especial" ? "destaque" : "simples";
}

export type EstadoItem = "em_uso" | "tem" | "nivel_bloqueado" | "nivel_alcancado" | "entrar" | "cabe" | "falta" | "fora";

/** Preço de tabela de hoje: a promoção só vale com prazo no futuro e preço menor que o cheio. */
export function precoAtual(i: Pick<ItemLoja, "preco" | "promo">, agora: Date): number {
  const p = i.promo;
  return p && p.preco > 0 && p.preco < i.preco && Date.parse(p.ate) > agora.getTime() ? p.preco : i.preco;
}

/** Desconto (%) de quem tem Premium ativo; 0 sem Premium. */
export function descontoPremium(plano: string | null, ate: string | null, agora: Date, cfg: Config): number {
  if (!premiumAtivo(plano, ate, agora)) return 0;
  const v = plano === "ouro" ? cfg["loja.desconto_ouro_pct"] : plano === "prata" ? cfg["loja.desconto_prata_pct"] : cfg["loja.desconto_bronze_pct"];
  return Math.min(90, Math.max(0, v ?? 0));
}

/** O que a pessoa paga: preço de hoje com o desconto Premium, arredondado para baixo. */
export const precoFinal = (i: Pick<ItemLoja, "preco" | "promo">, agora: Date, desconto: number) => Math.max(0, Math.floor((precoAtual(i, agora) * (100 - desconto)) / 100));

/** Vende-se: ativo, em AP Coins, sem nível, fora de evento, dentro do período e (moldura) com imagem copiada para /media/. */
export function aVenda(i: ItemLoja, agora: Date): boolean {
  if (!i.ativo || i.moeda !== "coins" || i.nivel != null || i.categoria === "evento") return false;
  if (i.de && Date.parse(i.de) > agora.getTime()) return false;
  if (i.ate && Date.parse(i.ate) <= agora.getTime()) return false;
  if (i.tipo === "moldura" && !i.visual.imagem?.startsWith("/media/")) return false;
  if (!chaveValida(i.tipo, i.visual.chave)) return false; // chave que não está no registro do código não se vende
  return true;
}

export type ContextoItem = { logado: boolean; saldo: number; nivel: number; desconto: number; tem: boolean; emUso: boolean; agora: Date };

export function estadoItem(i: ItemLoja, c: ContextoItem): EstadoItem {
  if (c.tem) return c.emUso ? "em_uso" : "tem";
  if (i.nivel != null) return c.nivel >= i.nivel ? "nivel_alcancado" : "nivel_bloqueado";
  if (!aVenda(i, c.agora)) return "fora";
  if (!c.logado) return "entrar";
  return c.saldo >= precoFinal(i, c.agora, c.desconto) ? "cabe" : "falta";
}
