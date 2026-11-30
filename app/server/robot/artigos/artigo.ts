// Núcleo puro do gerador de artigos evergreen (painel "Artigos com IA"): prompt, bloco de contexto, checagens e mídia.
// Portado de animeprofile-old/src/lib/ai-news/worker/articles.ts, sem rede nem banco (testado em tests/artigos-ia.test.ts).
import { ARTICLE_KIND_INFO, TITLE_STRUCTURES, type ArticleKind } from "~/lib/artigos-ia";
import { checagensSeo, contarMarcacoes } from "~/lib/post-editor";
import { makeSlug } from "../text";

export const EVERGREEN_JSON_SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string" },
    focusKeyword: { type: "string" },
    metaDescription: { type: "string" },
    excerpt: { type: "string" },
    html: { type: "string" },
    tags: { type: "array", items: { type: "string" } },
  },
  required: ["title", "focusKeyword", "metaDescription", "excerpt", "html", "tags"],
} as const;

export type EvergreenArticle = { title: string; focusKeyword: string; metaDescription: string; excerpt: string; html: string; tags: string[] };

/** O que o gerador sabe do pedido (vem de ai_requests + o que o servidor junta do banco). */
export type PedidoArtigo = {
  kind: ArticleKind;
  topic: string;
  notes: string | null;
  knowsTopic: boolean;
  recentTitles?: string[];
};

const BASE = `
Você escreve RASCUNHOS de artigos evergreen (que valem por anos) para o Anime Profile, site brasileiro de anime.
Uma pessoa da equipe vai revisar, completar e publicar. Seu trabalho: estrutura, fatos e texto fluido; a parte
humana (opinião, experiência, recomendação pessoal) fica para quem revisa.

VOZ
- Português do Brasil, de fã para fã: próximo, claro, sem gíria forçada, sem exagero. Parágrafos de 2 a 4 frases.
- Frases curtas: em média 15 a 20 palavras, nenhuma acima de 30.
- Varie a abertura (pergunta, cena, dado, situação do leitor), o ritmo e a ordem das seções.
- Nunca use: "Em um mundo onde", "Vale ressaltar", "Vale lembrar", "Em suma", "Em resumo", "Mergulhe",
  "Prepare-se", "Sem sombra de dúvidas", "Nesta matéria vamos", "Confira tudo abaixo".
- Abertura com gancho: responda já no 1º parágrafo o que a pessoa pesquisou.

{{HUMANIZACAO}}

PRECISÃO
- Use os fatos do CONTEXTO VERIFICADO; não invente datas, números, dublagem, preço, staff ou citação.
- NOMES DOS ANIMES: sempre o nome oficial, como está no CONTEXTO (inglês ou japonês romanizado). NUNCA traduza o nome
  de um anime para o português (ex.: "Attack on Titan" ou "Shingeki no Kyojin", nunca "Ataque dos Titãs").
- Linke a página de TODO anime citado que tenha id no contexto, SÓ na 1ª vez que aparece: <a href="/animes/ID">Nome</a>.

LINKS
- Internos: linke de 2 a 4 matérias da lista MATÉRIAS DO SITE PARA LINKAR, onde o assunto combina, com a âncora
  descrevendo o que a pessoa vai ler (nunca "clique aqui").
- Externos: linke de 1 a 3 endereços da lista LINKS EXTERNOS OFICIAIS (onde assistir de forma oficial, site oficial).
- Use SÓ os endereços das listas, exatamente como estão. Nunca invente endereço.

FORMATO
- 1.000 a 1.800 palavras (glossário pode ter menos, mas no mínimo 700).
- De 4 a 8 seções <h2> informativas e específicas (nunca "Introdução"/"Conclusão"); <h3> só dentro de um <h2>.
- Cada parágrafo <p> com no máximo 80 palavras.
- Quando fizer sentido, termine com <h2>Perguntas frequentes</h2> e 3 a 5 perguntas em <h3>, respondidas em 1–2 frases.
- HTML simples: <p>, <h2>, <h3>, <ul>/<ol>/<li>, <strong>, <em>, <a>, <table>, <details>. Sem <script>, <style>,
  <iframe>, <img> ou atributos on*=. Spoiler: <details class="spoiler-box"><summary>Spoiler</summary><div class="spoiler-content"><p>…</p></div></details>.

SEO
- focusKeyword: a busca que o artigo responde, 2 a 4 palavras, minúsculas, sem pontuação.
- A palavra-chave EXATA aparece no título (de preferência no começo), na 1ª frase, em pelo menos um <h2> e de 4 a 7
  vezes no texto todo.
- Título: 40 a 65 caracteres, específico, sem caça-clique, sem ano, data ou "hoje". Siga o ÂNGULO DO TÍTULO e fuja da
  estrutura dos TÍTULOS RECENTES.
- excerpt: 120 a 160 caracteres, uma frase que dá vontade de clicar. metaDescription: 120 a 160 caracteres, com a palavra-chave.

Responda só com JSON: {"title","focusKeyword","metaDescription","excerpt","html","tags"}.
`.trim();

