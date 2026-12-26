// Como a vitrine da Loja separa os itens de cada tipo (títulos das seções) e em que ordem. Puro.
import { GRUPOS, ROTULO_GRUPO, grupoDe, type ItemLoja } from "./regras";

/** Título da seção do item. Moldura sem animação ainda se divide pelo tema: "Estilo fofo" e "Estilo aventura" ou o nome do anime. */
export function secaoDe(i: Pick<ItemLoja, "tipo" | "categoria" | "nivel" | "visual" | "sub">): string {
  const g = grupoDe(i);
  if (i.tipo === "moldura" && g === "simples") return /^estilo\b/i.test(i.sub) ? "Fofas e aventura" : "De anime";
  return ROTULO_GRUPO[i.tipo][g] ?? "Simples";
}

/** Com menos itens que isto, a categoria aparece inteira, sem divisões. */
const MINIMO_PARA_DIVIDIR = 7;

/** As seções com itens: as de destaque primeiro, as de recompensa por último; dentro delas, do mais barato ao mais caro. Título vazio: seção única. */
export function secoesDe<T extends { item: ItemLoja; preco: number }>(linhas: T[]): { titulo: string; linhas: T[] }[] {
  const porPreco = (a: T, b: T) => a.preco - b.preco;
  if (linhas.length < MINIMO_PARA_DIVIDIR) return linhas.length ? [{ titulo: "", linhas: [...linhas].sort(porPreco) }] : [];
  const peso = (i: ItemLoja) => {
    const g = grupoDe(i);
    if (g === "recompensa") return 99;
    if (g === "simples") return secaoDe(i) === "Fofas e aventura" ? 91 : 90;
    return g === "animado" ? -1 : GRUPOS.indexOf(g);
  };
  const m = new Map<string, { titulo: string; peso: number; linhas: T[] }>();
  for (const l of linhas) {
    const titulo = secaoDe(l.item);
    const s = m.get(titulo) ?? { titulo, peso: peso(l.item), linhas: [] };
    s.linhas.push(l);
    m.set(titulo, s);
  }
  return [...m.values()].sort((a, b) => a.peso - b.peso).map((s) => ({ titulo: s.titulo, linhas: s.linhas.sort(porPreco) }));
}
