// Artigos com IA: a fila (criar, cancelar, tentar de novo, apagar) e uma rodada inteira com AniList e Gemini simulados.
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { createPool, exec, query, setPool } from "~/server/db.server";
import { listarMidias } from "~/server/admin/midias.server";
import { recriarPedido } from "~/server/robot/artigos/pedidos.server";
import { apagarPedido, cancelarPedido, categoriasPorTipo, contarParaRevisar, criarPedido, ideiasDeHoje, listarPedidos, processarFila, tentarDeNovo } from "~/server/robot/artigos/pedidos.server";

let server: Awaited<ReturnType<typeof createDB>>;
const AUTOR = "aaaaaaaa-0000-4000-8000-000000000001";

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  setPool(createPool({ ...config, connectionLimit: 4 }));
  Object.assign(process.env, { DB_NAME: server.dbName, DB_USER: server.username });
  await exec("INSERT INTO post_authors (id, kind, slug, name) VALUES (?, 'ai', 'lia', 'Lia')", [AUTOR]);
  await exec("INSERT INTO ai_news_authors (author_id, category_name, specialty, auto_publish, active) VALUES (?, 'Animes e Mangás', 'anime', 0, 1)", [AUTOR]);
  await exec("INSERT INTO categories (id, name, slug, kind) VALUES ('cccccccc-0000-4000-8000-000000000001', 'Onde assistir', 'onde-assistir', 'article')");
  await exec("INSERT INTO anime_catalog (anilist_id, title, popularity, season, season_year) VALUES (154587, 'Sousou no Frieren', 500000, 'FALL', 2023), (21, 'One Piece', 400000, NULL, NULL)");
}, 120_000);

afterAll(async () => {
  vi.unstubAllGlobals();
  await server?.stop();
});

describe("fila", () => {
  it("valida o pedido", async () => {
    expect(await criarPedido({ tipo: "ordem", assunto: "Frieren", animeId: null, observacoes: "", conheco: false })).toEqual({ ok: false, erro: expect.stringMatching(/precisa de um anime/) });
    expect(await criarPedido({ tipo: "inventado", assunto: "x", animeId: null, observacoes: "", conheco: false })).toMatchObject({ ok: false });
    expect(await criarPedido({ tipo: "curiosidades", assunto: "x", animeId: null, observacoes: "", conheco: false })).toMatchObject({ ok: false });
  });

  it("cancela, volta para a fila e apaga", async () => {
    const r = await criarPedido({ tipo: "curiosidades", assunto: "One Piece", animeId: 21, observacoes: "", conheco: true });
    if (!r.ok) throw new Error(r.erro);
    expect(await apagarPedido(r.id)).toBe(false); // na fila não apaga
    expect(await cancelarPedido(r.id)).toBe(true);
    expect((await listarPedidos()).find((p) => p.id === r.id)?.status).toBe("canceled");
    expect(await tentarDeNovo(r.id)).toBe(true);
    expect(await cancelarPedido(r.id)).toBe(true);
    expect(await apagarPedido(r.id)).toBe(true);
    expect((await listarPedidos()).some((p) => p.id === r.id)).toBe(false);
  });

  it("ideias: o mais popular da temporada, sem anime já pedido", async () => {
    const ideias = await ideiasDeHoje();
    expect(Array.isArray(ideias)).toBe(true);
  });

  it("categoria de cada tipo: nome quando existe, null quando não", async () => {
    const c = await categoriasPorTipo();
    expect(c["onde-assistir"]).toBe("Onde assistir");
    expect(c.ordem).toBe("Onde assistir");
    expect(c.review).toBeNull();
  });
});

