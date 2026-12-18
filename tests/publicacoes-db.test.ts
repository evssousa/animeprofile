// /publicacoes: o autor só vê e mexe nas próprias matérias, a assinatura é sempre a da conta, e o papel vale (ou some) na hora.
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { hintCookie } from "~/server/admin/auth.server";
import { definirAutor } from "~/server/admin/contas-admin.server";
import { listarMidias } from "~/server/admin/midias.server";
import { acaoDaLista, acaoDoEditor } from "~/server/admin/posts-acoes.server";
import { carregarPost, salvarPost, type EntradaPost } from "~/server/admin/posts-edit.server";
import { lerFiltros, listarPosts, listarPostsDoAutor } from "~/server/admin/posts.server";
import { gravarAbertura } from "~/server/auth/abertura.server";
import { criarSessao } from "~/server/auth/sessao.server";
import { loader as loginLoader } from "~/routes/login";
import { getViewer, requireAutor, requireEditor } from "~/server/auth/viewer.server";
import { createPool, exec, query, setPool } from "~/server/db.server";

let server: Awaited<ReturnType<typeof createDB>>;
const ANA = "00000001-0000-4000-8000-000000000000";
const BIA = "00000002-0000-4000-8000-000000000000";
const CAT = "cccccccc-0000-4000-8000-000000000001";
const base = (o: Partial<EntradaPost> = {}): EntradaPost => ({ id: null, titulo: "Um título para a matéria", slug: "", resumo: "", capa: "/media/painel/x.webp", tipo: "news", html: `<p>${"palavra ".repeat(60)}</p>`, categoriaIds: [CAT], tagIds: [], publicadoEm: null, palavraChave: "", autorId: null, atualizadoEm: null, ...o });
const form = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};
let cookie = "";
const req = (caminho = "/publicacoes", init: { method?: string; headers?: Record<string, string> } = {}) => new Request(`https://animeprofile.com.br${caminho}`, { ...init, headers: { cookie, ...init.headers } });
type Lancado = { status?: number; init?: { status?: number }; headers?: Headers };
const lancado = (p: Promise<unknown>): Promise<Lancado | null> => p.then(() => null, (e) => e as Lancado);
const idDe = async (slug: string) => (await query<{ id: string }>("SELECT id FROM posts WHERE slug = ?", [slug]))[0].id;

beforeAll(async () => {
  process.env.SESSION_SECRET = "x".repeat(40);
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  setPool(createPool({ ...config, connectionLimit: 4 }));
  Object.assign(process.env, { DB_NAME: server.dbName, DB_USER: server.username });
  for (const [id, u] of [[ANA, "ana"], [BIA, "bia"]]) {
    await exec("INSERT INTO users (id, email, status, origin, released_at) VALUES (?, ?, 'ativo', 'novo', UTC_TIMESTAMP(3))", [id, `${u}@example.com`]);
    await exec("INSERT INTO profiles (id, username, display_name) VALUES (?, ?, ?)", [id, u, u.toUpperCase()]);
  }
  await exec("INSERT INTO categories (id, name, slug, kind) VALUES (?, 'Animes e Mangás', 'animes', 'news')", [CAT]);
  await gravarAbertura("todos");
  cookie = (await criarSessao(ANA, new Request("https://animeprofile.com.br/"))).cookies[0].split(";")[0];
});
afterAll(async () => {
  setPool(undefined);
  await server?.stop();
});

describe("papel de autor", () => {
  it("visitante vai para o login; conta comum recebe 404; autor entra; tirar o papel vale na hora", async () => {
    const visitante = await lancado(requireAutor(new Request("https://animeprofile.com.br/publicacoes")));
    expect(visitante?.status).toBe(302);
    expect(visitante?.headers?.get("Location")).toBe("/login?redirect=/publicacoes");
    expect((await lancado(requireAutor(req())))?.init?.status).toBe(404);
    await definirAutor(ANA, true);
    expect((await getViewer(req()))?.papeis).toEqual(["author"]);
    expect((await requireAutor(req())).id).toBe(ANA);
    await definirAutor(ANA, false);
    expect((await getViewer(req()))?.papeis).toEqual([]);
    await definirAutor(ANA, true);
  });

  it("papel admin em user_roles não abre o painel pela sessão comum; o autor não usa as rotas de apoio do painel", async () => {
    await exec("INSERT INTO user_roles (user_id, role) VALUES (?, 'admin')", [ANA]);
    expect((await getViewer(req()))?.papeis).toEqual(["author"]);
    await exec("DELETE FROM user_roles WHERE user_id = ? AND role = 'admin'", [ANA]);
    expect(await requireEditor(req("/publicacoes/midias"))).toEqual({ dono: ANA });
    expect((await lancado(requireEditor(req("/admin/posts/midias"))))?.status).toBe(302);
  });

  it("autor que abre o painel cai no início, sem redirecionamento infinito; /publicacoes segue valendo como destino", async () => {
    const abrir = async (destino: string) => (await lancado(loginLoader({ request: req(`/login?redirect=${destino}`) } as never)))?.headers?.get("Location");
    expect(await abrir("/admin")).toBe("/");
    expect(await abrir("/admin/posts")).toBe("/");
    expect(await abrir("/publicacoes")).toBe("/publicacoes");
  });

  it("envio de outra origem é recusado; o marcador do autor dura como a sessão", async () => {
    expect((await lancado(requireAutor(req("/publicacoes", { method: "POST", headers: { origin: "https://evil.example" } }))))?.status).toBe(403);
    expect(hintCookie(["author"])).toContain(`Max-Age=${60 * 24 * 3600}`);
    expect(hintCookie(["admin"])).toContain(`Max-Age=${7 * 24 * 3600}`);
  });
});

