// Registro dos valores visuais que vivem no código (docs/plano-loja-personalizacao.md): o banco guarda só a CHAVE; o significado fica aqui.
// Item cuja chave não está aqui não é vendido (`chaveValida` em `aVenda`), então um erro de digitação na migration nunca chega à Loja.
import type { TipoLoja } from "./loja/regras";

/** Efeitos que caem ao abrir o perfil: nome para a Loja e as cores usadas por cada forma de partícula. */
export const QUEDAS = {
  petalas: { nome: "Pétalas", cores: ["#f9a8d4", "#f472b6", "#fbcfe8"] },
  neve: { nome: "Neve", cores: ["#ffffff", "#e0f2fe"] },
  estrelas: { nome: "Estrelas", cores: ["#fde68a", "#fcd34d", "#fef3c7"] },
  confete: { nome: "Confete", cores: ["#f472b6", "#60a5fa", "#fbbf24", "#34d399"] },
} as const;
export type ChaveQueda = keyof typeof QUEDAS;
export const ehQueda = (c: unknown): c is ChaveQueda => typeof c === "string" && Object.hasOwn(QUEDAS, c);

/** Cenas: animação de 2 a 4 s por cima do perfil. O desenho de cada chave fica em components/visual/cenas/. O tipo é a seção na Loja. */
export const CENAS = {
  trovao: { nome: "Trovão Azul", tipo: "luta" }, corte: { nome: "Corte da Lua", tipo: "luta" }, energia: { nome: "Força Total", tipo: "luta" },
  impacto: { nome: "Impacto", tipo: "luta" }, clones: { nome: "Mil Cópias", tipo: "luta" }, dragao: { nome: "Dragão de Chamas", tipo: "luta" },
  sombras: { nome: "Exército das Sombras", tipo: "luta" }, gigante: { nome: "Mão do Gigante", tipo: "luta" },
  arcano: { nome: "Círculo Arcano", tipo: "magia" }, geada: { nome: "Geada", tipo: "magia" }, buraco: { nome: "Buraco Negro", tipo: "magia" },
  transforma: { nome: "Transformação", tipo: "magia" }, tempo: { nome: "Tempo Parado", tipo: "magia" },
  teia: { nome: "Teia na Tela", tipo: "aventura" }, onda: { nome: "Maré Alta", tipo: "aventura" }, corvos: { nome: "Revoada", tipo: "aventura" },
  saque: { nome: "Saque Final", tipo: "aventura" }, cometa: { nome: "Cometa do Crepúsculo", tipo: "aventura" }, bosque: { nome: "Espíritos do Bosque", tipo: "aventura" },
  alvo: { nome: "Alvo Travado", tipo: "aventura" }, tesouro: { nome: "Chuva de Tesouro", tipo: "aventura" },
} as const;
export type ChaveCena = keyof typeof CENAS;
export const ehCena = (c: unknown): c is ChaveCena => typeof c === "string" && Object.hasOwn(CENAS, c);

/** Tudo que pode aparecer ao abrir o perfil. */
export const VISITAS = { ...QUEDAS, ...CENAS };
export type ChaveVisita = keyof typeof VISITAS;
export const ehVisita = (c: unknown): c is ChaveVisita => typeof c === "string" && Object.hasOwn(VISITAS, c);

/** Modelos do cartão para compartilhar. `simples` é grátis e não é item da Loja; os outros são itens (`cosmetic_items.kind = 'cartao'`). */
export const MODELOS_CARTAO = {
  simples: { nome: "Simples" },
  manga: { nome: "Mangá" },
  neon: { nome: "Neon" },
  poster: { nome: "Pôster" },
} as const;
export type ChaveCartao = keyof typeof MODELOS_CARTAO;
export const ehModeloCartao = (c: unknown): c is ChaveCartao => typeof c === "string" && Object.hasOwn(MODELOS_CARTAO, c);

/** Tons do título: o título vive sempre numa pílula escura (`bg-night`), então a cor vale nos dois temas. */
export const TONS_TITULO = {
  neutro: "#e5e5e5", sakura: "#f9a8d4", ceu: "#7dd3fc", menta: "#6ee7b7", lilas: "#c4b5fd", rubi: "#ff9a90", ouro: "#ffb330",
} as const;
export type TomTitulo = keyof typeof TONS_TITULO;
export const ehTomTitulo = (c: unknown): c is TomTitulo => typeof c === "string" && Object.hasOwn(TONS_TITULO, c);

/** Formas do estilo do comentário (as classes ficam em components/visual/estilo-comentario.ts); a cor vem do item (`tint` e `value_light`). */
export const FORMAS_COMENTARIO = { barra: "Barra", contorno: "Contorno", realce: "Realce", neon: "Neon", pulso: "Neon pulsante", manga: "Mangá", nevoa: "Névoa", aspas: "Aspas", pontilhado: "Pontilhado", balao: "Balão", reticula: "Retícula", acao: "Linhas de ação", kawaii: "Kawaii", dupla: "Dupla", fita: "Fita", cantos: "Cantos", vidro: "Vidro", brilho: "Brilho", estrelas: "Estrelado", arco: "Arco-íris" } as const;
export type FormaComentario = keyof typeof FORMAS_COMENTARIO;
export const ehFormaComentario = (c: unknown): c is FormaComentario => typeof c === "string" && Object.hasOwn(FORMAS_COMENTARIO, c);

/** Registro de cada tipo que guarda uma chave. Tipo sem registro (moldura, cor, emblema e os que ainda não chegaram) não é validado aqui. */
const REGISTROS: Partial<Record<TipoLoja, Record<string, unknown>>> = { visita: VISITAS, titulo: TONS_TITULO, comentario: FORMAS_COMENTARIO, cartao: Object.fromEntries(Object.entries(MODELOS_CARTAO).filter(([k]) => k !== "simples")) };

/** A chave do item existe no registro do tipo? Tipo sem registro vale. */
export function chaveValida(tipo: TipoLoja, chave: string | undefined): boolean {
  const r = REGISTROS[tipo];
  return !r || (typeof chave === "string" && Object.hasOwn(r, chave));
}
