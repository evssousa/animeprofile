// Vitrine do perfil: até 6 figurinhas. As fixadas pelo dono vêm primeiro; se faltar, completa com as mais raras.
export const LIMITE_VITRINE = 6;

const ORDEM_RARIDADE: Record<string, number> = { lendario: 0, epico: 1, raro: 2, comum: 3 };

export type LinhaVitrine = { id: string; rarity: string; stars: number; favorite: boolean; obtidaEm: string };

export function ordenarVitrine<T extends LinhaVitrine>(linhas: T[], limite = LIMITE_VITRINE): T[] {
  const porData = (a: T, b: T) => a.obtidaEm.localeCompare(b.obtidaEm);
  const fixadas = linhas.filter((l) => l.favorite).sort(porData);
  const demais = linhas
    .filter((l) => !l.favorite)
    .sort((a, b) => (ORDEM_RARIDADE[a.rarity] ?? 9) - (ORDEM_RARIDADE[b.rarity] ?? 9) || b.stars - a.stars || porData(a, b));
  return [...fixadas, ...demais].slice(0, limite);
}
