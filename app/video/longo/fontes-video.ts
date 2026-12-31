// NÚCLEO (copiar igual para outro site)
// Mapa de fontes do vídeo longo (docs/plano-reivindicacoes.md, passo 2): de onde veio cada segundo da imagem e do som. É gravado
// a cada montagem (`video_longos.fontes`) para achar a origem de uma reivindicação de direitos autorais do YouTube. Puro.
import type { Parte, PlanoLongo, TipoParte } from "../../../scripts/video/horizontal";
import type { RoteiroLongo } from "./roteiro-longo";

/** O que aparece (imagem) ou toca (som) num trecho. A voz do locutor não entra: é nossa. */
export type FonteTrecho = "trailer" | "imagem" | "fundo" | "trilha" | "musica";

export interface TrechoFonte {
  /** Instantes globais (s) no vídeo. */
  ini: number;
  fim: number;
  fonte: FonteTrecho;
  /** Item de onde vem o trailer ou a imagem (índice em `itens`). */
  bloco?: number;
  /** Parte do vídeo onde o trecho está (o trailer de um item aparece também no gancho, no fechamento e na tela final). */
  onde: TipoParte;
}

export interface ItemFonte {
  nome: string;
  /** "youtube": trailer baixado do YouTube; "envio": vídeo enviado pelo dono; "imagens": item sem trailer. */
  origem: "youtube" | "envio" | "imagens";
  youtubeId?: string;
  canal?: string;
}

export interface MapaFontes {
  versao: 1;
  total: number;
  itens: ItemFonte[];
  imagem: TrechoFonte[];
  som: TrechoFonte[];
  /** Faixa de música real do dono, se o vídeo usou uma (nome do arquivo). */
  musica?: string;
}

const r2 = (n: number) => Math.round(n * 100) / 100;

/** Junta trechos vizinhos iguais (mesma fonte, item e parte) que se encostam (folga de 50 ms). Ordena por início. */
export function juntarTrechos(lista: TrechoFonte[]): TrechoFonte[] {
  const ord = [...lista].filter((t) => t.fim - t.ini > 0.01).sort((a, b) => a.ini - b.ini);
  const out: TrechoFonte[] = [];
  for (const t of ord) {
    const u = out[out.length - 1];
    if (u && u.fonte === t.fonte && u.bloco === t.bloco && u.onde === t.onde && t.ini - u.fim <= 0.05) u.fim = Math.max(u.fim, t.fim);
    else out.push({ ...t });
  }
  return out.map((t) => ({ ...t, ini: r2(t.ini), fim: r2(t.fim) }));
}

/** Itens do roteiro (na ordem dos blocos) com a origem do trailer usada nesta montagem. */
export function itensDoRoteiro(r: RoteiroLongo): ItemFonte[] {
  return r.blocos.map((b) => {
    const nome = b.jogo || b.titulo_curto;
    const m = b.materiais;
    if (b.trailerUso === "sem" || !m?.trailer) return { nome, origem: "imagens" as const };
    if (m.youtubeId) return { nome, origem: "youtube" as const, youtubeId: m.youtubeId, ...(m.canal ? { canal: m.canal } : {}) };
    return { nome, origem: "envio" as const };
  });
}

/**
 * Trechos de imagem do plano. `temTrailer[i]` = o bloco i tem arquivo de trailer nesta montagem (sem ele, o gerador põe as
 * imagens no lugar do trailer). Mosaico conta como imagem; fundo de grade, sting e vinheta, como "fundo".
 */
export function imagemDoPlano(plano: PlanoLongo, temTrailer: boolean[]): TrechoFonte[] {
  const out: TrechoFonte[] = [];
  for (const p of plano.partes) {
    if (!p.visuais.length) {
      out.push({ ini: p.ini, fim: p.ini + p.dur, fonte: "fundo", onde: p.tipo });
      continue;
    }
    for (const v of p.visuais) {
      const ini = p.ini + v.ini;
      const fim = ini + v.dur;
      if ((v.tipo === "trailer" || v.tipo === "dividido") && temTrailer[v.bloco]) out.push({ ini, fim, fonte: "trailer", bloco: v.bloco, onde: p.tipo });
      else if (v.tipo === "fundo") out.push({ ini, fim, fonte: "fundo", onde: p.tipo });
      else out.push({ ini, fim, fonte: "imagem", bloco: v.bloco, onde: p.tipo });
    }
  }
  return juntarTrechos(out);
}

/** Trecho de som de uma parte inteira (trilha ou música). */
export const somDaParte = (p: Parte, fonte: FonteTrecho, bloco?: number): TrechoFonte => ({ ini: p.ini, fim: p.ini + p.dur, fonte, onde: p.tipo, ...(bloco !== undefined ? { bloco } : {}) });

export function montarMapa(o: { roteiro: RoteiroLongo; plano: PlanoLongo; temTrailer: boolean[]; som: TrechoFonte[]; musica?: string }): MapaFontes {
  return {
    versao: 1,
    total: r2(o.plano.total),
    itens: itensDoRoteiro(o.roteiro),
    imagem: imagemDoPlano(o.plano, o.temTrailer),
    som: juntarTrechos(o.som),
    ...(o.musica ? { musica: o.musica } : {}),
  };
}

/** Lê o JSON gravado (descarta versões desconhecidas ou quebradas). */
export function lerMapa(x: unknown): MapaFontes | null {
  const m = x as MapaFontes | null;
  return m && m.versao === 1 && Array.isArray(m.imagem) && Array.isArray(m.som) && Array.isArray(m.itens) ? m : null;
}
