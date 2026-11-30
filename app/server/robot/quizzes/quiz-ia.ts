// Quiz com IA, parte pura: contexto do anime, prompt e conversão do JSON do Gemini para o formato do site.
// Portado de animeprofile-old/src/lib/ai-news/worker/quizzes.ts (testado em tests/quizzes-admin.test.ts).
import type { QuizKind } from "~/lib/quiz";
import { quizProblems, type QuizData } from "~/lib/quiz-regras";

export type AniPersonagem = { id: number; name: { full: string; native?: string | null }; image?: { large?: string | null } | null; description?: string | null; gender?: string | null; age?: string | null };
export type AniMediaQuiz = {
  id: number;
  title: { romaji?: string | null; english?: string | null; native?: string | null };
  description?: string | null;
  format?: string | null;
  episodes?: number | null;
  duration?: number | null;
  status?: string | null;
  season?: string | null;
  seasonYear?: number | null;
  startDate?: { year?: number | null; month?: number | null; day?: number | null } | null;
  endDate?: { year?: number | null; month?: number | null; day?: number | null } | null;
  source?: string | null;
  genres?: string[] | null;
  averageScore?: number | null;
  bannerImage?: string | null;
  coverImage?: { extraLarge?: string | null } | null;
  studios?: { nodes?: { name: string }[] } | null;
  characters?: { edges?: { role: string; node: AniPersonagem }[] } | null;
  relations?: { edges?: { relationType: string; node: { id: number; type: string; format?: string | null; title: { romaji?: string | null; english?: string | null }; seasonYear?: number | null; episodes?: number | null } }[] } | null;
};

export const QUIZ_MEDIA_QUERY = `query ($id: Int) {
  Media(id: $id, type: ANIME) {
    id title { romaji english native } description(asHtml: false) format episodes duration status
    season seasonYear startDate { year month day } endDate { year month day } source genres averageScore
    bannerImage coverImage { extraLarge }
    studios(isMain: true) { nodes { name } }
    characters(sort: [ROLE, RELEVANCE, ID], perPage: 16) { edges { role node { id name { full native } image { large } description gender age } } }
    relations { edges { relationType node { id type format title { romaji english } seasonYear episodes } } }
  }
}`;

/** Texto do AniList sem marcação e SEM spoiler (os trechos ~!…!~ são spoilers marcados pelo próprio AniList). */
export function cleanAniText(s: string | null | undefined, max = 400): string {
  return (s ?? "")
    .replace(/~!([\s\S]*?)!~/g, "")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/__(.*?)__/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

const nome = (t: AniMediaQuiz["title"]) => t.english || t.romaji || t.native || "?";
const data = (d?: { year?: number | null; month?: number | null; day?: number | null } | null) => (d?.year ? [d.day, d.month, d.year].filter(Boolean).join("/") : "?");

export type QuizContexto = { texto: string; personagens: Map<number, { nome: string; imagem: string | null }>; capa: string | null; titulo: string | null };

/** CONTEXTO VERIFICADO do anime (ficha, personagens com id, relações). Sem anime: vazio. */
export function montarContextoQuiz(m: AniMediaQuiz | null): QuizContexto {
  const personagens = new Map<number, { nome: string; imagem: string | null }>();
  if (!m) return { texto: "", personagens, capa: null, titulo: null };
  const chars = (m.characters?.edges ?? []).filter((e) => e.node?.name?.full);
  for (const e of chars) personagens.set(e.node.id, { nome: e.node.name.full, imagem: e.node.image?.large ?? null });
  const texto = [
    `ANIME (id ${m.id}): ${nome(m.title)} (romaji: ${m.title.romaji ?? "-"}; japonês: ${m.title.native ?? "-"})`,
    `- Formato: ${m.format ?? "?"} · Episódios: ${m.episodes ?? "?"} · Duração: ${m.duration ?? "?"} min · Status: ${m.status ?? "?"}`,
    `- Estreia: ${data(m.startDate)} · Fim: ${data(m.endDate)} · Temporada: ${m.season ?? "?"} ${m.seasonYear ?? ""}`,
    `- Estúdio: ${m.studios?.nodes?.[0]?.name ?? "?"} · Obra original: ${m.source ?? "?"} · Gêneros: ${(m.genres ?? []).join(", ")}`,
    `- Nota média AniList: ${m.averageScore ?? "?"}/100`,
    `- Sinopse (inglês): ${cleanAniText(m.description, 900)}`,
    `PERSONAGENS (use o id em characterId):`,
    ...chars.map(
      (e) =>
        `- [id ${e.node.id}] ${e.node.name.full} (${e.role === "MAIN" ? "principal" : "coadjuvante"}${e.node.gender ? `, ${e.node.gender}` : ""}${e.node.age ? `, ${e.node.age} anos` : ""}): ${cleanAniText(e.node.description, 280) || "sem descrição"}`,
    ),
    `RELAÇÕES (outras obras da franquia): ${
      (m.relations?.edges ?? [])
        .filter((e) => e.node?.type === "ANIME")
        .map((e) => `${nome(e.node.title)} (${e.relationType}, ${e.node.format ?? "?"}, ${e.node.seasonYear ?? "?"}, ${e.node.episodes ?? "?"} ep)`)
        .join("; ") || "nenhuma"
    }`,
  ].join("\n");
  return { texto, personagens, capa: m.bannerImage ?? m.coverImage?.extraLarge ?? null, titulo: nome(m.title) };
}

/** Sem limites de tamanho no esquema: com eles o Gemini recusa ("too many states"). Os limites vão no texto e são conferidos depois. */
export const QUIZ_JSON_SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string" },
    description: { type: "string" },
    results: {
      type: "array",
      items: {
        type: "object",
        properties: { key: { type: "string" }, title: { type: "string" }, description: { type: "string" }, characterId: { type: "integer" }, minScore: { type: "integer" } },
        required: ["key", "title", "description", "characterId", "minScore"],
      },
    },
    questions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          text: { type: "string" },
          characterId: { type: "integer" },
          explain: { type: "string" },
          options: {
            type: "array",
            items: { type: "object", properties: { text: { type: "string" }, result: { type: "string" }, correct: { type: "boolean" } }, required: ["text", "result", "correct"] },
          },
        },
        required: ["text", "characterId", "explain", "options"],
      },
    },
  },
  required: ["title", "description", "results", "questions"],
} as const;

