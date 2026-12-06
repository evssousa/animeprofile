// Salvos (notícias e artigos) com banco de verdade.
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { createPool, exec, setPool } from "~/server/db.server";
import { alternarMateria, listarSalvos, materiaSalva, removerSalvo } from "~/server/perfil/salvos.server";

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
    expect(await listarSalvos(U)).toMatchObject([{ tipo: "materia", titulo: "Uma notícia", url: "/noticias/uma-noticia" }]);
    await removerSalvo(U, "materia", P);
    expect(await listarSalvos(U)).toEqual([]);
  });
  it("não salva matéria que não está publicada nem id que não existe", async () => {
    expect(await alternarMateria(U, RASCUNHO, true)).toBeNull();
    expect(await alternarMateria(U, "00000009-0000-4000-8000-000000000000", true)).toBeNull();
  });
});
