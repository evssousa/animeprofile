// Registro dos valores visuais da personalização (docs/plano-loja-personalizacao.md). O banco guarda só uma CHAVE; o que ela significa
// (clip-path, classes, cores) mora aqui, em lista fechada: nada do banco vira CSS sem passar por este arquivo. Puro, sem React.
import type { TipoLoja } from "./loja/regras";

/** Forma da foto do avatar (`clip-path`). O coração usa polygon: `path()` não vale em todo navegador. */
export const FORMAS_AVATAR = {
  quadrado: "inset(0 round 28%)",
  losango: "polygon(50% 0,100% 50%,50% 100%,0 50%)",
  hexagono: "polygon(25% 3%,75% 3%,100% 50%,75% 97%,25% 97%,0 50%)",
  estrela: "polygon(50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%)",
  coracao: "polygon(50% 92%,10% 52%,4% 30%,12% 12%,30% 6%,50% 20%,70% 6%,88% 12%,96% 30%,90% 52%)",
} as const;
export type FormaAvatar = keyof typeof FORMAS_AVATAR;
export const ehForma = (c: unknown): c is FormaAvatar => typeof c === "string" && Object.hasOwn(FORMAS_AVATAR, c);

/** Registro de cada tipo que guarda uma chave. Tipo sem registro ainda (a fatia dele não entrou) não é validado aqui. */
const REGISTROS: Partial<Record<TipoLoja, Record<string, unknown>>> = { forma: FORMAS_AVATAR };

/** A chave do item existe no registro do tipo? Tipo sem registro (moldura, cor, emblema e os que ainda não chegaram) vale. */
export function chaveValida(tipo: TipoLoja, chave: string | undefined): boolean {
  const r = REGISTROS[tipo];
  return !r || (typeof chave === "string" && Object.hasOwn(r, chave));
}

/** Com moldura equipada a forma não vale (a arte da moldura é redonda): a foto fica redonda. */
export function formaEfetiva(v: { forma?: { chave: string } | null; moldura?: unknown }): FormaAvatar | null {
  return !v.moldura && v.forma && ehForma(v.forma.chave) ? v.forma.chave : null;
}
