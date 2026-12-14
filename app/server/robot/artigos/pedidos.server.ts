// Fila de "Artigos com IA" (tabela ai_requests, migration 022): o admin pede no painel, a tarefa `pedidos-ia` escreve o
// rascunho (AniList + Gemini) e grava em Posts como rascunho do robô. Docs: docs/plano-telas-painel.md, tela 5.
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { ARTICLE_KIND_INFO, ARTICLE_KINDS, TRAVADO_MIN, isArticleKind, type ArticleKind, type StatusPedido } from "~/lib/artigos-ia";
import { SEASON_PT, currentSeason } from "~/lib/anime";
import { gql } from "../../anime/anilist.server";
import { clearCache } from "../../cache.server";
import { trackRun } from "../../cron/runner.server";
import { readingMinutes, sanitizePostHtml } from "../../content/sanitize.server";
import { exec, hasDatabase, iso, query, sqlDate, tx } from "../../db.server";
import { activeAuthors, getConfig, modelCallsLast24h, recordUsage } from "../config.server";
import { parseGeminiJson } from "../contract";
import { generateWithGemini } from "../gemini.server";
import { localizeImages } from "../media.server";
import { ModelChain, newsModelChain } from "../model-chain";
import { pickAuthor } from "../publish.server";
import { autoFixArticle } from "../quality";
import { makeSlug } from "../text";
import {
  EVERGREEN_JSON_SCHEMA, articleSlug, buildUserPrompt, distribuirImagens, enrichArticleMedia, imagensDaMateria, sectionTargets, evergreenSystem, fitExcerpt, limparLinks, montarContexto, parseSeasonTopic, problemasGraves, problemasSeo,
  type AniMediaCompleta, type EvergreenArticle, type MateriaParaLinkar,
} from "./artigo";

const MAX_TENTATIVAS_PEDIDO = 3;
const MAX_VERSOES_TEXTO = 3;
/** Sobra mínima de chamadas do dia por modelo: o robô de notícias tem prioridade (pergunta 7 do plano). */
const RESERVA_NOTICIAS = 10;
/** Tempo de uma rodada: depois disso não pega pedido novo (a trava da tarefa é de 15 min). */
const ORCAMENTO_MS = 8 * 60_000;

// ───────────── Leitura para a tela ─────────────

export type Pedido = {
  id: number;
  tipo: ArticleKind;
  assunto: string;
  animeId: number | null;
  animeTitulo: string | null;
  observacoes: string | null;
  conheco: boolean;
  status: StatusPedido;
  travado: boolean;
  tentativas: number;
  erro: string | null;
  postId: string | null;
  postTitulo: string | null;
  criadoEm: string;
  comecouEm: string | null;
};

/** Pedidos em andamento e rascunhos ainda não publicados (os publicados saem daqui). */
export async function listarPedidos(): Promise<Pedido[]> {
  const rows = await query<{
    id: number; subkind: string; topic: string; anilist_id: number | null; anime: string | null; notes: string | null; knows_topic: number; status: StatusPedido; attempts: number;
    error: string | null; post_id: string | null; post_title: string | null; created_at: string; started_at: string | null; travado: number;
  }>(
    `SELECT r.id, r.subkind, r.topic, r.anilist_id, a.title AS anime, r.notes, r.knows_topic, r.status, r.attempts, r.error, r.post_id, p.title AS post_title, r.created_at, r.started_at,
            (r.status = 'generating' AND r.started_at < UTC_TIMESTAMP(3) - INTERVAL ${TRAVADO_MIN} MINUTE) AS travado
       FROM ai_requests r
       LEFT JOIN anime_catalog a ON a.anilist_id = r.anilist_id
       LEFT JOIN posts p ON p.id = r.post_id
      WHERE r.kind = 'artigo' AND (r.status <> 'done' OR p.status = 'draft') AND (r.status <> 'canceled' OR r.updated_at > UTC_TIMESTAMP(3) - INTERVAL 7 DAY)
      ORDER BY FIELD(r.status, 'generating', 'pending', 'done', 'failed', 'canceled'), r.created_at DESC
      LIMIT 60`,
  );
  return rows.filter((r) => isArticleKind(r.subkind)).map((r) => ({
    id: Number(r.id),
    tipo: r.subkind as ArticleKind,
    assunto: r.topic,
    animeId: r.anilist_id,
    animeTitulo: r.anime,
    observacoes: r.notes,
    conheco: !!r.knows_topic,
    status: r.status,
    travado: !!Number(r.travado),
    tentativas: Number(r.attempts),
    erro: r.error,
    postId: r.post_id,
    postTitulo: r.post_title,
    criadoEm: iso(r.created_at)!,
    comecouEm: iso(r.started_at) ?? null,
  }));
}

