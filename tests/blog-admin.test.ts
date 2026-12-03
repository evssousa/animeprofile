// Moderação do blog (MySQL descartável): esconder, reexibir, voltar para rascunho, destacar, tornar artigo, apagar e as abas do painel.
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { createPool, exec, query, setPool } from "~/server/db.server";
import { publicar, salvar } from "~/server/blog/autoria.server";
import { getBlogPost, listBlogPosts } from "~/server/blog/blog.server";
import { apagarComoEquipe, destacar, esconder, historicoModeracao, listarBlogAdmin, numerosBlogAdmin, promoverAArtigo, reexibir, voltarRascunho } from "~/server/admin/blog-admin.server";

let server: Awaited<ReturnType<typeof createDB>>;
const env = { ...process.env };
const ANA = "aaaaaaaa-0000-4000-8000-0000000000a1";
const palavras = (n: number) => Array.from({ length: n }, (_, i) => `palavra${i}`).join(" ");
const dados = (titulo: string) => ({ titulo, html: `<h2>Meio</h2><p>${palavras(170)}</p>`, categoria: "analise", tags: ["x1"], resumo: "Resumo" });
const t0 = new Date("2026-12-02T12:00:00Z");
const ids: string[] = [];

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  setPool(createPool({ ...config, connectionLimit: 4 }));
  Object.assign(process.env, { DB_NAME: server.dbName, DB_USER: server.username });
  await exec("INSERT INTO users (id, email) VALUES (?, 'ana@x.com')", [ANA]);
  await exec("INSERT INTO profiles (id, username, display_name) VALUES (?, 'ana', 'Ana')", [ANA]);
  for (const [i, titulo] of ["Primeiro post de moderação", "Segundo post de moderação", "Terceiro post de moderação"].entries()) {
    const s = await salvar(ANA, dados(titulo), null, new Date(t0.getTime() + i * 60000));
    if (!s.ok) throw new Error("salvar");
    const p = await publicar(ANA, s.id, s.version, new Date(t0.getTime() + i * 60000));
    if (!p.ok) throw new Error("publicar");
    ids.push(s.id);
  }
});

afterAll(async () => {
  process.env = env;
  setPool(undefined);
  await server?.stop();
});

describe("moderação do blog", () => {
  it("esconder exige motivo, some do site e aparece na aba Escondidos; reexibir volta", async () => {
    expect(await esconder(ids[0], "  ", "admin")).toMatchObject({ ok: false });
    expect(await esconder(ids[0], "Propaganda", "admin")).toEqual({ ok: true });
    expect((await listBlogPosts()).total).toBe(2);
    expect(await getBlogPost("primeiro-post-de-moderacao")).toBeNull();
    expect((await listarBlogAdmin({ aba: "escondidos" }))[0]).toMatchObject({ id: ids[0], hiddenReason: "Propaganda" });
    expect((await numerosBlogAdmin()).escondidos).toBe(1);
    expect(await reexibir(ids[0], "admin")).toEqual({ ok: true });
    expect(await reexibir(ids[0], "admin")).toMatchObject({ ok: false });
    expect((await listBlogPosts()).total).toBe(3);
  });

  it("destaque é de um post só e some se o post for escondido", async () => {
    expect(await destacar(ids[0], true, "admin")).toEqual({ ok: true });
    expect(await destacar(ids[1], true, "admin")).toEqual({ ok: true });
    const lista = await listarBlogAdmin({ aba: "publicados" });
    expect(lista.filter((p) => p.featuredAt).map((p) => p.id)).toEqual([ids[1]]);
    await esconder(ids[1], "Teste", "admin");
    expect((await listarBlogAdmin({ aba: "escondidos" }))[0].featuredAt).toBeNull();
    await reexibir(ids[1], "admin");
  });

  it("voltar para rascunho tira do site e vai para a aba Rascunhos", async () => {
    expect(await voltarRascunho(ids[2], "Revisar o texto", "admin")).toEqual({ ok: true });
    expect(await getBlogPost("terceiro-post-de-moderacao")).toBeNull();
    expect((await listarBlogAdmin({ aba: "rascunhos" })).map((p) => p.id)).toEqual([ids[2]]);
    expect(await voltarRascunho(ids[2], "", "admin")).toMatchObject({ ok: false });
  });

  it("tornar artigo cria um rascunho em posts e marca o post (não vai ao ar sozinho)", async () => {
    const r = await promoverAArtigo(ids[0], "admin");
    expect(r).toMatchObject({ ok: true });
    if (!r.ok) return;
    const [a] = await query<{ status: string; post_type: string; title: string; author_id: string }>("SELECT status, post_type, title, author_id FROM posts WHERE id = ?", [r.artigoId]);
    expect(a).toMatchObject({ status: "draft", post_type: "article", title: "Primeiro post de moderação", author_id: ANA });
    expect((await getBlogPost("primeiro-post-de-moderacao"))!.promotedArticleSlug).toBeNull(); // artigo ainda é rascunho
    expect((await listarBlogAdmin({ aba: "artigo" })).map((p) => p.id)).toEqual([ids[0]]);
    expect(await promoverAArtigo(ids[0], "admin")).toMatchObject({ ok: false }); // já virou artigo
    expect(await promoverAArtigo(ids[2], "admin")).toMatchObject({ ok: false }); // rascunho não vira artigo
  });

  it("apagar exige motivo, leva o post e o registro fica no histórico", async () => {
    expect(await apagarComoEquipe(ids[1], "", "admin")).toMatchObject({ ok: false });
    expect(await apagarComoEquipe(ids[1], "Cópia de outro site", "admin")).toEqual({ ok: true });
    expect((await query<{ n: number }>("SELECT COUNT(*) AS n FROM blog_posts WHERE id = ?", [ids[1]]))[0].n).toBe(0);
    const h = await historicoModeracao();
    expect(h.find((x) => x.acao === "apagar")).toMatchObject({ postId: ids[1], motivo: "Cópia de outro site", feitoPor: "admin" });
    expect(h.map((x) => x.acao)).toEqual(expect.arrayContaining(["esconder", "reexibir", "destacar", "rascunho", "promover", "apagar"]));
  });

  it("busca por título e @ e números gerais", async () => {
    expect((await listarBlogAdmin({ aba: "publicados", q: "ana" })).length).toBe(1);
    expect((await listarBlogAdmin({ aba: "publicados", q: "zzzz" })).length).toBe(0);
    expect(await numerosBlogAdmin()).toMatchObject({ publicados: 1, autores: 1, artigos: 1, rascunhos: 1 });
    expect(await esconder("não-é-id", "x", "admin")).toMatchObject({ ok: false });
  });
});
