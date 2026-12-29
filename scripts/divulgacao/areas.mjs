// Tamanhos e áreas onde pode haver texto (x0, y0, x1, y1). Conservadoras: a Meta não publica um número único
// que eu tenha conseguido confirmar; conferir no Gerenciador de Anúncios antes da primeira campanha.
export const AREAS = {
  feed: { w: 1080, h: 1350, texto: [72, 72, 1008, 1278] },
  story: { w: 1080, h: 1920, texto: [72, 270, 1008, 1560] },
  reel: { w: 1080, h: 1920, texto: [72, 270, 936, 1240] },
  capaReel: { w: 1080, h: 1920, texto: [72, 240, 1008, 1680] },
};
