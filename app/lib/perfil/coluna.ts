// Quem fica ao lado de "Sobre mim" e quem desce: conta por alto a altura do texto, para a coluna não sobrar vazia.
// Serve ao HTML do servidor (sem medir a tela); no navegador, `SobreMim` acerta a altura exata. docs/plano-coluna-perfil.md.
export type Bloco = "conquistas" | "emblemas" | "gosto" | "nakamas";
export type AlturaBloco = { bloco: Bloco; altura: number };

const TITULO = 56;
const VAO = 36;
/** Menos que isto o texto não é cortado. */
export const TETO_MINIMO = 240;
/** No celular os blocos vêm embaixo: o texto longo para por aqui. */
export const TETO_CELULAR = 330;
/** Cortar para esconder uma ou duas linhas não vale a pena. */
export const FOLGA = 60;

/** Altura aproximada do texto em pixels, com `porLinha` letras em cada linha. */
export function alturaDoTexto(html: string | null, porLinha = 54): number {
  if (!html) return 0;
  const imagens = (html.match(/<img\b/gi) ?? []).length;
  const partes = html.split(/<\/(?:p|h[1-6]|li|blockquote|pre)>|<br\s*\/?>/i).map((x) => x.replace(/<[^>]+>/g, "").replace(/&\w+;/g, " ").trim()).filter(Boolean);
  return partes.reduce((s, x) => s + Math.ceil(x.length / porLinha) * 28 + 16, 0) + imagens * 320;
}

export const alturaSobre = (html: string | null, dados: number) => TITULO + alturaDoTexto(html) + 16 + dados * 36;

/** Enche o lado do texto até a altura dele (sempre ao menos um bloco); o que não couber vai para baixo, em pares. */
export function repartirBlocos(sobre: number, blocos: AlturaBloco[]): { lado: Bloco[]; embaixo: Bloco[]; alturaLado: number } {
  const lado: Bloco[] = [];
  let soma = 0;
  for (const { bloco, altura } of blocos) {
    const nova = soma + (lado.length ? VAO : 0) + altura;
    if (lado.length && nova - altura / 2 > sobre) break;
    lado.push(bloco);
    soma = nova;
  }
  return { lado, embaixo: blocos.slice(lado.length).map((b) => b.bloco), alturaLado: soma };
}

/** Onde o texto para no computador, para terminar junto com a coluna: tira o título, "Ler mais" e as linhas de dados. */
export const tetoDoTexto = (alturaLado: number, dados: number) => Math.max(TETO_MINIMO, Math.round(alturaLado - TITULO - 44 - 16 - dados * 36));