export const contarParaRevisar = async () =>
  Number((await query<{ n: number }>("SELECT COUNT(*) AS n FROM ai_requests r JOIN posts p ON p.id = r.post_id WHERE r.kind = 'artigo' AND r.status = 'done' AND p.status = 'draft'"))[0]?.n ?? 0);

// ───────────── Ações da tela ─────────────

const Novo = z.object({
  tipo: z.enum(ARTICLE_KINDS as unknown as [string, ...string[]]),
  assunto: z.string().trim().min(2, "Escreva o assunto (2 letras ou mais).").max(200, "O assunto passou de 200 caracteres."),
  animeId: z.coerce.number().int().positive().nullable(),
  observacoes: z.string().trim().max(1000, "As observações passaram de 1000 caracteres."),
  conheco: z.boolean(),
});

export async function criarPedido(bruto: unknown): Promise<{ ok: true; id: number } | { ok: false; erro: string }> {
  const p = Novo.safeParse(bruto);
  if (!p.success) return { ok: false, erro: p.error.issues[0]?.message ?? "Confira os campos." };
  const e = p.data;
  if (ARTICLE_KIND_INFO[e.tipo as ArticleKind].needsAnime && !e.animeId) return { ok: false, erro: "Esse tipo precisa de um anime. Escolha na busca." };
  const { insertId } = await exec("INSERT INTO ai_requests (kind, subkind, topic, anilist_id, notes, knows_topic) VALUES ('artigo', ?, ?, ?, ?, ?)", [
    e.tipo, e.assunto, e.animeId, e.observacoes || null, e.conheco ? 1 : 0,
  ]);
  return { ok: true, id: Number(insertId) };
}

/** Cancelar: na fila sai na hora; escrevendo, o gerador confere antes de gravar e descarta o texto. */
export const cancelarPedido = async (id: number) => (await exec("UPDATE ai_requests SET status = 'canceled' WHERE id = ? AND kind = 'artigo' AND status IN ('pending', 'generating')", [id])).affected > 0;

/** Tentar de novo: falhou, cancelado ou travado volta para a fila do zero. */
export const tentarDeNovo = async (id: number) =>
  (
    await exec(
      `UPDATE ai_requests SET status = 'pending', attempts = 0, error = NULL, started_at = NULL
        WHERE id = ? AND kind = 'artigo' AND (status IN ('failed', 'canceled') OR (status = 'generating' AND started_at < UTC_TIMESTAMP(3) - INTERVAL ${TRAVADO_MIN} MINUTE))`,
      [id],
    )
  ).affected > 0;

type Conn = Parameters<Parameters<typeof tx>[0]>[0];

/** Apaga o rascunho do pedido se ele ainda não foi publicado (agendado ou publicado nunca é apagado). */
async function apagarRascunho(conn: Conn, postId: string): Promise<"apagado" | "publicado" | "sumiu"> {
  const [[p]] = (await conn.query("SELECT status FROM posts WHERE id = ? FOR UPDATE", [postId])) as unknown as [{ status: string }[]];
  if (!p) return "sumiu";
  if (p.status !== "draft") return "publicado";
  await conn.query("DELETE FROM post_categories WHERE post_id = ?", [postId]);
  await conn.query("DELETE FROM post_tags WHERE post_id = ?", [postId]);
  await conn.query("DELETE FROM post_revisions WHERE post_id = ?", [postId]);
  await conn.query("DELETE FROM posts WHERE id = ? AND status = 'draft'", [postId]);
  return "apagado";
}

