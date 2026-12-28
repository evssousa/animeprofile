// Comentários nos posts do Blog: mesma tabela e regras das matérias, com contagem na lista, aviso ao autor e limpeza junto com o post.
import { randomUUID } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { gravarAbertura } from "~/server/auth/abertura.server";
import { apagarComoEquipe } from "~/server/admin/blog-admin.server";
import { apagar, comentar, curtir, reportar } from "~/server/comentarios/escrita.server";
import { comentariosDaMateria } from "~/server/comentarios/leitura.server";
import { apagarModeracao, filaComentarios, ocultar, reexibir } from "~/server/comentarios/moderacao.server";
import { createPool, exec, query, setPool } from "~/server/db.server";
import { listarAvisos } from "~/server/notificacoes/notificacoes.server";

let server: Awaited<ReturnType<typeof createDB>>;
const POST = randomUUID();
const t0 = new Date();
const depois = (s: number) => new Date(t0.getTime() + s * 1000);
const C: Record<string, string> = {};
const contagem = async () => Number((await query<{ n: number }>("SELECT comments_count n FROM blog_posts WHERE id = ?", [POST]))[0].n);

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  Object.assign(process.env, { DB_NAME: server.dbName, DB_USER: server.username });
  setPool(createPool({ ...config, connectionLimit: 4 }));
  await gravarAbertura("todos");
  for (const nome of ["autora", "bia", "caio", "duda", "edu"]) {
    const id = (C[nome] = randomUUID());
    await exec("INSERT INTO users (id, email, status, origin, released_at, terms_version, email_confirmed_at, created_at) VALUES (?, ?, 'ativo', 'novo', NOW(3), '1', NOW(3), NOW(3) - INTERVAL 30 DAY)", [id, `${nome}@example.com`]);
    await exec("INSERT INTO profiles (id, username, display_name) VALUES (?, ?, ?)", [id, nome, nome]);
    await exec("INSERT INTO wallets (user_id) VALUES (?)", [id]);
  }
  await exec("INSERT INTO post_authors (id, kind, slug, name) VALUES (?, 'user', 'autora', 'autora')", [C.autora]);
  await exec(
    "INSERT INTO blog_posts (id, author_id, slug, title, content_html, cover_url, status, version, published_at, created_at, updated_at) VALUES (?, ?, 'meu-post', 'Meu post', '<p>x</p>', '/media/blog/capa.webp', 'published', 1, NOW(3) - INTERVAL 1 DAY, NOW(3), NOW(3))",
    [POST, C.autora],
  );
}, 120_000);
afterAll(async () => {
  setPool(undefined);
  await server?.stop();
});

describe("comentários no Blog", () => {
  let raiz = "";
  it("publica, conta na lista e avisa quem escreveu o post uma vez só", async () => {
    const r = await comentar(C.bia, { postId: POST, texto: "Gostei do texto!" }, "ip1", t0);
    if (!r.ok) throw new Error(r.erro);
    raiz = r.item.id;
    expect(await comentar(C.caio, { postId: POST, texto: "Eu também gostei" }, "ip2", t0)).toMatchObject({ ok: true });
    expect((await comentariosDaMateria(POST)).total).toBe(2);
    expect(await contagem()).toBe(2);
    const { avisos } = await listarAvisos(C.autora);
    expect(avisos).toHaveLength(1);
    expect(avisos[0]).toMatchObject({ mensagem: "bia comentou no seu post “Meu post”", link: "/blog/autora/meu-post#comentarios", ator: { username: "bia" } });
    expect(avisos[0].imagem).toContain("blog/capa.webp");
  });
  it("resposta avisa quem comentou; a autora não avisa a si mesma nem recebe em dobro", async () => {
    expect(await comentar(C.autora, { postId: POST, texto: "Obrigada pela leitura", paiId: raiz }, "ip3", t0)).toMatchObject({ ok: true });
    expect((await listarAvisos(C.bia)).avisos).toMatchObject([{ tipo: "comentario_resposta", link: `/blog/autora/meu-post#c-${raiz}` }]);
    expect((await listarAvisos(C.autora)).avisos).toHaveLength(1);
  });
  it("curtir, denunciar (3 contas ocultam) e moderar mexem na contagem", async () => {
    expect(await curtir(C.caio, raiz, true)).toMatchObject({ ok: true, curtidas: 1 });
    for (const u of ["caio", "duda", "edu"]) await reportar(C[u], raiz, "spam");
    expect(await contagem()).toBe(2);
    const { linhas } = await filaComentarios({ aba: "ocultos" });
    expect(linhas).toMatchObject([{ id: raiz, materia: { titulo: "Meu post", url: `/blog/autora/meu-post#c-${raiz}`, paga: false } }]);
    await reexibir(raiz, "admin");
    expect(await contagem()).toBe(3);
    await ocultar(raiz, "teste", "admin");
    expect(await contagem()).toBe(2);
    await reexibir(raiz, "admin");
    const r = await comentar(C.duda, { postId: POST, texto: "Vou apagar este" }, "ip4", depois(60));
    if (!r.ok) throw new Error(r.erro);
    expect(await contagem()).toBe(4);
    await apagar(C.duda, r.item.id);
    expect(await contagem()).toBe(3);
    const x = await comentar(C.edu, { postId: POST, texto: "A equipe apaga este" }, "ip5", depois(60));
    if (!x.ok) throw new Error(x.erro);
    await apagarModeracao(x.item.id, "teste", "admin");
    expect(await contagem()).toBe(3);
  });
  it("rascunho ou post escondido não recebe comentário", async () => {
    await exec("UPDATE blog_posts SET hidden_at = NOW(3) WHERE id = ?", [POST]);
    expect(await comentar(C.bia, { postId: POST, texto: "Ainda dá?" }, "ip1", depois(120))).toMatchObject({ ok: false, codigo: 404 });
    await exec("UPDATE blog_posts SET hidden_at = NULL, status = 'draft' WHERE id = ?", [POST]);
    expect(await comentar(C.bia, { postId: POST, texto: "E agora?" }, "ip1", depois(120))).toMatchObject({ ok: false, codigo: 404 });
  });
  it("apagar o post leva comentários, curtidas e denúncias", async () => {
    await apagarComoEquipe(POST, "teste", "admin");
    for (const sql of ["SELECT COUNT(*) n FROM post_comments", "SELECT COUNT(*) n FROM post_comment_likes", "SELECT COUNT(*) n FROM reports"]) expect(Number((await query<{ n: number }>(sql))[0].n), sql).toBe(0);
  });
});
