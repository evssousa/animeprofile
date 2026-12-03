// O leitor do blog (MySQL descartável): curtir, salvar, seguir e denunciar, com contadores e regras (só post visível, não seguir a si mesmo).
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { createPool, exec, query, setPool } from "~/server/db.server";
import { publicar, salvar } from "~/server/blog/autoria.server";
import { alternar, denunciarPost, denunciasAbertasPorPost, estadoDoLeitor, resolverDenuncias } from "~/server/blog/leitor.server";
import { esconder, listarBlogAdmin, numerosBlogAdmin } from "~/server/admin/blog-admin.server";

let server: Awaited<ReturnType<typeof createDB>>;
const env = { ...process.env };
const ANA = "aaaaaaaa-0000-4000-8000-0000000000a1";
const BETO = "aaaaaaaa-0000-4000-8000-0000000000b2";
const palavras = (n: number) => Array.from({ length: n }, (_, i) => `palavra${i}`).join(" ");
let post = "";

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  setPool(createPool({ ...config, connectionLimit: 4 }));
  Object.assign(process.env, { DB_NAME: server.dbName, DB_USER: server.username });
  for (const [id, email, u] of [[ANA, "ana@x.com", "ana"], [BETO, "beto@x.com", "beto"]]) {
    await exec("INSERT INTO users (id, email) VALUES (?, ?)", [id, email]);
    await exec("INSERT INTO profiles (id, username, display_name) VALUES (?, ?, ?)", [id, u, u]);
  }
  const s = await salvar(ANA, { titulo: "Post para o leitor mexer", html: `<h2>Meio</h2><p>${palavras(170)}</p>`, categoria: "lista", tags: [] }, null, new Date("2026-12-01T12:00:00Z"));
  if (!s.ok) throw new Error("salvar");
  const p = await publicar(ANA, s.id, s.version, new Date("2026-12-01T12:00:00Z"));
  if (!p.ok) throw new Error("publicar");
  post = s.id;
});

afterAll(async () => {
  process.env = env;
  setPool(undefined);
  await server?.stop();
});

describe("curtir, salvar e seguir", () => {
  it("curtir liga e desliga e o contador acompanha; repetir não duplica", async () => {
    expect((await estadoDoLeitor(BETO, post))).toMatchObject({ curtiu: false, curtidas: 0 });
    expect(await alternar(BETO, post, "curtir", true)).toMatchObject({ ok: true, estado: { curtiu: true, curtidas: 1 } });
    expect(await alternar(BETO, post, "curtir", true)).toMatchObject({ ok: true, estado: { curtidas: 1 } });
    expect(await alternar(BETO, post, "curtir", false)).toMatchObject({ ok: true, estado: { curtiu: false, curtidas: 0 } });
    expect(await alternar(BETO, post, "curtir", false)).toMatchObject({ ok: true, estado: { curtidas: 0 } });
  });
  it("salvar liga e desliga com o contador", async () => {
    expect(await alternar(BETO, post, "salvar", true)).toMatchObject({ ok: true, estado: { salvou: true, salvos: 1 } });
    expect(await alternar(BETO, post, "salvar", false)).toMatchObject({ ok: true, estado: { salvou: false, salvos: 0 } });
  });
  it("seguir o autor; o autor não segue a si mesmo e vê ehAutor", async () => {
    expect(await alternar(BETO, post, "seguir", true)).toMatchObject({ ok: true, estado: { segue: true, seguidores: 1 } });
    expect(await alternar(ANA, post, "seguir", true)).toMatchObject({ ok: false });
    expect((await estadoDoLeitor(ANA, post))).toMatchObject({ ehAutor: true, seguidores: 1 });
    expect(await alternar(BETO, post, "seguir", false)).toMatchObject({ ok: true, estado: { segue: false, seguidores: 0 } });
  });
  it("post escondido ou inexistente não aceita ação", async () => {
    expect(await alternar(BETO, "não-existe", "curtir", true)).toMatchObject({ ok: false });
    await esconder(post, "Teste", "admin");
    expect(await alternar(BETO, post, "curtir", true)).toMatchObject({ ok: false });
    expect(await estadoDoLeitor(BETO, post)).toBeNull();
    await exec("UPDATE blog_posts SET hidden_at = NULL, hidden_reason = NULL WHERE id = ?", [post]);
  });
});

describe("denúncia", () => {
  it("exige motivo válido, uma por pessoa, o autor não denuncia o próprio post", async () => {
    expect(await denunciarPost(BETO, post, "xis")).toMatchObject({ ok: false });
    expect(await denunciarPost(ANA, post, "spam")).toMatchObject({ ok: false });
    expect(await denunciarPost(BETO, post, "spam", "  muita propaganda  ")).toEqual({ ok: true });
    expect(await denunciarPost(BETO, post, "ofensivo")).toEqual({ ok: true }); // repetida: aceita sem criar outra
    const [n] = await query<{ n: number }>("SELECT COUNT(*) AS n FROM reports WHERE target_type = 'blog_post' AND target_id = ?", [post]);
    expect(Number(n.n)).toBe(1);
    expect((await estadoDoLeitor(BETO, post))!.denunciou).toBe(true);
  });
  it("a aba Denunciados do painel mostra a denúncia e resolver a fecha", async () => {
    expect((await denunciasAbertasPorPost()).get(post)![0]).toMatchObject({ motivo: "spam", nota: "muita propaganda" });
    expect((await listarBlogAdmin({ aba: "denunciados" }))[0]).toMatchObject({ id: post, denuncias: [{ motivo: "spam" }] });
    expect((await numerosBlogAdmin()).denunciados).toBe(1);
    expect(await resolverDenuncias(post, "resolvida", "admin")).toBe(1);
    expect(await resolverDenuncias(post, "resolvida", "admin")).toBe(0);
    expect((await listarBlogAdmin({ aba: "denunciados" })).length).toBe(0);
    expect((await numerosBlogAdmin()).denunciados).toBe(0);
  });
});