const COM_OPINIAO = `HUMANIZAÇÃO (obrigatório)
- Deixe de 2 a 4 marcações, cada uma num parágrafo próprio, onde a voz pessoal de quem revisa faz diferença:
  <p>✍️ [ESCREVA AQUI: o que escrever]</p>
- Todo fato sem certeza absoluta (fora do CONTEXTO e não amplamente conhecido) vai como <p>✍️ [CONFERIR: o fato]</p>.
  O site não deixa publicar com marcações pendentes.`;

const COMUNIDADE = `HUMANIZAÇÃO, MODO COMUNIDADE (quem revisa não acompanha este tema)
- NÃO use nenhuma marcação "✍️ [": nem ESCREVA AQUI, nem CONFERIR. Ignore qualquer pedido de marcação nas instruções do formato.
- No lugar da opinião pessoal, traga a voz da comunidade numa seção <h2>O que dizem os fãs</h2> (quando houver dados):
  nota média e popularidade do AniList (do contexto). Em review, toda a parte de opinião vira essa seção.
- Use só fatos do CONTEXTO VERIFICADO ou amplamente conhecidos. Se não tem certeza, OMITA o fato.
- Pode usar "nós" com moderação (a redação do site), mas nunca invente experiência pessoal.`;

export const evergreenSystem = (knowsTopic: boolean) => BASE.replace("{{HUMANIZACAO}}", knowsTopic ? COM_OPINIAO : COMUNIDADE);

// ───────────── Contexto (dados do AniList já buscados) ─────────────

type Titulo = { romaji?: string | null; english?: string | null; native?: string | null } | null | undefined;
type Data = { year?: number | null; month?: number | null; day?: number | null } | null | undefined;
type Link = { site?: string | null; url?: string | null; type?: string | null };
export type AniNode = { id: number; type?: string | null; format?: string | null; status?: string | null; episodes?: number | null; seasonYear?: number | null; genres?: string[] | null; title?: Titulo; startDate?: Data; externalLinks?: Link[] | null };
export type AniMediaCompleta = AniNode & {
  description?: string | null;
  duration?: number | null;
  source?: string | null;
  season?: string | null;
  endDate?: Data;
  averageScore?: number | null;
  popularity?: number | null;
  studios?: { nodes?: { name?: string | null }[] } | null;
  coverImage?: { extraLarge?: string | null; large?: string | null } | null;
  bannerImage?: string | null;
  trailer?: { id?: string | null; site?: string | null } | null;
  siteUrl?: string | null;
  relations?: { edges?: { relationType?: string | null; node?: AniNode | null }[] } | null;
  recommendations?: { nodes?: { mediaRecommendation?: AniNode | null }[] } | null;
  characters?: { edges?: { role?: string | null; node?: { name?: { full?: string | null } | null } | null }[] } | null;
};
export type MateriaParaLinkar = { titulo: string; url: string };

export type MidiaArtigo = {
  mainId: number | null;
  mainTitle: string | null;
  trailer: string | null;
  poster: string | null;
  /** Capas possíveis, em ordem de preferência (banner largo primeiro). */
  capas: string[];
  /** Nomes oficiais de cada anime do contexto, por id. */
  nomes: Record<number, string[]>;
  /** Endereços que o texto pode linkar (internos e externos). */
  links: Set<string>;
};