export type QuizBruto = {
  title: string;
  description: string;
  results: { key: string; title: string; description: string; characterId: number; minScore: number }[];
  questions: { text: string; characterId: number; explain: string; options: { text: string; result: string; correct: boolean }[] }[];
};

export const QUIZ_SYSTEM = `
Você cria quizzes do Anime Profile (site brasileiro de anime): divertidos, rápidos, uma pergunta por tela e um
resultado no fim que dá vontade de compartilhar.

REGRAS GERAIS
- Português do Brasil, natural, de fã para fã. Nada de tudo em maiúsculas nem emoji.
- title: chamativo e claro, com o nome da obra quando houver ("Qual personagem de Frieren você seria?",
  "Quanto você sabe de Chainsaw Man?"). Fuja da estrutura dos TÍTULOS RECENTES.
- description: 1–2 frases convidando a fazer o quiz.
- Sem spoiler pesado (mortes, reviravoltas, identidade secreta, final) em perguntas, opções e resultados.
- NOMES DOS ANIMES: o nome oficial (inglês ou romaji), nunca traduzido para o português.
- Tamanhos: title até 80 caracteres; description até 200; título de resultado até 80; texto de pergunta
  até 160; texto de opção até 80 (curto, cabe num botão); description de resultado até 400; explain até 200.
- Responda só com JSON no formato pedido. characterId = 0 quando não houver personagem; result = "" e
  correct = false quando não se aplicam; minScore = 0 quando não se aplica; explain = "" se não houver.

QUIZ DE PERSONALIDADE ("Qual … você seria?")
- results: 4 a 8 resultados. Com anime: cada resultado é um personagem da lista PERSONAGENS (characterId
  dele), title no formato "Você é o/a <Nome>!" e description de 2–3 frases sobre o jeito do personagem e
  por que a pessoa combina com ele (sem spoiler). Sem anime: resultados que façam sentido para o tema.
- questions: perguntas sobre gostos, atitudes e situações do dia a dia ou do universo da obra (NÃO são
  perguntas de conhecimento), cada uma com 4 opções; cada opção soma para UM resultado (result = key).
- Distribua: todo resultado aparece em várias perguntas, para todos serem possíveis.

QUIZ DE CONHECIMENTO ("Quanto você sabe de …?")
- questions: fatos SÓ do CONTEXTO VERIFICADO (sem contexto: só fatos muito conhecidos). Nunca invente
  número, data, nome ou estúdio. Cada pergunta com 4 opções e EXATAMENTE uma correct = true; as erradas
  plausíveis. explain: 1 frase com a resposta certa e um detalhe.
- Pode ter até 2 perguntas "Quem é este personagem?" com characterId do personagem (a imagem dele aparece);
  aí as opções são nomes de personagens.
- results: 3 faixas com minScore 0, cerca de metade e cerca de 85% das perguntas, com títulos divertidos
  ("Ainda está no episódio 1", "Fã de carteirinha", "Mestre de <obra>") e description de 1–2 frases.
`.trim();

