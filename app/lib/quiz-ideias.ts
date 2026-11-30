// "Ideias de quizzes para hoje" (painel → Quizzes): os animes que trazem visitas agora viram quiz de personalidade
// ("Qual personagem de X você seria?") ou de conhecimento ("Quanto você sabe de X?"), mais temas gerais e da época
// (Halloween, Natal…). Portado de animeprofile-old/src/lib/quiz-ideas.ts; as fontes são as que o site novo tem (sem
// Google e sem feed). Regras puras; os dados vêm de ideiasDeQuiz() no servidor.
import type { QuizKind } from "./quiz";

export type FonteIdeia = "visitas" | "noticias" | "temporada" | "emalta" | "catalogo";
export type CandidatoIdeia = { anilistId: number; titulo: string; motivo: string; sinal: number };

export const FONTES_IDEIA: Record<FonteIdeia, { rotulo: string; peso: number; tipo: QuizKind }> = {
  // Peso: o que mais traz gente agora vale mais. Tipo: personalidade é o mais compartilhado (resultado com imagem do
  // personagem); conhecimento puxa o fã de anime que já está procurando o assunto.
  visitas: { rotulo: "Mais vistos no site", peso: 1, tipo: "conhecimento" },
  noticias: { rotulo: "Nas notícias", peso: 0.8, tipo: "conhecimento" },
  temporada: { rotulo: "Temporada atual", peso: 0.75, tipo: "personalidade" },
  emalta: { rotulo: "Em alta na semana", peso: 0.65, tipo: "personalidade" },
  catalogo: { rotulo: "Clássicos do catálogo", peso: 0.35, tipo: "personalidade" },
};
export const ORDEM_FONTES: FonteIdeia[] = ["visitas", "noticias", "temporada", "emalta", "catalogo"];
const PRIORIDADE_TIPO: Record<QuizKind, number> = { personalidade: 1.15, conhecimento: 1 };

export type IdeiaQuiz = {
  tipo: QuizKind;
  assunto: string;
  animeId: number | null;
  anime: string | null;
  fonte: FonteIdeia | "tema";
  motivo: string;
  porque?: string;
  nota: number;
  recomendada?: boolean;
};

export const assuntoQuiz = (tipo: QuizKind, anime: string) => (tipo === "personalidade" ? `Qual personagem de ${anime} você seria?` : `Quanto você sabe de ${anime}?`);
/** Chave para comparar assuntos ("Quanto você sabe de Frieren?" = "quanto voce sabe de frieren"). */
export const chaveAssunto = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

