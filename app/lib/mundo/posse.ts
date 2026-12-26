// Posse de itens do mundo pelo usuário: o kit inicial ativo é de todos (sem limite de cópias); o resto vem do inventário
// (world_inventory). Regra "não arranca": o que já estava salvo no quarto/boneco continua valendo mesmo que o item saia do
// inventário ou do kit; só não dá para pôr mais. Puro (sem banco). docs/plano-quarto-otaku.md, entrega 5, passo 64.
import type { Look } from "./avatar";
import { TAMANHOS_QUARTO } from "./lugar";

export type InfoPosse = { nome: string; starter: boolean; status: "draft" | "active" | "hidden" };

/** Quantas cópias o usuário pode usar de um item. */
export function limiteDe(info: InfoPosse, qty: number, antes: number): number {
  if (info.starter && info.status === "active") return Infinity;
  if (info.status !== "active") return antes; // rascunho/escondido: só o que já estava
  return Math.max(qty, antes);
}

export function contar(itens: number[]): Map<number, number> {
  const m = new Map<number, number>();
  for (const i of itens) m.set(i, (m.get(i) ?? 0) + 1);
  return m;
}

/** Confere as peças do quarto contra a posse. Devolve o problema, ou null. */
export function conferirPosseLayout(pecas: { item: number }[], info: Map<number, InfoPosse>, posse: Map<number, number>, antes: Map<number, number>): string | null {
  for (const [item, n] of contar(pecas.map((p) => p.item))) {
    const i = info.get(item);
    if (!i) return "Um item do quarto não existe mais.";
    const qty = posse.get(item) ?? 0;
    const lim = limiteDe(i, qty, antes.get(item) ?? 0);
    if (lim === 0) return `Você não tem “${i.nome}”.`;
    if (n > lim) return `Você tem ${Math.max(qty, antes.get(item) ?? 0)} de “${i.nome}” e o quarto usa ${n}.`;
  }
  return null;
}

/** Confere o visual do boneco contra a posse (cada slot conta 1; `antes` = o visual salvo). */
export function conferirPosseLook(look: Look, info: Map<number, InfoPosse>, posse: Map<number, number>, antes: Look | null): string | null {
  for (const [slot, peca] of Object.entries(look.slots)) {
    if (!peca) continue;
    const i = info.get(peca.item);
    if (!i) return "Uma roupa do boneco não existe mais.";
    const jaEstava = antes?.slots[slot as keyof Look["slots"]]?.item === peca.item ? 1 : 0;
    if (limiteDe(i, posse.get(peca.item) ?? 0, jaEstava) < 1) return `Você não tem “${i.nome}”.`;
  }
  return null;
}

/** Quarto do usuário: quadrado, de 8 a 16 (a posse dos maiores é conferida em estilos.server.ts). */
export function problemaDoTamanhoUsuario(w: number, d: number): string | null {
  return w === d && TAMANHOS_QUARTO.some((t) => t === w) ? null : "Tamanho de quarto inválido.";
}
