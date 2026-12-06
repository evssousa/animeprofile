// Curva de níveis do site antigo (a mesma conta de xp_level_for): XP total para chegar a cada nível.
export function xpForLevel(level: number): number {
  return level <= 1 ? 0 : Math.ceil(200 * (Math.pow(1.5, level - 1) - 1) - 1e-9);
}

/** Nível de quem tem `xp` (inverso de xpForLevel). */
export function levelForXp(xp: number): number {
  let l = 1;
  while (xpForLevel(l + 1) <= xp) l++;
  return l;
}

/** XP dentro do nível e quanto falta para o próximo (para a barrinha do topo). */
export function progressoNivel(xp: number, nivel = levelForXp(xp)) {
  const base = xpForLevel(nivel);
  return { xp: Math.max(0, xp - base), xpProximo: Math.max(1, xpForLevel(nivel + 1) - base) };
}