/** Apagar: tira o pedido da lista; se o rascunho ainda não foi publicado, apaga o rascunho junto. */
export async function apagarPedido(id: number): Promise<boolean> {
  return tx(async (conn) => {
    const [rows] = (await conn.query("SELECT status, post_id FROM ai_requests WHERE id = ? AND kind = 'artigo' FOR UPDATE", [id])) as unknown as [{ status: string; post_id: string | null }[]];
    const r = rows[0];
    if (!r || r.status === "generating" || r.status === "pending") return false;
    if (r.post_id) await apagarRascunho(conn, r.post_id);
    await conn.query("DELETE FROM ai_requests WHERE id = ?", [id]);
    return true;
  });
}

/**
 * Recriar: o rascunho pronto (ainda não publicado) é apagado e o pedido volta à fila com os mesmos dados, para o robô escrever de
 * novo. `mudar` (opcional) entra nas observações como o que mudar desta vez. Edições feitas no rascunho se perdem.
 */
export async function recriarPedido(id: number, mudar = ""): Promise<{ ok: true } | { ok: false; erro: string }> {
  const extra = mudar.trim().slice(0, 500);
  return tx(async (conn) => {
    const [rows] = (await conn.query("SELECT status, post_id, notes FROM ai_requests WHERE id = ? AND kind = 'artigo' FOR UPDATE", [id])) as unknown as [{ status: string; post_id: string | null; notes: string | null }[]];
    const r = rows[0];
    if (!r || r.status !== "done") return { ok: false as const, erro: "Só dá para recriar um rascunho pronto." };
    if (r.post_id && (await apagarRascunho(conn, r.post_id)) === "publicado") return { ok: false as const, erro: "Esse artigo já foi publicado ou agendado; não dá para recriar." };
    const base = (r.notes ?? "").replace(/\n?Ao recriar: [\s\S]*$/, "").trim();
    const notas = extra ? [base, `Ao recriar: ${extra}`].filter(Boolean).join("\n").slice(0, 1000) : r.notes;
    await conn.query("UPDATE ai_requests SET status = 'pending', attempts = 0, error = NULL, post_id = NULL, started_at = NULL, notes = ?, created_at = UTC_TIMESTAMP(3) WHERE id = ?", [notas, id]);
    return { ok: true as const };
  });
}

/** "Gerar agora": processa até 2 pedidos fora do horário, em segundo plano (o resultado aparece na lista). */
export async function gerarAgora(): Promise<{ ok: true; n: number } | { ok: false; erro: string }> {
  if (!process.env.GEMINI_API_KEY) return { ok: false, erro: "Falta a chave do Gemini no servidor (GEMINI_API_KEY)." };
  const [r] = await query<{ pend: number; esc: number }>(
    `SELECT SUM(status = 'pending') AS pend, SUM(status = 'generating' AND started_at >= UTC_TIMESTAMP(3) - INTERVAL ${TRAVADO_MIN} MINUTE) AS esc FROM ai_requests WHERE kind = 'artigo'`,
  );
  if (Number(r?.esc ?? 0) > 0) return { ok: false, erro: "Já tem um artigo sendo escrito. Espere terminar." };
  const n = Number(r?.pend ?? 0);
  if (!n) return { ok: false, erro: "Não há pedido na fila." };
  trackRun("pedidos-ia-painel", () => processarFila()).catch((e) => console.error("[artigos-ia] rodada do painel falhou:", e));
  return { ok: true, n: Math.min(n, 2) };
}

/** Nome da categoria de cada tipo (pelo slug em ARTICLE_KIND_INFO); null = a categoria ainda não existe no site. */
export async function categoriasPorTipo(): Promise<Record<ArticleKind, string | null>> {
  const slugs = [...new Set(ARTICLE_KINDS.map((k) => ARTICLE_KIND_INFO[k].categorySlug))];
  const rows = await query<{ slug: string; name: string }>(`SELECT slug, name FROM categories WHERE slug IN (${slugs.map(() => "?").join(",")})`, slugs);
  const nomes = new Map(rows.map((r) => [r.slug, r.name]));
  return Object.fromEntries(ARTICLE_KINDS.map((k) => [k, nomes.get(ARTICLE_KIND_INFO[k].categorySlug) ?? null])) as Record<ArticleKind, string | null>;
}

