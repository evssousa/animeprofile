// Salvos (notícias e artigos) com banco de verdade.
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { createPool, exec, setPool } from "~/server/db.server";
import { alternarMateria, devolverSalvo, listarSalvos, materiaSalva, removerSalvo } from "~/server/perfil/salvos.server";

let server: Awaited<ReturnType<typeof createDB>>;
const U = "00000001-0000-4000-8000-000000000000";
const P = "00000002-0000-4000-8000-000000000000";
const RASCUNHO = "00000003-0000-4000-8000-000000000000";

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  setPool(createPool({ ...config, connectionLimit: 4 }));
  await exec("INSERT INTO users (id, email, status, origin) VALUES (?, 'a@example.com', 'ativo', 'novo')", [U]);
  await exec("INSERT INTO posts (id, post_type, slug, status, title, content_html) VALUES (?, 'news', 'uma-noticia', 'published', 'Uma notícia', '<p>x</p>'), (?, 'article', 'rascunho', 'draft', 'Rascunho', '<p>x</p>')", [P, RASCUNHO]);
}, 120_000);
afterAll(async () => {
  await server?.stop();
});

describe("salvos", () => {
  it("salva, lista com o endereço certo, e tira", async () => {
    expect(await materiaSalva(U, P)).toBe(false);
    expect(await alternarMateria(U, P, true)).toBe(true);
    expect(await alternarMateria(U, P, true)).toBe(true); // repetir não duplica
    expect(await materiaSalva(U, P)).toBe(true);
    expect(await listarSalvos(U)).toMatchObject([{ tipo: "noticia", titulo: "Uma notícia", url: "/noticias/uma-noticia" }]);
    await removerSalvo(U, "materia", P);
    expect(await listarSalvos(U)).toEqual([]);
  });
  it("Desfazer devolve com a data original; rascunho e data inválida não entram errados", async () => {
    await devolverSalvo(U, "noticia", P, "2026-01-02T03:04:05.000Z");
    expect(await listarSalvos(U)).toMatchObject([{ id: P, quando: "2026-01-02T03:04:05.000Z" }]);
    await devolverSalvo(U, "artigo", RASCUNHO, "2026-01-02T03:04:05.000Z");
    expect(await listarSalvos(U)).toHaveLength(1);
    await removerSalvo(U, "noticia", P);
    await devolverSalvo(U, "noticia", P, "lixo");
    expect(await listarSalvos(U)).toHaveLength(1);
    await removerSalvo(U, "noticia", P);
  });
  it("com o Blog fechado os posts do blog ficam de fora, sem apagar", async () => {
    const [A, B] = ["00000005-0000-4000-8000-000000000000", "00000006-0000-4000-8000-000000000000"];
    await exec("INSERT INTO post_authors (id, kind, slug, name) VALUES (?, 'user', 'ana', 'Ana')", [A]);
    await exec("INSERT INTO blog_posts (id, author_id, slug, title, content_md, content_html, status, created_at, updated_at) VALUES (?, ?, 'post', 'Post', 'x', 'x', 'published', NOW(3), NOW(3))", [B, A]);
    await devolverSalvo(U, "blog", B, "2026-01-02T03:04:05.000Z");
    expect(await listarSalvos(U, { blog: false })).toEqual([]);
    expect(await listarSalvos(U)).toMatchObject([{ tipo: "blog", autor: "ana", url: "/blog/ana/post" }]);
  });
  it("não salva matéria que não está publicada nem id que não existe", async () => {
    expect(await alternarMateria(U, RASCUNHO, true)).toBeNull();
    expect(await alternarMateria(U, "00000009-0000-4000-8000-000000000000", true)).toBeNull();
  });
});