const limpar = (s: string | null | undefined, max = 1200) => (s ?? "").replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim().slice(0, max);
const nome = (t: Titulo) => t?.english || t?.romaji || "?";
const data = (d: Data) => (d?.year ? [d.day, d.month, d.year].filter(Boolean).join("/") : "?");
const streaming = (l: Link[] | null | undefined) => [...new Set((l ?? []).filter((x) => x.type === "STREAMING" && x.site).map((x) => x.site!))].join(", ");

function guardarNomes(mapa: Record<number, string[]>, n: AniNode | null | undefined) {
  if (!n?.id) return;
  const lista = (mapa[n.id] ??= []);
  for (const t of [n.title?.english, n.title?.romaji]) if (t?.trim() && !lista.includes(t.trim())) lista.push(t.trim());
}

/** Monta o CONTEXTO VERIFICADO e a mídia do artigo a partir do que já foi buscado. */
export function montarContexto(opts: {
  anime?: AniMediaCompleta | null;
  temporada?: { rotulo: string; lista: AniMediaCompleta[] } | null;
  materias?: MateriaParaLinkar[];
}): { contexto: string; midia: MidiaArtigo } {
  const partes: string[] = [];
  const midia: MidiaArtigo = { mainId: null, mainTitle: null, trailer: null, poster: null, capas: [], nomes: {}, links: new Set() };
  const externos: { site: string; url: string }[] = [];
  const m = opts.anime;
  if (m) {
    guardarNomes(midia.nomes, m);
    midia.mainId = m.id;
    midia.mainTitle = nome(m.title);
    midia.poster = m.coverImage?.extraLarge || m.coverImage?.large || null;
    midia.capas = [m.bannerImage, m.coverImage?.extraLarge].filter((u): u is string => !!u);
    if (m.trailer?.site === "youtube" && /^[\w-]{6,20}$/.test(m.trailer.id ?? "")) midia.trailer = `https://www.youtube.com/embed/${m.trailer.id}`;
    for (const l of m.externalLinks ?? []) if (l.url && /^https:\/\//.test(l.url) && (l.type === "STREAMING" || /official/i.test(l.site ?? ""))) externos.push({ site: l.site ?? "Site", url: l.url });
    externos.push({ site: "AniList", url: `https://anilist.co/anime/${m.id}` });
    const rel = (m.relations?.edges ?? []).filter((e) => e.node?.type === "ANIME" && e.node.id);
    const rec = (m.recommendations?.nodes ?? []).map((n) => n.mediaRecommendation).filter((r): r is AniNode => !!r?.id);
    for (const e of rel) guardarNomes(midia.nomes, e.node);
    for (const r of rec) guardarNomes(midia.nomes, r);
    partes.push(
      `ANIME PRINCIPAL (id ${m.id}, página /animes/${m.id}): ${nome(m.title)} (romaji: ${m.title?.romaji ?? "-"}; japonês: ${m.title?.native ?? "-"})`,
      `- Formato: ${m.format ?? "?"} · Status: ${m.status ?? "?"} · Episódios: ${m.episodes ?? "?"} · Duração: ${m.duration ?? "?"} min`,
      `- Estreia: ${data(m.startDate)} · Fim: ${data(m.endDate)} · Temporada: ${m.season ?? "?"} ${m.seasonYear ?? ""}`,
      `- Estúdio: ${m.studios?.nodes?.[0]?.name ?? "?"} · Obra original: ${m.source ?? "?"} · Gêneros: ${(m.genres ?? []).join(", ")}`,
      `- Nota média AniList: ${m.averageScore ?? "?"}/100 · Popularidade: ${m.popularity ?? "?"}`,
      `- Onde assistir (streaming oficial): ${streaming(m.externalLinks) || "não informado"}`,
      `- Sinopse (inglês): ${limpar(m.description)}`,
      `RELAÇÕES (obras ligadas): ${rel.map((e) => `${e.relationType}: ${nome(e.node!.title)} [id ${e.node!.id}, ${e.node!.format ?? "?"}, ${e.node!.startDate?.year ?? "?"}, ${e.node!.episodes ?? "?"} ep, ${e.node!.status ?? "?"}]`).join(" | ") || "nenhuma"}`,
      `RECOMENDAÇÕES (parecidos): ${rec.map((r) => `${nome(r.title)} [id ${r.id}, ${r.format ?? "?"}, ${r.episodes ?? "?"} ep, ${r.seasonYear ?? "?"}, ${(r.genres ?? []).slice(0, 3).join("/")}${streaming(r.externalLinks) ? `, onde: ${streaming(r.externalLinks)}` : ""}]`).join(" | ") || "nenhuma"}`,
      `PERSONAGENS: ${(m.characters?.edges ?? []).map((e) => `${e.node?.name?.full ?? "?"} (${e.role ?? "?"})`).join(", ") || "-"}`,
    );
  }
  const t = opts.temporada;
  if (t?.lista.length) {
    for (const it of t.lista) guardarNomes(midia.nomes, it);
    if (!midia.capas.length) midia.capas = t.lista.flatMap((x) => [x.bannerImage]).filter((u): u is string => !!u).slice(0, 6);
    partes.push(
      `LISTA DA TEMPORADA ${t.rotulo} (${t.lista.length} mais populares):`,
      ...t.lista.map(
        (x) =>
          `- ${nome(x.title)} [id ${x.id}] · ${x.format ?? "?"} · estreia ${data(x.startDate)} · ${x.episodes ?? "?"} ep · ${x.studios?.nodes?.[0]?.name ?? "?"}${(x.relations?.edges ?? []).some((e) => e.relationType === "PREQUEL") ? " · SEQUÊNCIA" : ""}${streaming(x.externalLinks) ? ` · onde: ${streaming(x.externalLinks)}` : ""} · ${limpar(x.description, 220)}`,
      ),
    );
  }
  for (const id of Object.keys(midia.nomes)) midia.links.add(`/animes/${id}`);
  const materias = (opts.materias ?? []).slice(0, 12);
  if (materias.length) {
    partes.push("MATÉRIAS DO SITE PARA LINKAR:", ...materias.map((x) => `- ${x.titulo}: ${x.url}`));
    for (const x of materias) midia.links.add(x.url);
  }
  const ext = externos.filter((e, i, a) => a.findIndex((y) => y.url === e.url) === i).slice(0, 6);
  if (ext.length) {
    partes.push("LINKS EXTERNOS OFICIAIS:", ...ext.map((e) => `- ${e.site}: ${e.url}`));
    for (const e of ext) midia.links.add(e.url);
  }
  return { contexto: partes.join("\n"), midia };
}

const ESTACOES: Record<string, string> = { inverno: "WINTER", primavera: "SPRING", verao: "SUMMER", outono: "FALL" };

/** "Inverno 2027" → { season: "WINTER", year: 2027 } (temporadas no padrão do AniList). */
export function parseSeasonTopic(topic: string): { season: string; year: number } | null {
  const m = topic.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").match(/(inverno|primavera|verao|outono)\D*(\d{4})/);
  return m ? { season: ESTACOES[m[1]], year: Number(m[2]) } : null;
}

// ───────────── Prompt ─────────────

export function pickTitleAngle(kind: ArticleKind, rand: () => number = Math.random): string | null {
  const a = ARTICLE_KIND_INFO[kind].titleAngles;
  return a.length ? a[Math.floor(rand() * a.length) % a.length] : null;
}
export const pickTitleStructure = (rand: () => number = Math.random) => TITLE_STRUCTURES[Math.floor(rand() * TITLE_STRUCTURES.length) % TITLE_STRUCTURES.length];

export function buildUserPrompt(req: PedidoArtigo, contexto: string, angulo: string | null = pickTitleAngle(req.kind), estrutura: string | null = pickTitleStructure()): string {
  const info = ARTICLE_KIND_INFO[req.kind];
  return [
    `TIPO DE ARTIGO: ${info.label}`,
    `ASSUNTO: ${req.topic}`,
    `INSTRUÇÕES DO FORMATO: ${info.brief}`,
    angulo ? `ÂNGULO DO TÍTULO: ${angulo}. Escreva um título com essa ideia, com suas palavras (não é um molde).` : "",
    estrutura ? `ESTRUTURA DO TÍTULO: ${estrutura} (adapte se não combinar com o tema).` : "",
    req.recentTitles?.length ? `TÍTULOS RECENTES DO SITE (não repita a estrutura, o começo nem as palavras de abertura deles):\n${req.recentTitles.slice(0, 20).map((t) => `- ${t}`).join("\n")}` : "",
    req.notes ? `OBSERVAÇÕES DE QUEM PEDIU: ${req.notes}` : "",
    req.knowsTopic ? "MODO: COM OPINIÃO (deixe as marcações ✍️ para quem revisa)." : "MODO: COMUNIDADE (sem marcações ✍️; voz dos fãs; só fatos verificados).",
    "",
    contexto
      ? `CONTEXTO VERIFICADO:\n${contexto}`
      : `SEM CONTEXTO VERIFICADO: use só fatos amplamente conhecidos; ${req.knowsTopic ? "o resto vai como ✍️ [CONFERIR: …]" : "omita o que não tiver certeza"}.`,
  ]
    .filter((l) => l !== "")
    .join("\n");
}

// ───────────── Checagens ─────────────

/** Nomes que são tradução para o português (o site usa o nome oficial em inglês ou romaji). */
const PT_TRADUZIDO = [
  /\bAtaque dos Tit[ãa]s\b/i,
  /\b(Matador|Ca[çc]ador|Ca[çc]adores|Assassino) de Dem[ôo]nios\b/i,
  /\bMinha Academia de Her[óo]is\b/i,
  /\bCavaleiros do Zod[ií]aco\b/i,
  /\bFeiti[çc]aria de Jujutsu\b/i,
  /\bFam[ií]lia Espi[ãa]\b/i,
  /\bHomem[- ]Motosserra\b/i,
  /\bO Rei dos Piratas\b/i,
];
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

/** Link /animes/ID com um texto que não bate com nenhum nome oficial, ou nome traduzido conhecido. */
export function translatedNameIssues(html: string, nomes: Record<number, string[]> = {}): string[] {
  const out: string[] = [];
  for (const m of html.matchAll(/<a href="\/animes\/(\d+)"[^>]*>([\s\S]*?)<\/a>/g)) {
    const lista = nomes[Number(m[1])];
    const texto = norm(m[2].replace(/<[^>]+>/g, ""));
    if (!lista?.length || !texto) continue;
    const ok = lista.some((n) => {
      const k = norm(n);
      return k && (texto.includes(k) || (texto.length >= 4 && k.includes(texto)) || k.split(" ")[0] === texto.split(" ")[0]);
    });
    if (!ok) out.push(`O anime do link /animes/${m[1]} está como "${m[2].replace(/<[^>]+>/g, "").trim()}": use o nome oficial "${lista[0]}".`);
  }
  const plano = html.replace(/<[^>]+>/g, " ");
  for (const re of PT_TRADUZIDO) {
    const hit = plano.match(re);
    if (hit) out.push(`"${hit[0]}" é tradução do nome do anime: use o nome oficial em inglês ou romaji.`);
  }
  return out.slice(0, 6);
}

const palavras = (html: string) => html.replace(/<[^>]+>/g, " ").trim().split(/\s+/).filter(Boolean).length;

/** Problemas que obrigam a reescrever (o rascunho não serve). */
export function problemasGraves(a: EvergreenArticle, kind: ArticleKind, knowsTopic: boolean, nomes: Record<number, string[]> = {}): string[] {
  const out: string[] = [];
  const n = palavras(a.html);
  const min = kind === "glossario" ? 600 : 850;
  if (n < min) out.push(`Texto com ${n} palavras (mínimo ${min}).`);
  if ((a.html.match(/<h2[\s>]/gi) ?? []).length < 3) out.push("Use pelo menos 3 seções com <h2>.");
  if (knowsTopic && contarMarcacoes(a.html) === 0) out.push("Faltam as marcações ✍️ [ESCREVA AQUI: …] para a parte humana.");
  if (!knowsTopic && contarMarcacoes(a.html) > 0) out.push("Modo comunidade: remova todas as marcações ✍️ (use a voz dos fãs e omita o que não tiver certeza).");
  if (/<(script|style|iframe|img)\b/i.test(a.html)) out.push("HTML com tag proibida (script, style, iframe ou img).");
  if (!a.title.trim()) out.push("Falta o título.");
  return [...out, ...translatedNameIssues(a.html, nomes)];
}

/** Problemas de SEO (pedem nova tentativa, mas o melhor rascunho sai mesmo com eles). */
export function problemasSeo(a: EvergreenArticle): string[] {
  const html = a.html.replace(/<p>\s*✍️[\s\S]*?<\/p>/g, "");
  const out = checagensSeo({ title: a.title, html, excerpt: a.excerpt, focusKeyword: a.focusKeyword }).filter((c) => !c.ok).map((c) => c.label);
  const kw = a.focusKeyword.trim().toLowerCase();
  if (kw) {
    const n = html.replace(/<[^>]+>/g, " ").toLowerCase().split(kw).length - 1;
    if (n < 3) out.push(`Palavra-chave "${kw}" aparece só ${n} vez(es) no texto (use de 4 a 7).`);
    if (![...html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)].some((m) => m[1].toLowerCase().includes(kw))) out.push("Palavra-chave em pelo menos um <h2>.");
  }
  return out;
}