// ───────────── Ideias de hoje ─────────────

export type Ideia = { tipo: ArticleKind; assunto: string; animeId: number; animeTitulo: string; porque: string; recomendada: boolean };
const TIPOS_IDEIA: ArticleKind[] = ["ordem", "parecidos", "onde-assistir", "nova-temporada", "curiosidades", "personagem", "review"];

/**
 * Só com dado nosso: animes mais vistos nos últimos 7 dias (páginas de anime e matérias com anime) e os mais populares da
 * temporada, sem pedido do mesmo anime nos últimos 30 dias. `lote` troca o grupo ("Outras ideias").
 */
export async function ideiasDeHoje(lote = 0): Promise<Ideia[]> {
  const vistos = await query<{ id: number; v: number }>(
    `SELECT id, SUM(v) AS v FROM (
       SELECT CAST(SUBSTRING_INDEX(path, '/', -1) AS UNSIGNED) AS id, SUM(views) AS v FROM visit_pages
        WHERE kind = 'anime' AND day >= CURDATE() - INTERVAL 7 DAY GROUP BY path
       UNION ALL
       SELECT p.anilist_id AS id, SUM(vp.views) AS v FROM visit_pages vp JOIN posts p ON vp.path IN (CONCAT('/noticias/', p.slug), CONCAT('/artigos/', p.slug))
        WHERE vp.kind = 'materia' AND vp.day >= CURDATE() - INTERVAL 7 DAY AND p.anilist_id IS NOT NULL GROUP BY p.anilist_id
     ) x WHERE id > 0 GROUP BY id ORDER BY v DESC LIMIT 30`,
  ).catch(() => []);
  const { season, year } = currentSeason();
  const temporada = await query<{ id: number }>("SELECT anilist_id AS id FROM anime_catalog WHERE season = ? AND season_year = ? AND is_adult = 0 ORDER BY popularity DESC LIMIT 10", [season, year]);
  const ja = new Set((await query<{ id: number }>("SELECT DISTINCT anilist_id AS id FROM ai_requests WHERE anilist_id IS NOT NULL AND created_at >= UTC_TIMESTAMP(3) - INTERVAL 30 DAY")).map((r) => Number(r.id)));
  const fila: { id: number; porque: string }[] = [];
  vistos.forEach((r, i) => fila.push({ id: Number(r.id), porque: `${i + 1}º anime mais visto da semana no site (${Number(r.v)} visitas)` }));
  temporada.forEach((r, i) => fila.push({ id: Number(r.id), porque: `${i + 1}º mais popular da temporada (${SEASON_PT[season]} ${year})` }));
  const unicos = fila.filter((x, i, a) => !ja.has(x.id) && a.findIndex((y) => y.id === x.id) === i);
  if (!unicos.length) return [];
  const ids = unicos.map((x) => x.id);
  const nomes = new Map((await query<{ id: number; title: string }>(`SELECT anilist_id AS id, title FROM anime_catalog WHERE anilist_id IN (${ids.map(() => "?").join(",")})`, ids)).map((r) => [Number(r.id), r.title]));
  const validos = unicos.filter((x) => nomes.has(x.id));
  const inicio = (lote * 6) % Math.max(validos.length, 1);
  return [...validos.slice(inicio), ...validos.slice(0, inicio)].slice(0, 6).map((x, i) => {
    const tipo = TIPOS_IDEIA[(x.id + lote) % TIPOS_IDEIA.length];
    const titulo = nomes.get(x.id)!;
    return { tipo, assunto: titulo, animeId: x.id, animeTitulo: titulo, porque: x.porque, recomendada: i === 0 };
  });
}

// ───────────── Rodada (tarefa pedidos-ia) ─────────────