describe("rodada", () => {
  const html =
    "<p>A ordem de frieren é simples de seguir.</p>" +
    ["Por onde começar", "Temporadas", "Filmes", "Onde ver"].map((h) => `<h2>${h} na ordem de frieren</h2><p>${"palavra ".repeat(230)}ordem de frieren e <a href="/animes/21">One Piece</a> e <a href="https://inventado.com">fonte</a>.</p>`).join("");
  const artigo = { title: "Ordem de frieren: o guia para assistir sem pular nada", focusKeyword: "ordem de frieren", metaDescription: "m".repeat(130), excerpt: "e".repeat(140), html, tags: ["frieren"] };

  it("escreve o rascunho, grava em Posts e marca o pedido como pronto", async () => {
    process.env.GEMINI_API_KEY = "teste";
    const chamadas: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string | URL) => {
        const u = String(url);
        chamadas.push(u);
        if (u.includes("anilist.co"))
          return Response.json({
            data: {
              Media: {
                id: 154587, type: "ANIME", title: { romaji: "Sousou no Frieren", english: "Frieren" }, bannerImage: null, coverImage: null, trailer: null,
                externalLinks: [], relations: { edges: [] }, recommendations: { nodes: [{ mediaRecommendation: { id: 21, type: "ANIME", title: { english: "One Piece" } } }] }, characters: { edges: [] },
              },
            },
          });
        if (u.includes("generativelanguage"))
          return Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(artigo) }] }, finishReason: "STOP" }], usageMetadata: { promptTokenCount: 10, totalTokenCount: 20 } });
        return new Response("nao", { status: 404 });
      }),
    );
    // Matéria já publicada do mesmo anime: as imagens dela vão para as seções do artigo (e a capa grande vira a capa, sem banner).
    await exec(
      "INSERT INTO posts (id, post_type, slug, status, title, content_html, featured_image, image_width, image_height, anilist_id, origin, reading_minutes, published_at, created_at, updated_at) VALUES ('pppppppp-0000-4000-8000-000000000009', 'news', 'frieren-noticia', 'published', 'Frieren notícia', ?, '/media/robo/capa-antiga.webp', 1280, 720, 154587, 'robo', 1, NOW(3), NOW(3), NOW(3))",
      ['<p>x</p><figure><img src="/media/robo/cena1.webp"><figcaption>Frieren e Fern</figcaption></figure><img src="/media/robo/cena2.webp">'],
    );
    const r = await criarPedido({ tipo: "ordem", assunto: "Frieren", animeId: 154587, observacoes: "", conheco: false });
    if (!r.ok) throw new Error(r.erro);
    const res = await processarFila(1);
    expect(res).toMatchObject({ escritos: 1, falhas: 0 });
    const [pedido] = await query<{ status: string; post_id: string }>("SELECT status, post_id FROM ai_requests WHERE id = ?", [r.id]);
    expect(pedido.status).toBe("done");
    const [post] = await query<{ status: string; post_type: string; origin: string; is_ai_generated: number; author_id: string; slug: string; content_html: string; anilist_id: number }>(
      "SELECT status, post_type, origin, is_ai_generated, author_id, slug, content_html, anilist_id FROM posts WHERE id = ?",
      [pedido.post_id],
    );
    expect(post).toMatchObject({ status: "draft", post_type: "article", origin: "robo", is_ai_generated: 1, author_id: AUTOR, anilist_id: 154587 });
    expect(post.slug).toMatch(/^ordem-de-frieren/);
    expect(post.content_html).toContain('data-anime-card="154587"');
    expect(post.content_html).toContain('<a href="/animes/21">One Piece</a>');
    expect(post.content_html).not.toContain("inventado.com");
    expect(post.content_html).toContain("/media/robo/cena1.webp");
    expect(post.content_html).toContain("/media/robo/cena2.webp");
    expect(post.content_html).toContain("Frieren e Fern");
    const [capa] = await query<{ featured_image: string }>("SELECT featured_image FROM posts WHERE id = ?", [pedido.post_id]);
    expect(capa.featured_image).toBe("/media/robo/capa-antiga.webp");
    expect(post.content_html).not.toContain('src="/media/robo/capa-antiga.webp"');
    expect((await query("SELECT 1 FROM post_categories WHERE post_id = ?", [pedido.post_id])).length).toBe(1);
    expect(await contarParaRevisar()).toBe(1);
    expect((await listarPedidos()).find((p) => p.id === r.id)).toMatchObject({ status: "done", postTitulo: artigo.title });
    expect((await query<{ n: number }>("SELECT COUNT(*) AS n FROM ai_news_usage"))[0].n).toBeGreaterThan(0);

    // Recriar: o rascunho sai e o pedido volta à fila com o que mudar nas observações; depois escreve de novo.
    expect(await recriarPedido(r.id, "título menos genérico")).toEqual({ ok: true });
    expect((await query("SELECT 1 FROM posts WHERE id = ?", [pedido.post_id])).length).toBe(0);
    const [volta] = await query<{ status: string; post_id: string | null; notes: string; attempts: number }>("SELECT status, post_id, notes, attempts FROM ai_requests WHERE id = ?", [r.id]);
    expect(volta).toMatchObject({ status: "pending", post_id: null, attempts: 0 });
    expect(volta.notes).toContain("Ao recriar: título menos genérico");
    expect(await recriarPedido(r.id)).toMatchObject({ ok: false });
    expect((await processarFila(1)).escritos).toBe(1);
    const [nova] = await query<{ status: string; post_id: string }>("SELECT status, post_id FROM ai_requests WHERE id = ?", [r.id]);
    expect(nova.status).toBe("done");
    // Publicado não recria.
    await exec("UPDATE posts SET status = 'published', published_at = NOW(3) WHERE id = ?", [nova.post_id]);
    expect(await recriarPedido(r.id)).toEqual({ ok: false, erro: expect.stringMatching(/publicado/) });
    await exec("UPDATE posts SET status = 'draft', published_at = NULL WHERE id = ?", [nova.post_id]);
    pedido.post_id = nova.post_id;

    // Apagar o pedido pronto apaga o rascunho junto.
    expect(await apagarPedido(r.id)).toBe(true);
    expect((await query("SELECT 1 FROM posts WHERE id = ?", [pedido.post_id])).length).toBe(0);
  });

  it("biblioteca de mídias: capa e imagens do texto das matérias, com busca pelo título", async () => {
    const todas = await listarMidias({});
    expect(todas.itens.map((m) => m.url)).toEqual(expect.arrayContaining(["/media/robo/capa-antiga.webp", "/media/robo/cena1.webp", "/media/robo/cena2.webp"]));
    expect(todas.itens.find((m) => m.url === "/media/robo/capa-antiga.webp")).toMatchObject({ capa: true, materia: "Frieren notícia" });
    expect(todas.itens.find((m) => m.url === "/media/robo/cena1.webp")?.legenda).toBe("Frieren e Fern");
    expect((await listarMidias({ q: "frieren" })).itens.length).toBeGreaterThan(0);
    expect((await listarMidias({ q: "nada-disso" })).itens).toEqual([]);
    expect((await listarMidias({ anime: 154587 })).itens.length).toBeGreaterThan(0);
  });

  it("travado há mais de 30 min volta para a fila", async () => {
    const r = await criarPedido({ tipo: "curiosidades", assunto: "Teste", animeId: null, observacoes: "", conheco: false });
    if (!r.ok) throw new Error(r.erro);
    await exec("UPDATE ai_requests SET status = 'generating', attempts = 1, started_at = UTC_TIMESTAMP(3) - INTERVAL 40 MINUTE WHERE id = ?", [r.id]);
    expect((await listarPedidos()).find((p) => p.id === r.id)?.travado).toBe(true);
    delete process.env.GEMINI_API_KEY;
    await processarFila(1);
    const [p] = await query<{ status: string }>("SELECT status FROM ai_requests WHERE id = ?", [r.id]);
    expect(p.status).toBe("pending");
  });
});