function sorteio(semente: string) {
  let h = 2166136261;
  for (const ch of semente) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0;
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/** Temas gerais (sem anime), alguns só em certos meses (1–12). */
export const TEMAS_GERAIS: { tipo: QuizKind; assunto: string; meses?: number[] }[] = [
  { tipo: "personalidade", assunto: "Qual protagonista de shonen você seria?" },
  { tipo: "personalidade", assunto: "Qual vilão de anime você seria?" },
  { tipo: "personalidade", assunto: "Qual poder de anime você teria?" },
  { tipo: "personalidade", assunto: "Qual mentor de anime combina com você?" },
  { tipo: "personalidade", assunto: "Qual rival de anime você seria?" },
  { tipo: "conhecimento", assunto: "Adivinhe o anime pelo vilão" },
  { tipo: "conhecimento", assunto: "Adivinhe o anime pela frase famosa" },
  { tipo: "conhecimento", assunto: "Quanto você sabe de animes dos anos 90?" },
  { tipo: "conhecimento", assunto: "Quanto você sabe do Studio Ghibli?" },
  { tipo: "conhecimento", assunto: "Quanto você sabe dos animes desta temporada?" },
  { tipo: "personalidade", assunto: "Qual monstro de anime você seria?", meses: [10] },
  { tipo: "conhecimento", assunto: "Quanto você sabe de animes de terror?", meses: [10] },
  { tipo: "personalidade", assunto: "Com qual personagem de anime você passaria o Natal?", meses: [12] },
  { tipo: "personalidade", assunto: "Qual personagem de anime seria seu par na quadrilha?", meses: [6] },
  { tipo: "personalidade", assunto: "Qual casal de anime combina com você?", meses: [6, 2] },
  { tipo: "conhecimento", assunto: "Retrospectiva: quanto você sabe dos animes do ano?", meses: [12, 1] },
  { tipo: "personalidade", assunto: "Qual personagem de anime você seria na volta às aulas?", meses: [2, 7] },
];

/**
 * As ideias do dia: até `porAnime` animes (o melhor de cada fonte primeiro, sem repetir anime nem o que já foi pedido ou
 * publicado) e `gerais` temas da época e gerais. A de maior nota vira a recomendada.
 */
export function montarIdeiasQuiz(o: {
  fontes: Partial<Record<FonteIdeia, CandidatoIdeia[]>>;
  /** "anilistId:tipo" já pedidos ou publicados. */
  feitos: Set<string>;
  /** Assuntos já pedidos ou publicados (com chaveAssunto). */
  assuntosFeitos: Set<string>;
  /** Animes pedidos nos últimos dias (descansam um pouco). */
  recentes: Set<number>;
  semente: string;
  mes: number;
  porAnime?: number;
  gerais?: number;
}): IdeiaQuiz[] {
  const { fontes, feitos, assuntosFeitos, recentes, semente, mes, porAnime = 8, gerais = 4 } = o;
  const rnd = sorteio(semente);
  const vistos = new Set<number>();
  const deAnime: IdeiaQuiz[] = [];
  const livre = (c: CandidatoIdeia, tipo: QuizKind) => !feitos.has(`${c.anilistId}:${tipo}`) && !assuntosFeitos.has(chaveAssunto(assuntoQuiz(tipo, c.titulo)));
  for (const fonte of ORDEM_FONTES) {
    const lista = fontes[fonte] ?? [];
    const max = Math.max(1, ...lista.map((c) => c.sinal || 0));
    // Dentro de cada fonte: os de mais sinal, com um pouco de sorte do dia para variar.
    const ordem = lista.map((c) => ({ c, s: (c.sinal || 0) / max + rnd() * 0.35 })).sort((a, b) => b.s - a.s);
    for (const { c, s } of ordem) {
      if (vistos.has(c.anilistId) || recentes.has(c.anilistId)) continue;
      const preferido = FONTES_IDEIA[fonte].tipo;
      const outro: QuizKind = preferido === "personalidade" ? "conhecimento" : "personalidade";
      const tipo = livre(c, preferido) ? preferido : outro;
      if (!livre(c, tipo)) continue;
      vistos.add(c.anilistId);
      deAnime.push({ tipo, assunto: assuntoQuiz(tipo, c.titulo), animeId: c.anilistId, anime: c.titulo, fonte, motivo: c.motivo, nota: FONTES_IDEIA[fonte].peso * (0.6 + 0.4 * Math.min(1, s)) * PRIORIDADE_TIPO[tipo] });
      break; // um por fonte nesta passada
    }
  }
  // Completa com mais animes (2ª passada) até o limite.
  for (const fonte of ORDEM_FONTES) {
    for (const c of fontes[fonte] ?? []) {
      if (deAnime.length >= porAnime) break;
      if (vistos.has(c.anilistId) || recentes.has(c.anilistId)) continue;
      const tipo = FONTES_IDEIA[fonte].tipo;
      if (!livre(c, tipo)) continue;
      vistos.add(c.anilistId);
      deAnime.push({ tipo, assunto: assuntoQuiz(tipo, c.titulo), animeId: c.anilistId, anime: c.titulo, fonte, motivo: c.motivo, nota: FONTES_IDEIA[fonte].peso * 0.6 * PRIORIDADE_TIPO[tipo] });
    }
  }
  const temas = TEMAS_GERAIS.filter((g) => (!g.meses || g.meses.includes(mes)) && !assuntosFeitos.has(chaveAssunto(g.assunto)));
  const daEpoca = temas.filter((g) => g.meses);
  const sempre = temas.filter((g) => !g.meses).sort(() => rnd() - 0.5);
  const deTema: IdeiaQuiz[] = [...daEpoca, ...sempre].slice(0, gerais).map((g) => ({
    tipo: g.tipo,
    assunto: g.assunto,
    animeId: null,
    anime: null,
    fonte: "tema",
    motivo: g.meses ? "tema da época (muita gente procura agora)" : "tema geral, bom para compartilhar",
    nota: (g.meses ? 0.9 : 0.4) * PRIORIDADE_TIPO[g.tipo],
  }));
  const todas = [...deAnime.slice(0, porAnime), ...deTema];
  const melhor = todas.reduce<IdeiaQuiz | null>((b, i) => (!b || i.nota > b.nota ? i : b), null);
  if (melhor) {
    melhor.recomendada = true;
    melhor.porque =
      melhor.fonte === "tema"
        ? `${melhor.motivo}; quiz de ${melhor.tipo === "personalidade" ? "personalidade é o mais compartilhado" : "conhecimento puxa quem gosta do assunto"}.`
        : `${melhor.anime} está em alta (${FONTES_IDEIA[melhor.fonte].rotulo.toLowerCase()}: ${melhor.motivo}) e ainda não tem quiz de ${melhor.tipo}.`;
  }
  return todas;
}