const MEDIA_QUERY = `query ($id: Int) {
  Media(id: $id, type: ANIME) {
    id type title { romaji english native } description(asHtml: false) format status episodes duration source
    season seasonYear startDate { year month day } endDate { year month day } genres averageScore popularity
    studios(isMain: true) { nodes { name } } coverImage { extraLarge large } bannerImage trailer { id site } siteUrl
    externalLinks { site url type }
    relations { edges { relationType node { id type format status episodes title { romaji english } startDate { year month } } } }
    recommendations(sort: RATING_DESC, perPage: 10) { nodes { mediaRecommendation { id type title { romaji english } format episodes genres seasonYear externalLinks { site type } } } }
    characters(sort: [ROLE, FAVOURITES_DESC], perPage: 10) { edges { role node { name { full } } } }
  }
}`;

const SEASON_QUERY = `query ($season: MediaSeason, $year: Int) {
  Page(perPage: 30) { media(type: ANIME, isAdult: false, season: $season, seasonYear: $year, sort: POPULARITY_DESC) {
    id title { romaji english } format episodes startDate { year month day } description(asHtml: false) bannerImage coverImage { extraLarge }
    studios(isMain: true) { nodes { name } } externalLinks { site type } relations { edges { relationType } }
  } }
}`;

type Linha = { id: number; subkind: string; topic: string; anilist_id: number | null; notes: string | null; knows_topic: number; attempts: number };

/** Pedidos escrevendo há mais de 30 min voltam à fila (ou falham, se já usaram as 3 tentativas). */
async function soltarTravados() {
  await exec(
    `UPDATE ai_requests SET status = IF(attempts >= ${MAX_TENTATIVAS_PEDIDO}, 'failed', 'pending'), error = 'Ficou travado escrevendo (o servidor reiniciou?).'
      WHERE kind = 'artigo' AND status = 'generating' AND started_at < UTC_TIMESTAMP(3) - INTERVAL ${TRAVADO_MIN} MINUTE`,
  );
}

async function pegarProximo(): Promise<Linha | null> {
  for (let i = 0; i < 3; i++) {
    const [r] = await query<Linha>("SELECT id, subkind, topic, anilist_id, notes, knows_topic, attempts FROM ai_requests WHERE kind = 'artigo' AND status = 'pending' ORDER BY created_at LIMIT 1");
    if (!r) return null;
    const { affected } = await exec("UPDATE ai_requests SET status = 'generating', attempts = attempts + 1, started_at = UTC_TIMESTAMP(3), error = NULL WHERE id = ? AND status = 'pending'", [r.id]);
    if (affected) return r;
  }
  return null;
}

async function falhar(id: number, tentativas: number, msg: string, definitivo = false) {
  const status = definitivo || tentativas >= MAX_TENTATIVAS_PEDIDO ? "failed" : "pending";
  await exec("UPDATE ai_requests SET status = ?, error = ? WHERE id = ? AND status = 'generating'", [status, msg.slice(0, 500), id]);
}

const urlDe = (tipo: string, slug: string) => `/${tipo === "article" ? "artigos" : "noticias"}/${slug}`;

/** Autor de quem revisa ("com opinião"): o mesmo do último post feito no painel por uma pessoa; sem ele, fica sem autor (escolhe no editor). */
async function autorDoDono(): Promise<string | null> {
  const [r] = await query<{ author_id: string }>(
    "SELECT p.author_id FROM posts p JOIN post_authors a ON a.id = p.author_id AND a.kind = 'user' WHERE p.origin = 'painel' ORDER BY p.created_at DESC LIMIT 1",
  );
  return r?.author_id ?? null;
}

