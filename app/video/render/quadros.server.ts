// NÚCLEO (copiar igual para outro site; o que é do site fica em app/marca.ts)
// Gera os PNGs 1080×1920 do vídeo (usado pelo worker). Reaproveita satori, fontes e logo do módulo social.
import { createElement } from "react";
import sharp from "sharp";
import { gradeDataUri, logoDataUri, reticulaDataUri } from "~/social/render/imagem.server";
import { COR } from "~/social/config";
import { renderizarPng } from "~/social/render/render.server";
import { Abertura, Divisoria, Fechamento, Moldura } from "./quadros";

const TAM = { largura: 1080, altura: 1920 };

/** Halo escuro (elipse que some antes das bordas) da faixa da abertura, 1080×580, gerado uma vez. */
let haloCache: string | null = null;
async function haloDataUri(): Promise<string> {
  if (haloCache) return haloCache;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="580"><defs><radialGradient id="h" gradientUnits="userSpaceOnUse" cx="470" cy="300" r="800" gradientTransform="translate(470 300) scale(1 0.3375) translate(-470 -300)"><stop offset="0" stop-color="#0d0d0d" stop-opacity="0.92"/><stop offset="0.6" stop-color="#0d0d0d" stop-opacity="0.8"/><stop offset="1" stop-color="#0d0d0d" stop-opacity="0"/></radialGradient></defs><rect width="1080" height="580" fill="url(#h)"/></svg>`;
  haloCache = `data:image/png;base64,${(await sharp(Buffer.from(svg)).png().toBuffer()).toString("base64")}`;
  return haloCache;
}

export interface Quadros {
  moldura: Buffer;
  abertura: Buffer;
  fechamento: Buffer;
  /** Só na tela dividida: faixa da divisa (1080×160). A capa do Reel não é dividida (usa `abertura`). */
  divisoria?: Buffer;
}

export async function gerarQuadros(p: { titulo: string; secao: string; cta: string; pergunta?: string | null; dividido?: boolean }): Promise<Quadros> {
  const [logo, logoGrande, grade, halo, reticula] = await Promise.all([logoDataUri(128), logoDataUri(256), gradeDataUri(1080, 1920), haloDataUri(), reticulaDataUri(1080, 900, COR.destaque)]);
  const q: Quadros = {
    moldura: await renderizarPng(createElement(Moldura, { logo, secao: p.secao }), TAM),
    abertura: await renderizarPng(createElement(Abertura, { titulo: p.titulo, secao: p.secao, halo }), TAM),
    fechamento: await renderizarPng(createElement(Fechamento, { logoGrande, grade, cta: p.cta, pergunta: p.pergunta ?? null, reticula }), TAM),
  };
  if (p.dividido) q.divisoria = await renderizarPng(createElement(Divisoria), { largura: 1080, altura: 160 });
  return q;
}
