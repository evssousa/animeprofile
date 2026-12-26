// "Você quis dizer...?": acha, numa lista de nomes, o trecho mais parecido com o que a pessoa digitou errado.
/** Sem acento, sem pontuação, minúsculo e com um espaço só. */
export const simples = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** Erros de digitação entre duas palavras (trocar duas letras vizinhas de lugar conta como um só). Para em `max`. */
export function erros(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let antes: number[] = [];
  let anterior = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const atual = [i];
    for (let j = 1; j <= b.length; j++) {
      const igual = a[i - 1] === b[j - 1] ? 0 : 1;
      atual[j] = Math.min(anterior[j] + 1, atual[j - 1] + 1, anterior[j - 1] + igual);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) atual[j] = Math.min(atual[j], antes[j - 2] + 1);
    }
    if (Math.min(...atual) > max) return max + 1;
    antes = anterior;
    anterior = atual;
  }
  return anterior[b.length];
}

/** Os nomes vêm do mais popular para o menos: no empate, vale o primeiro. Menos de 4 letras não dá para adivinhar. */
export function maisParecido(q: string, nomes: string[]): string | null {
  const alvo = simples(q);
  if (alvo.length < 4) return null;
  const n = alvo.split(" ").length;
  let max = Math.min(3, Math.max(1, Math.floor(alvo.length / 4)));
  let melhor: string | null = null;
  for (const nome of nomes) {
    const palavras = nome.split(/\s+/).filter((p) => simples(p));
    for (let i = 0; i + n <= palavras.length; i++) {
      const trecho = palavras.slice(i, i + n).join(" ");
      const d = erros(alvo, simples(trecho), max);
      if (d > max) continue;
      melhor = trecho.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
      if (d === 0) return melhor;
      max = d - 1; // daqui em diante só serve quem tiver menos erros
    }
  }
  return melhor;
}