async function escrever(req: Linha, chain: ModelChain, log: (m: string) => void, prazo: number) {
  const kind = req.subkind as ArticleKind;
  const knows = !!req.knows_topic;
  const anime = req.anilist_id ? ((await gql<{ Media: AniMediaCompleta | null }>(MEDIA_QUERY, { id: req.anilist_id }).catch(() => null))?.Media ?? null) : null;
  if (ARTICLE_KIND_INFO[kind].needsAnime && !anime) throw new Error("Não consegui os dados do anime no AniList. Tente de novo mais tarde.");
  const est = kind === "temporada" || !anime ? parseSeasonTopic(req.topic) : null;
  const lista = est ? ((await gql<{ Page: { media: AniMediaCompleta[] } }>(SEASON_QUERY, est).catch(() => null))?.Page.media ?? []) : [];
  const materias = await query<{ title: string; slug: string; post_type: string }>(
    `(SELECT title, slug, post_type FROM posts WHERE status = 'published' AND sponsor_order_id IS NULL AND anilist_id = ? ORDER BY published_at DESC LIMIT 8)
     UNION (SELECT title, slug, post_type FROM posts WHERE status = 'published' AND sponsor_order_id IS NULL AND post_type = 'article' ORDER BY published_at DESC LIMIT 4)`,
    [req.anilist_id ?? -1],
  );
  const recentes = await query<{ title: string }>("SELECT title FROM posts WHERE post_type = 'article' AND sponsor_order_id IS NULL ORDER BY created_at DESC LIMIT 20");
  const { contexto, midia } = montarContexto({
    anime,
    temporada: est ? { rotulo: `${SEASON_PT[est.season] ?? est.season} ${est.year}`, lista } : null,
    materias: materias.map((m): MateriaParaLinkar => ({ titulo: m.title, url: urlDe(m.post_type, m.slug) })),
  });
  const user = buildUserPrompt({ kind, topic: req.topic, notes: req.notes, knowsTopic: knows, recentTitles: recentes.map((r) => r.title) }, contexto);

  let melhor: { a: EvergreenArticle; seo: string[] } | null = null;
  let retorno: string[] = [];
  for (let v = 0; v < MAX_VERSOES_TEXTO && !(melhor && melhor.seo.length === 0); v++) {
    if (v > 0 && Date.now() > prazo) {
      log("Sem tempo para outra versão: fica a melhor até aqui.");
      break;
    }
    const prompt = v === 0 ? user : `${user}\n\nA versão anterior não passou. Corrija tudo isto e reescreva o artigo inteiro:\n${retorno.map((x) => `- ${x}`).join("\n")}`;
    const res = await chain.generate({ system: evergreenSystem(knows), user: prompt });
    const bruto = parseGeminiJson(res.text) as Partial<EvergreenArticle>;
    const a0: EvergreenArticle = {
      title: String(bruto.title ?? "").trim(),
      focusKeyword: String(bruto.focusKeyword ?? "").trim().toLowerCase(),
      metaDescription: String(bruto.metaDescription ?? "").trim(),
      excerpt: fitExcerpt(String(bruto.excerpt ?? "")),
      html: String(bruto.html ?? ""),
      tags: Array.isArray(bruto.tags) ? bruto.tags.map(String).slice(0, 8) : [],
    };
    const a = autoFixArticle(a0).article;
    const graves = problemasGraves(a, kind, knows, midia.nomes);
    if (graves.length) {
      log(`Versão ${v + 1} (${res.model}): ${graves.join(" ")}`);
      retorno = graves;
      continue;
    }
    const seo = problemasSeo(a);
    log(`Versão ${v + 1} (${res.model}): ${seo.length ? `SEO a melhorar: ${seo.join("; ")}` : "passou em tudo"}.`);
    if (!melhor || seo.length < melhor.seo.length) melhor = { a, seo };
    retorno = seo;
  }
  if (!melhor) throw new Error(`O texto não passou nas checagens: ${retorno.join(" ")}`);
  return { artigo: melhor.a, midia, anime };
}

/**
 * Uma imagem para cada seção, tirada das notícias e artigos já publicados do mesmo anime (a capa e as imagens do texto),
 * dos mais novos para os mais antigos. Nunca repete e nunca usa a capa do próprio artigo.
 */
