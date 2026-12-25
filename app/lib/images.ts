// Regras de imagem que valem no servidor e no navegador.

/**
 * Endereço da versão menor (WebP) de uma imagem nossa (/media/...); o servidor cria no primeiro pedido (miniaturas.mjs).
 * 320: linhas com miniatura; 640: cartões; 960: capa grande no celular. Imagem de fora do site volta como veio.
 */
export const mini = (src: string, largura: 320 | 640 | 960) =>
  /^\/media\/[^_?#][^?#]*\.(?:webp|png|jpe?g|avif)$/i.test(src) ? `/media/_mini/${largura}/${src.slice("/media/".length)}.webp` : src;

/** Largura mínima para a capa preencher um cartão de destaque com o título por cima sem ficar pixelada (o degradê disfarça a ampliação). */
export const CARD_MIN_WIDTH = 560;

/** Boa o bastante para um cartão de destaque? Se não, o cartão a mostra desfocada. */
export const isCardImage = (p: { image: string | null; imageWidth: number | null }) => Boolean(p.image && p.imageWidth && p.imageWidth >= CARD_MIN_WIDTH);
