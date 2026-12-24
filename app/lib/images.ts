// Regras de imagem que valem no servidor e no navegador.

/**
 * Endereço da versão menor (WebP) de uma imagem nossa (/media/...); o servidor cria no primeiro pedido (miniaturas.mjs).
 * 320: linhas com miniatura; 640: cartões; 960: capa grande no celular. Imagem de fora do site volta como veio.
 */
export const mini = (src: string, largura: 320 | 640 | 960) =>
  /^\/media\/[^_?#][^?#]*\.(?:webp|png|jpe?g|avif)$/i.test(src) ? `/media/_mini/${largura}/${src.slice("/media/".length)}.webp` : src;

/** Largura mínima para uma capa ocupar a largura da tela (capa da home, topo da matéria). */
export const HERO_MIN_WIDTH = 1280;

/** A capa tem resolução boa para a área grande? Se não, ela aparece desfocada como fundo. */
export const isWideImage = (p: { image: string | null; imageWidth: number | null }) => Boolean(p.image && p.imageWidth && p.imageWidth >= HERO_MIN_WIDTH);

/** Largura mínima para a capa aparecer nítida no lado direito do topo da matéria (abaixo disso ela vira fundo desfocado). */
export const SIDE_MIN_WIDTH = 480;

/** Quanto a capa pode ser ampliada no lado direito: capa pequena ganha uma área mais estreita em vez de esticar. */
export const SIDE_MAX_ZOOM = 1.5;

/** Boa para o lado direito do topo da matéria? */
export const isSideImage = (p: { image: string | null; imageWidth: number | null }) => Boolean(p.image && p.imageWidth && p.imageWidth >= SIDE_MIN_WIDTH);

/** Largura mínima para a capa preencher um cartão de destaque (cerca de 760 px de largura) sem ficar pixelada. */
export const CARD_MIN_WIDTH = 720;

/** Boa o bastante para um cartão de destaque? Se não, o cartão a mostra desfocada. */
export const isCardImage = (p: { image: string | null; imageWidth: number | null }) => Boolean(p.image && p.imageWidth && p.imageWidth >= CARD_MIN_WIDTH);
