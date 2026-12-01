// Caminho do boneco na grade do lugar: A* em 8 direções, sem cortar quina de móvel (diagonal só com os dois vizinhos
// retos livres). Tapete não bloqueia (ver `bloqueadas` em grade.ts). docs/plano-quarto-otaku.md, "Animações".

export type Celula = { x: number; y: number };

const chave = (c: Celula) => `${c.x},${c.y}`;
const PASSOS: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

/** Caminho de `de` até `para` (sem a célula de partida, com a de chegada), ou null se não há. */
export function caminho(w: number, d: number, bloq: Set<string>, de: Celula, para: Celula): Celula[] | null {
  const dentro = (c: Celula) => c.x >= 0 && c.y >= 0 && c.x < w && c.y < d;
  const livre = (c: Celula) => dentro(c) && !bloq.has(chave(c));
  if (!livre(para)) return null;
  if (de.x === para.x && de.y === para.y) return [];
  const h = (c: Celula) => {
    const dx = Math.abs(c.x - para.x);
    const dy = Math.abs(c.y - para.y);
    return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy);
  };
  const g = new Map<string, number>([[chave(de), 0]]);
  const veio = new Map<string, string>();
  const abertos = new Map<string, Celula>([[chave(de), de]]);
  const fechados = new Set<string>();
  while (abertos.size) {
    let atual: Celula | null = null;
    let melhor = Infinity;
    for (const c of abertos.values()) {
      const f = (g.get(chave(c)) ?? Infinity) + h(c);
      if (f < melhor) {
        melhor = f;
        atual = c;
      }
    }
    if (!atual) break;
    const ka = chave(atual);
    if (atual.x === para.x && atual.y === para.y) {
      const out: Celula[] = [];
      let k: string | undefined = ka;
      while (k && k !== chave(de)) {
        const [x, y] = k.split(",").map(Number);
        out.unshift({ x, y });
        k = veio.get(k);
      }
      return out;
    }
    abertos.delete(ka);
    fechados.add(ka);
    for (const [dx, dy] of PASSOS) {
      const n = { x: atual.x + dx, y: atual.y + dy };
      const kn = chave(n);
      if (fechados.has(kn) || !livre(n)) continue;
      if (dx && dy && (!livre({ x: atual.x + dx, y: atual.y }) || !livre({ x: atual.x, y: atual.y + dy }))) continue;
      const custo = (g.get(ka) ?? 0) + (dx && dy ? Math.SQRT2 : 1);
      if (custo < (g.get(kn) ?? Infinity)) {
        g.set(kn, custo);
        veio.set(kn, ka);
        abertos.set(kn, n);
      }
    }
  }
  return null;
}

/** Célula livre mais perto de `alvo` (o próprio alvo, se livre) que dá para alcançar de `de`, com o caminho até ela. */
export function chegarPerto(w: number, d: number, bloq: Set<string>, de: Celula, alvo: Celula): { celula: Celula; passos: Celula[] } | null {
  for (let r = 0; r <= 3; r++) {
    let achado: { celula: Celula; passos: Celula[] } | null = null;
    for (let dx = -r; dx <= r; dx++)
      for (let dy = -r; dy <= r; dy++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const c = { x: alvo.x + dx, y: alvo.y + dy };
        const p = caminho(w, d, bloq, de, c);
        if (p && (!achado || p.length < achado.passos.length)) achado = { celula: c, passos: p };
      }
    if (achado) return achado;
  }
  return null;
}
