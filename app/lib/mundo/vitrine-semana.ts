// Vitrine da semana (docs/plano-quarto-amizades-retorno.md, fatia 7). Puro: quais móveis "só na vitrine" entram na semana
// que começa em `semana` (segunda, AAAA-MM-DD). Gira em blocos, então todos aparecem e a semana seguinte troca.

/** Espalha os ids para a vitrine não seguir a ordem de cadastro. */
const espalhar = (id: number) => Math.imul(id, 2654435761) >>> 0;

export function sortearVitrine(ids: number[], semana: string, qtd: number): number[] {
  const n = ids.length;
  if (!n || qtd < 1) return [];
  const ordem = [...ids].sort((a, b) => espalhar(a) - espalhar(b) || a - b);
  if (n <= qtd) return ordem;
  const indice = Math.floor(Date.parse(`${semana}T00:00:00Z`) / (7 * 86_400_000));
  return Array.from({ length: qtd }, (_, i) => ordem[(indice * qtd + i) % n]);
}

/** A semana vira na segunda à meia-noite de Brasília (03:00 UTC). */
export const fimDaSemana = (semana: string) => new Date(Date.parse(`${semana}T03:00:00Z`) + 7 * 86_400_000);
export const semanaSeguinte = (semana: string) => new Date(Date.parse(`${semana}T00:00:00Z`) + 7 * 86_400_000).toISOString().slice(0, 10);