// ───────────── Acabamento ─────────────

/** Endereço com a palavra-chave inteira. */
export function articleSlug(title: string, focusKeyword: string): string {
  const t = makeSlug(title, 120);
  const k = makeSlug(focusKeyword, 120);
  if (!k || t.includes(k)) return t || k;
  return makeSlug(`${k} ${t}`.replace(/-/g, " "), 120);
}

/** Corta o resumo no fim de uma frase ou palavra para caber em `max` caracteres. */
export function fitExcerpt(text: string, max = 160): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const ponto = cut.lastIndexOf(". ");
  if (ponto >= 100) return cut.slice(0, ponto + 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:]$/, "")}…`;
}

/** Tira links para endereços que não estão na lista (o texto fica, o link sai): nunca publica endereço inventado. */
export function limparLinks(html: string, permitidos: Set<string>): string {
  return html.replace(/<a\b[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, (todo, href: string, texto: string) => {
    if (permitidos.has(href)) return /^https?:/.test(href) && !/rel=/.test(todo) ? todo.replace("<a ", '<a rel="noopener" target="_blank" ') : todo;
    return texto;
  });
}

const escAttr = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const card = (id: number, title: string) =>
  `<div data-anime-card="${id}" data-title="${escAttr(title)}"><a href="/animes/${id}">Sobre o anime: ${escAttr(title)}</a></div>`;
const MAX_CARDS = 8;
const texto = (h: string) => h.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

// ───────────── Imagens das seções (das matérias já publicadas) ─────────────

export type ImagemSecao = { src: string; alt: string; legenda?: string };
export type AlvoSecao = { titulo: string; animeId: number | null; pular: boolean };

/** As seções <h2> e o anime de cada uma (o linkado no título). Perguntas frequentes não ganham imagem. */
export function sectionTargets(html: string): AlvoSecao[] {
  return [...html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)].map((m) => {
    const id = m[1].match(/href="\/animes\/(\d+)"/)?.[1];
    const titulo = texto(m[1]).replace(/^\s*\d+[.)]\s*/, "");
    return { titulo, animeId: id ? Number(id) : null, pular: /perguntas frequentes|^faq\b/i.test(titulo) };
  });
}

const semQuery = (u: string) => u.replace(/[#?].*$/, "");

/**
 * Imagens já usadas numa matéria: a capa primeiro, depois as do texto (com a legenda da figura, se houver).
 * Só as nossas (/media/...) ou https; GIF, SVG e ícones ficam de fora.
 */
export function imagensDaMateria(m: { capa: string | null; html: string }): { url: string; legenda: string | null }[] {
  const out: { url: string; legenda: string | null }[] = [];
  const ok = (u: string) => (u.startsWith("/media/") || /^https:\/\//.test(u)) && !/\.(gif|svg)(\?|$)/i.test(u) && !/emoji|avatar|icon|logo/i.test(u);
  if (m.capa && ok(m.capa)) out.push({ url: m.capa, legenda: null });
  for (const f of m.html.matchAll(/<img\b[^>]*src="([^"]+)"[^>]*>(?:[\s\S]{0,40}?<figcaption>([\s\S]*?)<\/figcaption>)?/gi)) {
    if (ok(f[1])) out.push({ url: f[1], legenda: f[2] ? texto(f[2]).slice(0, 160) || null : null });
  }
  return out.filter((x, i, a) => a.findIndex((y) => semQuery(y.url) === semQuery(x.url)) === i);
}

/**
 * Uma imagem por seção, do anime da seção (ou do principal), sem repetir e sem usar as de `evitar` (a capa do artigo).
 * Seção sem imagem disponível fica sem (null).
 */
export function distribuirImagens(
  alvos: AlvoSecao[],
  banco: Map<number, { url: string; legenda: string | null }[]>,
  principal: { id: number | null; titulo: string | null },
  evitar: string[] = [],
): (ImagemSecao | null)[] {
  const usadas = new Set(evitar.filter(Boolean).map(semQuery));
  const pegar = (id: number | null) => {
    const hit = (id ? (banco.get(id) ?? []) : []).find((x) => !usadas.has(semQuery(x.url)));
    if (hit) usadas.add(semQuery(hit.url));
    return hit ?? null;
  };
  return alvos.map((a) => {
    if (a.pular) return null;
    // Seção de outro anime sem imagem dele fica sem imagem (a do anime principal enganaria o leitor).
    const hit = pegar(a.animeId ?? principal.id);
    if (!hit) return null;
    const alt = (hit.legenda || [principal.titulo && !a.animeId ? principal.titulo : null, a.titulo].filter(Boolean).join(": ")).slice(0, 140) || a.titulo;
    return { src: hit.url, alt, legenda: hit.legenda ?? undefined };
  });
}

/**
 * Mídia que a IA não escreve: trailer depois do 1º parágrafo, pôster antes do 2º <h2>, card do anime no fim de cada
 * seção que linka um anime no título, e o card do anime principal antes das perguntas frequentes (ou no fim).
 */
export function enrichArticleMedia(html: string, midia: Pick<MidiaArtigo, "mainId" | "mainTitle" | "trailer" | "poster">, imagensSecao: (ImagemSecao | null)[] = []): string {
  const usados = new Set<number>();
  const cardDe = (h: string) => {
    const m = h.match(/href="\/animes\/(\d+)"[^>]*>([^<]*)</);
    if (!m || usados.size >= MAX_CARDS) return "";
    const id = Number(m[1]);
    if (usados.has(id) || id === midia.mainId) return "";
    usados.add(id);
    return card(id, (m[2] || texto(h)).replace(/^\s*\d+[.)]\s*/, "").trim());
  };
  const partes = html.split(/(?=<h2[\s>])/i);
  const intro = /^<h2[\s>]/i.test(partes[0] ?? "") ? "" : (partes.shift() ?? "");
  let out =
    intro +
    partes
      .map((sec, i) => {
        const fim = sec.search(/<\/h2>/i);
        if (fim < 0) return sec;
        const cabeca = sec.slice(0, fim + 5);
        const resto = sec.slice(fim + 5);
        const img = imagensSecao[i];
        const fig = img ? `\n<figure><img src="${escAttr(img.src)}" alt="${escAttr(img.alt)}" loading="lazy" />${img.legenda ? `<figcaption>${escAttr(img.legenda)}</figcaption>` : ""}</figure>` : "";
        const c = cardDe(cabeca);
        return `${cabeca}${fig}${c ? `${resto.replace(/\s+$/, "")}\n${c}\n` : resto}`;
      })
      .join("");
  if (midia.trailer && !/<iframe/i.test(out)) {
    const embed = `\n<iframe src="${midia.trailer}" title="Trailer de ${escAttr(midia.mainTitle ?? "")}" allowfullscreen></iframe>\n`;
    const at = out.indexOf("</p>");
    out = at >= 0 ? out.slice(0, at + 4) + embed + out.slice(at + 4) : embed + out;
  }
  if (midia.poster && !/<img\b/i.test(out)) {
    const fig = `<figure><img src="${escAttr(midia.poster)}" alt="Pôster de ${escAttr(midia.mainTitle ?? "anime")}" loading="lazy" /><figcaption>${escAttr(midia.mainTitle ?? "")}</figcaption></figure>\n`;
    const h2 = [...out.matchAll(/<h2[\s>]/gi)];
    const at = h2[1]?.index ?? h2[0]?.index ?? -1;
    out = at >= 0 ? out.slice(0, at) + fig + out.slice(at) : `${out}\n${fig}`;
  }
  if (midia.mainId && !out.includes(`data-anime-card="${midia.mainId}"`)) {
    const c = `\n${card(midia.mainId, midia.mainTitle ?? "Ver anime")}\n`;
    const at = out.search(/<h2[^>]*>\s*Perguntas frequentes/i);
    out = at >= 0 ? out.slice(0, at) + c + out.slice(at) : out + c;
  }
  return out;
}