describe("matérias do autor", () => {
  it("cria e publica assinando com a própria conta, mesmo que o navegador mande outro autor", async () => {
    const r = await salvarPost(base({ slug: "da-ana", autorId: BIA }), "publish", Date.now(), ANA);
    expect(r).toMatchObject({ ok: true, status: "published" });
    const [p] = await query<{ author_id: string; origin: string }>("SELECT author_id, origin FROM posts WHERE slug = 'da-ana'");
    expect({ ...p }).toEqual({ author_id: ANA, origin: "autor" });
    const [a] = await query<{ kind: string; slug: string }>("SELECT kind, slug FROM post_authors WHERE id = ?", [ANA]);
    expect({ ...a }).toEqual({ kind: "user", slug: "ana" });
  });

  it("a lista só traz as da conta (contagens também) e ignora o autor do endereço", async () => {
    await salvarPost(base({ slug: "da-bia", titulo: "Rascunho secreto da Bia", capa: "/media/painel/bia.webp" }), "draft", Date.now(), BIA);
    const l = await listarPostsDoAutor(lerFiltros(new URLSearchParams(`autor=${BIA}&origem=painel`)), ANA);
    expect(l.itens.map((i) => i.slug)).toEqual(["da-ana"]);
    expect(l.contagens).toEqual({ todos: 1, published: 1, scheduled: 0, draft: 0 });
    expect(l.autores).toEqual([]);
    expect((await listarPosts(lerFiltros(new URLSearchParams("origem=autor")))).total).toBe(2); // o painel filtra por "Autor"
  });

  it("não abre, não edita, não exclui nem lê versões de matéria alheia", async () => {
    const id = await idDe("da-bia");
    expect(await carregarPost(id, ANA)).toBeNull();
    expect(await salvarPost(base({ id, titulo: "Tomei a matéria" }), "draft", Date.now(), ANA)).toMatchObject({ ok: false });
    expect(await acaoDaLista(form({ intent: "excluir", id }), ANA)).toHaveProperty("erro");
    await salvarPost(base({ id, slug: "da-bia", titulo: "Segunda versão da Bia", capa: "/media/painel/bia.webp" }), "draft", Date.now(), BIA);
    const [v] = await query<{ id: number }>("SELECT id FROM post_revisions WHERE post_id = ?", [id]);
    expect(await acaoDoEditor(form({ intent: "versao", post: id, versao: String(v.id) }), ANA)).toMatchObject({ intent: "erro" });
    expect(await acaoDoEditor(form({ intent: "versao", post: id, versao: String(v.id) }), BIA)).toMatchObject({ intent: "versao" });
    expect((await carregarPost(id, BIA))!.post.titulo).toBe("Segunda versão da Bia");
  });

  it("a biblioteca não mostra imagem de rascunho alheio; autor não cria categoria; exclui o próprio rascunho", async () => {
    expect(JSON.stringify(await listarMidias({ dono: ANA }))).not.toContain("bia.webp");
    expect(JSON.stringify(await listarMidias({ dono: BIA }))).toContain("bia.webp");
    expect(await acaoDoEditor(form({ intent: "criar-categoria", nome: "Nova", tipo: "news" }), ANA)).toMatchObject({ intent: "erro" });
    expect(await acaoDaLista(form({ intent: "excluir", id: await idDe("da-bia") }), BIA)).toEqual({ ok: "1 rascunho excluído." });
  });

  it("sem @ no perfil, avisa em vez de gravar sem assinatura", async () => {
    await exec("UPDATE profiles SET username = NULL WHERE id = ?", [BIA]);
    expect(await salvarPost(base({ slug: "sem-arroba" }), "draft", Date.now(), BIA)).toMatchObject({ ok: false, erro: expect.stringContaining("@") });
  });
});