export const PERGUNTAS_PADRAO = 10;

export function buildQuizUserPrompt(req: { kind: QuizKind; topic: string; notes: string | null; recentTitles: string[] }, ctx: QuizContexto): string {
  return [
    `TIPO: ${req.kind === "personalidade" ? "QUIZ DE PERSONALIDADE" : "QUIZ DE CONHECIMENTO"}`,
    `ASSUNTO: ${req.topic}`,
    `NÚMERO DE PERGUNTAS: ${PERGUNTAS_PADRAO} (se as observações pedirem outro número entre 5 e 15, use o das observações)`,
    req.notes ? `OBSERVAÇÕES DE QUEM PEDIU: ${req.notes}` : "",
    req.recentTitles.length ? `TÍTULOS RECENTES (não repita a estrutura):\n${req.recentTitles.slice(0, 15).map((t) => `- ${t}`).join("\n")}` : "",
    "",
    ctx.texto ? `CONTEXTO VERIFICADO:\n${ctx.texto}` : "SEM CONTEXTO VERIFICADO (tema sem anime): use só o que é muito conhecido.",
  ]
    .filter((l) => l !== "")
    .join("\n");
}

/** Converte o JSON do Gemini no formato do site (ids próprios, imagens dos personagens) e confere com as regras de "Publicar". */
export function toQuizData(raw: QuizBruto, kind: QuizKind, ctx: QuizContexto): { data: QuizData; problems: string[] } {
  const chave = new Map<string, string>();
  const rs = Array.isArray(raw.results) ? raw.results : [];
  const qs = Array.isArray(raw.questions) ? raw.questions : [];
  const results = rs.slice(0, 10).map((r, i) => {
    const id = `r${i + 1}`;
    chave.set(String(r.key ?? "").trim(), id);
    const ch = r.characterId ? ctx.personagens.get(r.characterId) : undefined;
    return {
      id,
      title: String(r.title ?? "").trim().slice(0, 120),
      description: String(r.description ?? "").trim().slice(0, 1200),
      ...(ch?.imagem ? { image: ch.imagem } : {}),
      ...(kind === "conhecimento" ? { minScore: Math.max(0, Math.min(qs.length, Math.round(Number(r.minScore) || 0))) } : {}),
    };
  });
  const questions = qs.slice(0, 15).map((q, qi) => {
    const ch = q.characterId ? ctx.personagens.get(q.characterId) : undefined;
    return {
      id: `q${qi + 1}`,
      text: String(q.text ?? "").trim().slice(0, 300),
      ...(ch?.imagem && kind === "conhecimento" ? { image: ch.imagem } : {}),
      ...(kind === "conhecimento" && String(q.explain ?? "").trim() ? { explain: String(q.explain).trim().slice(0, 400) } : {}),
      options: (Array.isArray(q.options) ? q.options : []).slice(0, 6).map((o, oi) => ({
        id: `q${qi + 1}o${oi + 1}`,
        text: String(o.text ?? "").trim().slice(0, 160),
        ...(kind === "personalidade" ? { result: chave.get(String(o.result ?? "").trim()) } : { correct: !!o.correct }),
      })),
    };
  });
  // Conhecimento: a faixa mais baixa sempre começa em 0 (o Gemini às vezes começa em 1).
  if (kind === "conhecimento" && results.length && !results.some((r) => (r.minScore ?? 0) === 0)) {
    const menor = results.reduce((a, b) => ((a.minScore ?? 0) <= (b.minScore ?? 0) ? a : b));
    menor.minScore = 0;
  }
  const out: QuizData = { questions, results };
  return { data: out, problems: quizProblems({ title: String(raw.title ?? ""), slug: "quiz-ia", kind, data: out }) };
}
