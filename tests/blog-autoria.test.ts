// Escrita do blog dos usuários (MySQL descartável): rascunho, publicar, limite diário, dono errado, conflito de versão, esconder, apagar.
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { createPool, exec, query, setPool } from "~/server/db.server";
import { executarAcaoBlog } from "~/server/blog/autoria-acoes.server";
import { apagar, carregarParaEditar, limparHtmlDoPost, meusPosts, numerosDoAutor, publicar, salvar, voltarParaRascunho } from "~/server/blog/autoria.server";
import { getBlogPost, listBlogPosts } from "~/server/blog/blog.server";
import { blogRss, sitemapBlog } from "~/server/seo/feeds.server";

let server: Awaited<ReturnType<typeof createDB>>;
const env = { ...process.env };

const ANA = "aaaaaaaa-0000-4000-8000-0000000000a1";
const BETO = "aaaaaaaa-0000-4000-8000-0000000000b2";
const SEM_ARROBA = "aaaaaaaa-0000-4000-8000-0000000000c3";
const palavras = (n: number) => Array.from({ length: n }, (_, i) => `palavra${i}`).join(" ");
const texto = (extra = "") => `<h2>Meio</h2><p>${palavras(170)}</p>${extra}`;
const dados = (extra: object = {}) => ({ titulo: "Meu primeiro texto no blog", html: texto(), categoria: "opiniao", tags: ["Shonen", "shonen", "Ação"], resumo: "Um resumo", ...extra });
const agora = new Date("2026-12-02T12:00:00Z");

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  setPool(createPool({ ...config, connectionLimit: 4 }));
  Object.assign(process.env, { DB_NAME: server.dbName, DB_USER: server.username });
  for (const [id, email, user] of [[ANA, "ana@x.com", "ana"], [BETO, "beto@x.com", "beto"], [SEM_ARROBA, "sem@x.com", null]] as const) {
    await exec("INSERT INTO users (id, email) VALUES (?, ?)", [id, email]);
    await exec("INSERT INTO profiles (id, username, display_name) VALUES (?, ?, ?)", [id, user, user ? user.toUpperCase() : null]);
  }
});

afterAll(async () => {
  process.env = env;
  setPool(undefined);
  await server?.stop();
});

describe("limpeza do HTML", () => {
  it("tira script e imagens de fora; mantém imagem do próprio site", () => {
    const h = limparHtmlDoPost('<p>oi</p><script>x()</script><img src="https://outro.com/a.png"><img src="/media/blog/a.webp"><img src="https://animeprofile.com.br/media/blog/b.webp">');
    expect(h).not.toMatch(/script|outro\.com/);
    expect(h).toContain("/media/blog/a.webp");
    expect(h).toContain("animeprofile.com.br/media/blog/b.webp");
  });
});