async function imagensDasSecoes(html: string, midia: ReturnType<typeof montarContexto>["midia"], evitar: string[]) {
  const alvos = sectionTargets(html);
  const ids = [...new Set([midia.mainId, ...alvos.map((a) => a.animeId)].filter((x): x is number => !!x))].slice(0, 30);
  const banco = new Map<number, { url: string; legenda: string | null }[]>();
  if (ids.length) {
    const rows = await query<{ anilist_id: number; featured_image: string | null; content_html: string }>(
      `SELECT anilist_id, featured_image, content_html FROM posts WHERE status = 'published' AND sponsor_order_id IS NULL AND anilist_id IN (${ids.map(() => "?").join(",")}) ORDER BY published_at DESC LIMIT 200`,
      ids,
    );
    for (const r of rows) {
      const id = Number(r.anilist_id);
      banco.set(id, [...(banco.get(id) ?? []), ...imagensDaMateria({ capa: r.featured_image, html: r.content_html ?? "" })]);
    }
  }
  return distribuirImagens(alvos, banco, { id: midia.mainId, titulo: midia.mainTitle }, evitar);
}

async function gravarRascunho(req: Linha, artigo: EvergreenArticle, midia: ReturnType<typeof montarContexto>["midia"], log: (m: string) => void): Promise<string | null> {
  // Cancelado enquanto escrevia: descarta o texto.
  const [st] = await query<{ status: string }>("SELECT status FROM ai_requests WHERE id = ?", [req.id]);
  if (st?.status !== "generating") {
    log("Pedido cancelado enquanto escrevia: texto descartado.");
    return null;
  }
  const kind = req.subkind as ArticleKind;
  let capa: { url: string; width: number; height: number; source: string } | null = null;
  for (const src of midia.capas.slice(0, 3)) {
    const local = (await localizeImages([src], log)).get(src);
    if (local) {
      capa = { ...local, source: src };
      break;
    }
  }
  // Sem banner no AniList: a capa (grande) de uma matéria já publicada do anime, a mais nova.
  if (!capa && req.anilist_id) {
    const [r] = await query<{ featured_image: string; image_width: number; image_height: number }>(
      "SELECT featured_image, image_width, image_height FROM posts WHERE status = 'published' AND sponsor_order_id IS NULL AND anilist_id = ? AND featured_image LIKE '/media/%' AND image_width >= 1200 ORDER BY published_at DESC LIMIT 1",
      [req.anilist_id],
    );
    if (r) capa = { url: r.featured_image, width: Number(r.image_width), height: Number(r.image_height), source: r.featured_image };
  }
  const imagens = await imagensDasSecoes(artigo.html, midia, [capa?.url, capa?.source].filter((u): u is string => !!u));
  log(`Imagens nas seções: ${imagens.filter(Boolean).length} de ${imagens.filter((_, i) => !sectionTargets(artigo.html)[i]?.pular).length} (das matérias já publicadas).`);
  const html = sanitizePostHtml(limparLinks(enrichArticleMedia(artigo.html, { ...midia, poster: capa?.source === midia.poster ? null : midia.poster }, imagens), midia.links));
  const autorId = req.knows_topic ? await autorDoDono() : ((await pickAuthor(await activeAuthors(), artigo))?.id ?? null);
  const [cat] = await query<{ id: string }>("SELECT id FROM categories WHERE slug = ? LIMIT 1", [ARTICLE_KIND_INFO[kind].categorySlug]);
  const base = articleSlug(artigo.title, artigo.focusKeyword) || `artigo-${Date.now().toString(36)}`;
  let slug = base;
  for (let i = 0; i < 5 && (await query("SELECT 1 FROM posts WHERE slug = ? LIMIT 1", [slug])).length; i++) slug = `${base}-${Date.now().toString(36).slice(-4)}${i}`;
  const id = randomUUID();
  const agora = sqlDate(new Date());
  await tx(async (conn) => {
    await conn.query(
      `INSERT INTO posts (id, post_type, slug, status, title, excerpt, content_html, featured_image, image_width, image_height, author_id, is_ai_generated, origin, source_url,
         anilist_id, focus_keyword, reading_minutes, published_at, created_at, updated_at)
       VALUES (?, 'article', ?, 'draft', ?, ?, ?, ?, ?, ?, ?, 1, 'robo', ?, ?, ?, ?, NULL, ?, ?)`,
      [id, slug, artigo.title.slice(0, 300), artigo.excerpt, html, capa?.url ?? null, capa?.width ?? null, capa?.height ?? null, autorId, capa?.source.slice(0, 600) ?? null, req.anilist_id, artigo.focusKeyword.slice(0, 200), readingMinutes(html), agora, agora],
    );
    if (cat) await conn.query("INSERT INTO post_categories (post_id, category_id) VALUES (?, ?)", [id, cat.id]);
    const tagIds = new Set<string>();
    for (const nome of [artigo.focusKeyword, ...artigo.tags].slice(0, 8)) {
      const tslug = makeSlug(nome, 60);
      if (!tslug) continue;
      const [[achada]] = (await conn.query("SELECT id FROM tags WHERE slug = ? LIMIT 1", [tslug])) as unknown as [{ id: string }[]];
      let tagId = achada?.id;
      if (!tagId) {
        tagId = randomUUID();
        await conn.query("INSERT INTO tags (id, name, slug) VALUES (?, ?, ?)", [tagId, nome.trim().slice(0, 160), tslug]);
      }
      tagIds.add(tagId);
    }
    for (const t of tagIds) await conn.query("INSERT IGNORE INTO post_tags (post_id, tag_id) VALUES (?, ?)", [id, t]);
    await conn.query("UPDATE ai_requests SET status = 'done', post_id = ?, error = NULL WHERE id = ? AND status = 'generating'", [id, req.id]);
  });
  clearCache();
  return id;
}

