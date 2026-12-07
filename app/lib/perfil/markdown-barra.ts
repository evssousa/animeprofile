// Ações da barra de ferramentas do "Sobre mim" (puro, sem DOM): recebem o texto e a seleção e devolvem o texto e a seleção novos.
export type Acao = "negrito" | "italico" | "tachado" | "titulo" | "citacao" | "lista" | "numerada" | "link" | "divisor";
export type Estado = { texto: string; inicio: number; fim: number };

const ENVOLVER: Partial<Record<Acao, [string, string]>> = { negrito: ["**", "**"], italico: ["_", "_"], tachado: ["~~", "~~"] };

function envolver(e: Estado, [a, b]: [string, string]): Estado {
  const { texto, inicio, fim } = e;
  const sel = texto.slice(inicio, fim);
  // Já envolvido por fora da seleção: tira.
  if (texto.slice(inicio - a.length, inicio) === a && texto.slice(fim, fim + b.length) === b) {
    return { texto: texto.slice(0, inicio - a.length) + sel + texto.slice(fim + b.length), inicio: inicio - a.length, fim: fim - a.length };
  }
  // Já envolvido dentro da seleção: tira.
  if (sel.length >= a.length + b.length && sel.startsWith(a) && sel.endsWith(b)) {
    const miolo = sel.slice(a.length, sel.length - b.length);
    return { texto: texto.slice(0, inicio) + miolo + texto.slice(fim), inicio, fim: inicio + miolo.length };
  }
  const novo = texto.slice(0, inicio) + a + sel + b + texto.slice(fim);
  return { texto: novo, inicio: inicio + a.length, fim: fim + a.length };
}

function prefixar(e: Estado, prefixo: (i: number) => string, reconhece: RegExp): Estado {
  const { texto, inicio, fim } = e;
  const ini = texto.lastIndexOf("\n", inicio - 1) + 1;
  const fimLinha = texto.indexOf("\n", fim);
  const ate = fimLinha === -1 ? texto.length : fimLinha;
  const linhas = texto.slice(ini, ate).split("\n");
  const todas = linhas.every((l) => reconhece.test(l));
  const novas = linhas.map((l, i) => (todas ? l.replace(reconhece, "") : prefixo(i) + l.replace(reconhece, "")));
  const bloco = novas.join("\n");
  const delta = bloco.length - (ate - ini);
  return { texto: texto.slice(0, ini) + bloco + texto.slice(ate), inicio: inicio === fim && !todas ? inicio + (novas[0].length - linhas[0].length) : Math.max(ini, inicio + (novas[0].length - linhas[0].length)), fim: fim + delta };
}

export function aplicar(e: Estado, acao: Acao): Estado {
  const par = ENVOLVER[acao];
  if (par) return envolver(e, par);
  if (acao === "titulo") return prefixar(e, () => "## ", /^#{1,6}\s+/);
  if (acao === "citacao") return prefixar(e, () => "> ", /^>\s?/);
  if (acao === "lista") return prefixar(e, () => "- ", /^[-*+]\s+/);
  if (acao === "numerada") return prefixar(e, (i) => `${i + 1}. `, /^\d+\.\s+/);
  if (acao === "divisor") {
    const ins = "\n\n---\n\n";
    return { texto: e.texto.slice(0, e.fim) + ins + e.texto.slice(e.fim), inicio: e.fim + ins.length, fim: e.fim + ins.length };
  }
  // link
  const sel = e.texto.slice(e.inicio, e.fim);
  const rotulo = sel || "texto do link";
  const url = "https://";
  const novo = e.texto.slice(0, e.inicio) + `[${rotulo}](${url})` + e.texto.slice(e.fim);
  if (sel) {
    const ini = e.inicio + rotulo.length + 3;
    return { texto: novo, inicio: ini, fim: ini + url.length };
  }
  return { texto: novo, inicio: e.inicio + 1, fim: e.inicio + 1 + rotulo.length };
}
