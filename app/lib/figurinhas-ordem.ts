// Ordem das figurinhas no painel: arquivos em ordem crescente ao escolher, nome tirado do arquivo e a troca de posição.

const semExtensao = (n: string) => n.replace(/\.\w+$/, "").trim();
const noFim = (n: string) => semExtensao(n).match(/(\d+)\)?$/)?.[1];
const noComeco = (n: string) => semExtensao(n).match(/^\(?(\d+)/)?.[1];

/** Ordem crescente pelo número do arquivo (no fim ou no começo do nome, desde que todos tenham); sem número, pelo nome, com 2 antes de 10. */
export function emOrdemCrescente<T>(lista: T[], arquivo: (x: T) => string): T[] {
  const numero = [noFim, noComeco].find((achar) => lista.every((x) => achar(arquivo(x)) !== undefined));
  const porNome = (a: T, b: T) => arquivo(a).localeCompare(arquivo(b), "pt-BR", { numeric: true, sensitivity: "base" });
  return [...lista].sort((a, b) => (numero ? Number(numero(arquivo(a))) - Number(numero(arquivo(b))) : 0) || porNome(a, b));
}

/** "satoru-gojo_01.png" ou "01 - satoru gojo.png" → "Satoru Gojo". */
export const nomeDoArquivo = (n: string) =>
  semExtensao(n)
    .replace(/[-_.]+/g, " ")
    .replace(/\s*\(?\d+\)?\s*$/, "")
    .replace(/^\s*\(?\d+\)?\s+/, "")
    .trim()
    .replace(/(^|\s)\p{L}/gu, (l) => l.toUpperCase());

/** Leva o item da posição `de` para a `para` (a partir de 0); os que estão no meio andam uma casa. */
export function mover<T>(lista: T[], de: number, para: number): T[] {
  const nova = [...lista];
  const [item] = nova.splice(de, 1);
  if (item === undefined) return lista;
  nova.splice(Math.max(0, Math.min(para, nova.length)), 0, item);
  return nova;
}