/** A tarefa: até `max` pedidos da fila, respeitando a cota do Gemini (sobra de 10 chamadas para as notícias). */
export async function processarFila(max = 2): Promise<{ escritos: number; falhas: number; motivo?: string; log: string[] }> {
  const linhas: string[] = [];
  const log = (m: string) => {
    linhas.push(m.slice(0, 300));
    console.log(`[artigos-ia] ${m.slice(0, 300)}`);
  };
  if (!hasDatabase()) return { escritos: 0, falhas: 0, motivo: "sem banco", log: linhas };
  await soltarTravados();
  if (!process.env.GEMINI_API_KEY) return { escritos: 0, falhas: 0, motivo: "sem GEMINI_API_KEY", log: linhas };
  const cfg = await getConfig();
  const chain = new ModelChain(newsModelChain(cfg.modelo), {
    canUse: async (m) => (await modelCallsLast24h(m)) < cfg.chamadasDiaPorModelo - RESERVA_NOTICIAS,
    record: (u) => recordUsage({ runId: null, candidateId: null, ...u }),
    generate: (o) => generateWithGemini({ ...o, jsonSchema: EVERGREEN_JSON_SCHEMA }),
    log,
  });
  const inicio = Date.now();
  let escritos = 0;
  let falhas = 0;
  for (let i = 0; i < max; i++) {
    if (Date.now() - inicio > ORCAMENTO_MS / 2 && i > 0) break;
    if (chain.exhausted()) return { escritos, falhas, motivo: "cota do Gemini", log: linhas };
    const req = await pegarProximo();
    if (!req) break;
    log(`Pedido ${req.id} (${req.subkind}): "${req.topic}", tentativa ${Number(req.attempts) + 1}.`);
    try {
      const { artigo, midia } = await escrever(req, chain, log, inicio + ORCAMENTO_MS);
      const postId = await gravarRascunho(req, artigo, midia, log);
      if (postId) {
        escritos++;
        log(`Rascunho pronto: ${artigo.title}`);
      }
    } catch (e) {
      falhas++;
      const msg = e instanceof Error ? e.message : String(e);
      log(`Pedido ${req.id} falhou: ${msg}`);
      // Cota esgotada não gasta tentativa: volta para a fila.
      if (/429|cota|sem cota/i.test(msg)) {
        await exec("UPDATE ai_requests SET status = 'pending', attempts = GREATEST(attempts - 1, 0), error = ? WHERE id = ? AND status = 'generating'", [msg.slice(0, 500), req.id]);
        return { escritos, falhas, motivo: "cota do Gemini", log: linhas };
      }
      await falhar(req.id, Number(req.attempts) + 1, msg);
    }
  }
  return { escritos, falhas, log: linhas.slice(-20) };
}
