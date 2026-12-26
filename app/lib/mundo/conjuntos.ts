// Conjuntos prontos da loja do quarto: móveis, piso e papel de parede que combinam, 25% mais baratos do que separados. O que a pessoa já
// tem sai da conta. Puro. Endereços de `kit/` (o teste confere que todos existem). docs/plano-quarto-otaku-2.md
import type { EpocaId } from "./epocas";
import { produtoEstilo, type PapelId, type PisoId } from "./estilos";

export type Conjunto = { id: string; nome: string; itens: string[]; piso: PisoId; papel: PapelId; chao: string; parede: string; epoca?: EpocaId };
export const DESCONTO = 0.25;

export const CONJUNTOS: Conjunto[] = [
  { id: "natal-em-casa", nome: "Natal em casa", epoca: "natal", itens: ["arvore-natal", "lareira-natal", "pilha-presentes", "guirlanda", "boneco-de-neve"], piso: "neve", papel: "natalino", chao: "#eef5fc", parede: "#c2352b" },
  { id: "virada", nome: "Virada do ano", epoca: "ano-novo", itens: ["kadomatsu", "sino-ano-novo", "fogos-parede", "mesa-osechi"], piso: "tatami", papel: "fogos", chao: "#d9d49a", parede: "#1f2350" },
  { id: "arcade", nome: "Fliperama", itens: ["fliperama", "maquina-garra", "neon-gato", "caixa-de-som", "puff-planeta"], piso: "pixel", papel: "neon", chao: "#3a2f63", parede: "#2a2147" },
  { id: "casa-de-cha", nome: "Casa de chá", itens: ["mesa-cha-redonda", "biombo", "jogo-de-cha", "lanterna-pedra", "bambu", "tatame"], piso: "tatami", papel: "ondas", chao: "#d9d49a", parede: "#3f6fa8" },
  { id: "quarto-gatinho", nome: "Quarto gatinho", itens: ["cama-gatinho", "mascote-gato", "abajur-gato", "tapete-patinha", "relogio-gato"], piso: "carpete", papel: "coracoes", chao: "#e8c3d0", parede: "#fbe3ea" },
  { id: "jardim", nome: "Jardim secreto", itens: ["balanco-ovo", "costela-adao", "girassol", "terrario", "escada-plantas", "banquinho-cogumelo"], piso: "grama", papel: "nuvens", chao: "#8fc46a", parede: "#a9d8f4" },
  { id: "estudio-gamer", nome: "Estúdio gamer", itens: ["mesa-gamer-led", "console-retro", "neon-coracao", "robozinho-limpeza", "globo-luminoso"], piso: "xadrez", papel: "geometrico", chao: "#8a90a8", parede: "#4a3f78" },
  { id: "palco-idol", nome: "Palco de idol", itens: ["microfone-idol", "teclado-musical", "guitarra-suporte", "poster-show", "varal-luzes"], piso: "estrelas", papel: "listras", chao: "#5a3f8a", parede: "#f4a6c1" },
  { id: "nas-nuvens", nome: "Nas nuvens", itens: ["trono-nuvem", "cama-dossel", "tapete-nuvem", "lampada-lava", "espelho-lua"], piso: "nuvens", papel: "noite", chao: "#a9d8f4", parede: "#2b2f63" },
  { id: "cantinho-manga", nome: "Cantinho do mangá", itens: ["banca-manga", "poltrona-ursinho", "luminaria-arco", "prateleira-figures", "kit-desenho"], piso: "tacos", papel: "manga", chao: "#c98e64", parede: "#f7f5f0" },
];
export const conjuntoDe = (id: string) => CONJUNTOS.find((c) => c.id === id) ?? null;

/** Quanto custa o que falta do conjunto. `preco` e `tem` recebem o endereço do móvel ou o código do estilo. */
export function contaDoConjunto(c: Conjunto, preco: (slug: string) => number, tem: (chave: string) => boolean): { falta: string[]; cheio: number; total: number } {
  const estilos = [`piso:${c.piso}`, `papel:${c.papel}`];
  const falta = [...c.itens, ...estilos].filter((k) => !tem(k));
  const cheio = falta.reduce((s, k) => s + (produtoEstilo(k)?.preco ?? preco(k)), 0);
  return { falta, cheio, total: Math.ceil((cheio * (1 - DESCONTO)) / 10) * 10 };
}