describe("rascunho e publicação", () => {
  let id = "";
  let versao = 0;

  it("cria rascunho que nunca aparece no site", async () => {
    const r = await salvar(ANA, dados(), null, agora);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    id = r.id;
    versao = r.version;
    expect((await listBlogPosts()).total).toBe(0);
    expect(await getBlogPost(r.slug)).toBeNull();
    const p = (await carregarParaEditar(ANA, id))!;
    expect(p).toMatchObject({ status: "draft", categoria: "opiniao", tags: ["Ação", "Shonen"] });
    expect((await meusPosts(ANA, "rascunhos")).map((x) => x.id)).toEqual([id]);
  });

  it("dono errado não vê, não edita, não publica e não apaga", async () => {
    expect(await carregarParaEditar(BETO, id)).toBeNull();
    expect(await salvar(BETO, dados({ id }), versao, agora)).toMatchObject({ ok: false });
    expect(await publicar(BETO, id, versao, agora)).toMatchObject({ ok: false });
    expect(await apagar(BETO, id)).toEqual({ ok: false });
    expect(await carregarParaEditar(ANA, id)).not.toBeNull();
  });

  it("versão velha (outra aba) dá conflito", async () => {
    expect(await salvar(ANA, dados({ id, titulo: "Título de outra aba" }), versao - 1, agora)).toEqual({ ok: false, conflito: true });
    const r = await salvar(ANA, dados({ id, titulo: "Meu primeiro texto no blog" }), versao, agora);
    expect(r).toMatchObject({ ok: true });
    if (r.ok) versao = r.version;
  });

  it("não publica sem cumprir as regras e diz o que falta", async () => {
    const r1 = await salvar(ANA, { titulo: "curto", html: "<p>pouco</p>" }, null, agora);
    expect(r1.ok).toBe(true);
    if (!r1.ok) return;
    const r = await publicar(ANA, r1.id, r1.version, agora);
    expect(r).toMatchObject({ ok: false });
    if (!r.ok && !r.conflito) expect(r.pendencias?.filter((p) => p.bloqueia).map((p) => p.campo).sort()).toEqual(["categoria", "texto", "titulo"]);
    await apagar(ANA, r1.id);
  });

  it("publica: slug do título, data, nota e autor; aparece em lista, post, RSS e sitemap", async () => {
    const r = await publicar(ANA, id, versao, agora);
    expect(r).toMatchObject({ ok: true, status: "published", slug: "meu-primeiro-texto-no-blog" });
    if (!r.ok) return;
    versao = r.version;
    const p = (await getBlogPost("meu-primeiro-texto-no-blog"))!;
    expect(p).toMatchObject({ title: "Meu primeiro texto no blog", author: { slug: "ana", name: "ANA" }, categories: [{ slug: "opiniao" }] });
    expect(p.tags.map((t) => t.slug).sort()).toEqual(["acao", "shonen"]);
    expect((await listBlogPosts()).total).toBe(1);
    expect(await sitemapBlog()).toContain("/blog/ana/meu-primeiro-texto-no-blog</loc>");
    expect(await blogRss("ana")).toContain("Meu primeiro texto no blog");
    const [q] = await query<{ quality_score: number; published_at: string }>("SELECT quality_score, published_at FROM blog_posts WHERE id = ?", [id]);
    expect(q.quality_score).toBeGreaterThan(30);
    expect(await publicar(ANA, id, versao, agora)).toMatchObject({ ok: false }); // já publicado
  });

  it("slug repetido ganha -2", async () => {
    const r = await salvar(BETO, dados({ titulo: "Meu primeiro texto no blog" }), null, agora);
    if (!r.ok) throw new Error("falhou");
    const p = await publicar(BETO, r.id, r.version, agora);
    expect(p).toMatchObject({ ok: true, slug: "meu-primeiro-texto-no-blog-2" });
  });

  it("edição de publicado mantém o endereço e só marca 'Editado' depois de 10 minutos", async () => {
    const cedo = await salvar(ANA, dados({ id, html: texto("<p>mais um</p>") }), versao, new Date(agora.getTime() + 5 * 60000));
    expect(cedo).toMatchObject({ ok: true, slug: "meu-primeiro-texto-no-blog" });
    if (!cedo.ok) return;
    expect((await carregarParaEditar(ANA, id))!.editedAt).toBeNull();
    const tarde = await salvar(ANA, dados({ id, html: texto("<p>outro</p>") }), cedo.version, new Date(agora.getTime() + 60 * 60000));
    expect(tarde.ok).toBe(true);
    if (tarde.ok) versao = tarde.version;
    expect((await carregarParaEditar(ANA, id))!.editedAt).not.toBeNull();
    // publicado não pode deixar de cumprir as regras
    expect(await salvar(ANA, dados({ id, html: "<p>curto</p>" }), versao, agora)).toMatchObject({ ok: false, erro: expect.stringContaining("regras") });
  });

  it("voltar para rascunho tira do site", async () => {
    const r = await voltarParaRascunho(ANA, id, versao, agora);
    expect(r).toMatchObject({ ok: true, status: "draft" });
    expect(await getBlogPost("meu-primeiro-texto-no-blog")).toBeNull();
    if (r.ok) versao = r.version;
  });

  it("post escondido pela equipe some de tudo, mas continua no Meu blog", async () => {
    const r = await publicar(ANA, id, versao, new Date(agora.getTime() + 2 * 3600000));
    expect(r.ok).toBe(true);
    await exec("UPDATE blog_posts SET hidden_at = UTC_TIMESTAMP(3), hidden_reason = 'Spam' WHERE id = ?", [id]);
    expect(await getBlogPost("meu-primeiro-texto-no-blog")).toBeNull();
    expect((await listBlogPosts({ authorSlug: "ana" })).total).toBe(0);
    expect(await sitemapBlog()).not.toContain("/blog/ana/meu-primeiro-texto-no-blog<");
    expect((await meusPosts(ANA, "escondidos"))[0]).toMatchObject({ id, hiddenReason: "Spam" });
    expect((await numerosDoAutor(ANA)).escondidos).toBe(1);
    await exec("UPDATE blog_posts SET hidden_at = NULL, hidden_reason = NULL WHERE id = ?", [id]);
  });

  it("limite de 3 publicações em 24 horas", async () => {
    const t = new Date(agora.getTime() + 3 * 3600000);
    const feitos: string[] = [];
    for (let i = 0; i < 3; i++) {
      const s = await salvar(ANA, dados({ titulo: `Texto número ${i} do limite` }), null, t);
      if (!s.ok) throw new Error("falhou");
      const p = await publicar(ANA, s.id, s.version, t);
      feitos.push(p.ok ? "ok" : "erro");
    }
    // o primeiro post de Ana (hoje) já conta: sobram 2 vagas
    expect(feitos).toEqual(["ok", "ok", "erro"]);
    const [n] = await query<{ n: number }>("SELECT COUNT(*) AS n FROM blog_posts WHERE author_id = ? AND status = 'published'", [ANA]);
    expect(Number(n.n)).toBe(3);
    // no dia seguinte volta
    const s = (await meusPosts(ANA, "rascunhos"))[0];
    const amanha = new Date(t.getTime() + 25 * 3600000);
    const ed = (await carregarParaEditar(ANA, s.id))!;
    expect(await publicar(ANA, s.id, ed.version, amanha)).toMatchObject({ ok: true });
  });

  it("sem @ não publica", async () => {
    const s = await salvar(SEM_ARROBA, dados({ titulo: "Texto de quem não tem arroba" }), null, agora);
    if (!s.ok) throw new Error("falhou");
    expect(await publicar(SEM_ARROBA, s.id, s.version, agora)).toMatchObject({ ok: false, erro: expect.stringContaining("@") });
  });

  it("apagar leva as ligações, reações, salvos e comentários", async () => {
    const [{ n: antes }] = await query<{ n: number }>("SELECT COUNT(*) AS n FROM blog_post_tags WHERE blog_post_id = ?", [id]);
    expect(Number(antes)).toBeGreaterThan(0);
    await exec("INSERT INTO blog_post_reactions (post_id, user_id, kind) VALUES (?, ?, 'like')", [id, BETO]);
    await exec("INSERT INTO blog_post_bookmarks (post_id, user_id) VALUES (?, ?)", [id, BETO]);
    await exec("INSERT INTO blog_post_comments (id, blog_post_id, author_id, content, created_at) VALUES ('cccccccc-0000-4000-8000-000000000001', ?, ?, 'oi', UTC_TIMESTAMP(3))", [id, BETO]);
    expect(await apagar(ANA, id)).toEqual({ ok: true });
    for (const [t, c] of [["blog_post_tags", "blog_post_id"], ["blog_post_categories", "blog_post_id"], ["blog_post_comments", "blog_post_id"], ["blog_post_reactions", "post_id"], ["blog_post_bookmarks", "post_id"]]) {
      const [x] = await query<{ n: number }>(`SELECT COUNT(*) AS n FROM ${t} WHERE ${c} = ?`, [id]);
      expect(Number(x.n), t).toBe(0);
    }
    expect(await carregarParaEditar(ANA, id)).toBeNull();
  });

  it("no máximo 30 rascunhos", async () => {
    let ultimo: unknown;
    for (let i = 0; i < 40; i++) {
      ultimo = await salvar(BETO, { titulo: `Rascunho ${i}`, html: "<p>x</p>" }, null, agora);
      if (!(ultimo as { ok: boolean }).ok) break;
    }
    expect(ultimo).toMatchObject({ ok: false, erro: expect.stringContaining("30") });
    const [n] = await query<{ n: number }>("SELECT COUNT(*) AS n FROM blog_posts WHERE author_id = ? AND status = 'draft'", [BETO]);
    expect(Number(n.n)).toBe(30);
  });
});

