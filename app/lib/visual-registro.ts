// Registro dos valores visuais que vivem no código (docs/plano-loja-personalizacao.md): o banco guarda só a CHAVE; o significado fica aqui.
// Item cuja chave não está aqui não é vendido (`chaveValida` em `aVenda`), então um erro de digitação na migration nunca chega à Loja.
import type { TipoLoja } from "./loja/regras";

/** Efeitos que caem ao abrir o perfil: nome para a Loja e as cores usadas por cada forma de partícula. */
export const VISITAS = {
  petalas: { nome: "Pétalas", cores: ["#f9a8d4", "#f472b6", "#fbcfe8"] },
  neve: { nome: "Neve", cores: ["#ffffff", "#e0f2fe"] },
  estrelas: { nome: "Estrelas", cores: ["#fde68a", "#fcd34d", "#fef3c7"] },
  confete: { nome: "Confete", cores: ["#f472b6", "#60a5fa", "#fbbf24", "#34d399"] },
} as const;
export type ChaveVisita = keyof typeof VISITAS;
export const ehVisita = (c: unknown): c is ChaveVisita => typeof c === "string" && Object.hasOwn(VISITAS, c);

/** Registro de cada tipo que guarda uma chave. Tipo sem registro (moldura, cor, emblema e os que ainda não chegaram) não é validado aqui. */
const REGISTROS: Partial<Record<TipoLoja, Record<string, unknown>>> = { visita: VISITAS };

/** A chave do item existe no registro do tipo? Tipo sem registro vale. */
export function chaveValida(tipo: TipoLoja, chave: string | undefined): boolean {
  const r = REGISTROS[tipo];
  return !r || (typeof chave === "string" && Object.hasOwn(r, chave));
}
