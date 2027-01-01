// NÚCLEO (copiar igual para outro site)
// PNGs das telas de informação do vídeo longo (quadros-anime.tsx). Só no servidor / no teste local.
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { createElement } from "react";
import { bufferDataUri, gradeDataUri } from "~/social/render/imagem.server";
import { renderizarPng } from "~/social/render/render.server";
import type { FichaAnime } from "../longo/roteiro-longo";
import { FichaPainel, FichaTela, ListaTela, PainelInfo, type ItemLista } from "./quadros-anime";

const TAM = { largura: 1920, altura: 1080 };
const ler = async (arq?: string) => (arq && existsSync(arq) ? readFile(arq).catch(() => null) : null);

/** Ficha técnica em tela cheia (opaca), com a capa desfocada de fundo. */
export async function pngFichaTela(f: FichaAnime, numero?: string): Promise<Buffer> {
  const b = await ler(f.capa);
  const fundo = b ? await bufferDataUri(b, 1920, 1080, { blur: 28 }) : undefined;
  const capa = b ? await bufferDataUri(b, 428, 614) : undefined;
  return renderizarPng(createElement(FichaTela, { f, fundo, capa, numero }), TAM);
}

/** Painel da tela dividida com a ficha (1920×1080, transparente à esquerda). */
export async function pngPainelFicha(f: FichaAnime): Promise<Buffer> {
  const b = await ler(f.capa);
  return renderizarPng(createElement(FichaPainel, { f, capa: b ? await bufferDataUri(b, 228, 328) : undefined }), TAM);
}

/** Lista de todos os itens (capas em grade); `destaque` = índice aceso ou −1. */
export async function pngListaTela(itens: { nome: string; ficha?: FichaAnime }[], destaque: number, titulo: string): Promise<Buffer> {
  const lista: ItemLista[] = [];
  for (const it of itens.slice(0, 12)) {
    const b = await ler(it.ficha?.capa);
    lista.push({ nome: it.ficha?.nome ?? it.nome, ...(b ? { capa: await bufferDataUri(b, 300, 426) } : {}), ...(it.ficha?.nota ? { nota: it.ficha.nota } : {}), ...(it.ficha?.ano ? { ano: it.ficha.ano } : {}) });
  }
  return renderizarPng(createElement(ListaTela, { itens: lista, destaque, titulo, grade: await gradeDataUri(1920, 1080) }), TAM);
}

/** 2º cartão do painel fixo: posição na lista, onde assistir, situação e episódios. */
export async function pngPainelInfo(f: FichaAnime, posicao?: number, total?: number): Promise<Buffer> {
  const b = await ler(f.capa);
  return renderizarPng(createElement(PainelInfo, { f, posicao, total, capa: b ? await bufferDataUri(b, 90, 130) : undefined }), TAM);
}