describe("ações do formulário (executarAcaoBlog)", () => {
  const form = (o: Record<string, string>) => {
    const f = new FormData();
    for (const [k, v] of Object.entries(o)) f.set(k, v);
    return f;
  };
  it("salvar, publicar e apagar pelo formulário; recusa dado ruim e ação desconhecida", async () => {
    const t = new Date("2026-12-10T12:00:00Z");
    await exec("DELETE FROM blog_posts WHERE author_id = ? AND status = 'draft'", [BETO]); // o teste anterior encheu os 30 rascunhos
    const s = await executarAcaoBlog(BETO, form({ intent: "salvar", version: "", dados: JSON.stringify({ titulo: "Texto pelo formulário completo", html: texto(), categoria: "lista", tags: ["a1"] }) }), t);
    expect(s).toMatchObject({ ok: true, status: "draft" });
    if (!("id" in s)) return;
    expect(await executarAcaoBlog(BETO, form({ intent: "publicar", id: s.id, version: String(s.version) }), t)).toMatchObject({ ok: true, status: "published" });
    expect(await executarAcaoBlog(BETO, form({ intent: "salvar", dados: "{não é json" }), t)).toMatchObject({ ok: false });
    expect(await executarAcaoBlog(BETO, form({ intent: "salvar", dados: JSON.stringify({ titulo: "x", html: "x".repeat(400_001) }) }), t)).toMatchObject({ ok: false });
    expect(await executarAcaoBlog(BETO, form({ intent: "voar" }), t)).toMatchObject({ ok: false });
    expect(await executarAcaoBlog(ANA, form({ intent: "apagar", id: s.id }), t)).toMatchObject({ ok: false }); // outro dono
    expect(await executarAcaoBlog(BETO, form({ intent: "apagar", id: s.id }), t)).toMatchObject({ ok: true, apagado: true });
  });
});
