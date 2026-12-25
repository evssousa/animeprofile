// Otaku TV: funções puras (sem banco, sem React), para a fila "A seguir", as listas e os links dos cartões.

/** A fila circular a partir do vídeo atual: os que vêm depois dele, depois os do começo. Sem o atual. */
export function upNext<T extends { key: string }>(items: T[], currentKey: string | null, n: number): T[] {
  const at = currentKey ? items.findIndex((i) => i.key === currentKey) : -1;
  const ordered = at < 0 ? items : [...items.slice(at + 1), ...items.slice(0, at)];
  return ordered.filter((i) => i.key !== currentKey).slice(0, n);
}

/** Cada vídeo uma vez e um só por matéria: o primeiro que aparece na lista. */
export function umPorMateria<T extends { id: string; postUrl: string | null }>(videos: T[]): T[] {
  const vistos = new Set<string>();
  return videos.filter((v) => {
    if (vistos.has(v.id) || (v.postUrl && vistos.has(v.postUrl))) return false;
    vistos.add(v.id);
    if (v.postUrl) vistos.add(v.postUrl);
    return true;
  });
}

/** Itens da lista que já estão em cima, no player e na fila; o resto vai para a grade. */
export const NO_TOPO = 6;
/** Player + 5 na fila + 20 na grade (a última linha fecha com 4 e com 2 por linha). */
export const POR_PAGINA = NO_TOPO + 20;

/** Link de um vídeo: mantém a aba, a busca e a página; troca só o `v`. */
export function cardHref({ tab, q, pagina }: { tab?: string; q?: string; pagina?: number }, id: string): string {
  const qs = new URLSearchParams();
  if (tab && tab !== "materias") qs.set("tab", tab);
  if (q) qs.set("q", q);
  if (pagina && pagina > 1) qs.set("pagina", String(pagina));
  qs.set("v", id);
  return `/otaku-tv?${qs.toString()}`;
}

/** Texto sem acento e em minúsculas, para comparar buscas. */
export const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Filtra pelo título, sem acento e sem diferença de maiúscula. Busca vazia devolve tudo. */
export function filterByTitle<T extends { title: string }>(items: T[], q: string): T[] {
  const term = fold(q.trim());
  return term ? items.filter((i) => fold(i.title).includes(term)) : items;
}
