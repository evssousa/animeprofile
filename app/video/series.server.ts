// DO SITE (adaptar): dados das séries de vídeo. Aqui só existe o Top 5 (artigo com 5 pontos); as séries de calendário do
// respawnou (grátis, lançamentos) e o review em 60 s não fazem sentido no animeprofile.
import { MARCA } from "~/marca";
import { extrairPontos } from "~/social/core/pontos";
import type { DicaSocial } from "~/social/site.server";
import type { EntradaSocial } from "~/social/tipos";
import type { FatosVideo } from "./cartoes";
import type { VideoConfig } from "./config";
import type { Imagem, Roteiro } from "./roteiro";

export const SERIES = ["top5"] as const;
export type Serie = (typeof SERIES)[number];
export const ehSerie = (s: string): s is Serie => (SERIES as readonly string[]).includes(s);
export const rotuloDaSerie = (s: string) => MARCA.video.series[s]?.rotulo ?? "";

/** Dados extras de compilações: o site não tem nenhuma (o núcleo pergunta mesmo assim). */
export async function dicaDoPost(_postId: number): Promise<DicaSocial | undefined> {
  return undefined;
}

/** Formato automático pelo tipo da matéria: artigo com 5 pontos → top5; senão avulso (""). */
export function serieDoFormato(e: EntradaSocial, modelo: string, cfg: Pick<VideoConfig, "formatos">): string {
  return modelo === "C-artigo" && cfg.formatos.top5 && extrairPontos(e.corpo).length >= 5 ? "top5" : "";
}

/** Fatos extras e imagens da série (somam aos fatos da matéria). `null` = a série não tem dados suficientes (menos de 5 pontos). */
export async function dadosDaSerie(serie: string, e: EntradaSocial): Promise<{ fatos: Partial<FatosVideo>; imagens: Imagem[] } | null> {
  if (serie !== "top5") return { fatos: {}, imagens: [] };
  const pontos = extrairPontos(e.corpo).slice(0, 5);
  if (pontos.length < 5) return null;
  const contagem = /melhor|melhores|top|ranking/i.test(e.titulo);
  // Contagem regressiva (#5 → #1, ordem inversa do texto) ou 01 → 05 na ordem do texto.
  const ordem = contagem ? [...pontos].reverse() : pontos;
  const ranking = ordem.map((p, i) => ({ titulo: p.titulo, posicao: contagem ? `#${5 - i}` : `0${i + 1}` }));
  return { fatos: { ranking }, imagens: ordem.filter((p) => p.imagem).map((p) => ({ src: p.imagem!, alt: `imagem de ${p.titulo}` })) };
}

/** Deixa o roteiro da série na forma fixa, sem depender do Gemini acertar: cada cena recebe o cartão, o item e a imagem dele, na ordem. */
export function normalizarSerie(r: Roteiro, serie: string, fatos: FatosVideo, imagens: Imagem[]): Roteiro {
  const cenas = r.cenas.map((c) => ({ ...c }));
  const nomes = serie === "top5" ? (fatos.ranking ?? []).map((x) => x.titulo) : [];
  cenas.slice(0, nomes.length).forEach((c, k) => {
    c.cartao = "ranking";
    c.item = k;
    const i = nomes[k] ? imagens.findIndex((x) => x.alt.toLowerCase().includes(nomes[k].toLowerCase())) : -1;
    if (i >= 0) c.imagem = i;
  });
  const out: Roteiro = { ...r, cenas };
  const padrao = MARCA.video.series[serie]?.perguntaPadrao;
  if (padrao && !out.pergunta) {
    out.pergunta = padrao;
    out.usarPergunta = true;
  }
  return out;
}

/** Cartões de lista precisam do item certo: nomes da lista de DADOS e do roteiro, para o prompt. */
export const ehSerieDeLista = (serie: string) => serie === "top5";

/** Séries com dia marcado na semana: nenhuma neste site. */
export async function serieDeCalendario(_cfg: VideoConfig, _agora = new Date()): Promise<{ serie: Serie; postId: number } | null> {
  return null;
}
