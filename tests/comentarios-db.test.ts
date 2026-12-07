// Leitura dos comentários das matérias com banco de verdade: autor ao vivo, excluída, ordem e o que some da lateral.
import { randomUUID } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { createPool, exec, setPool } from "~/server/db.server";
import { gravarAbertura } from "~/server/auth/abertura.server";
import { comentariosDaMateria } from "~/server/comentarios/leitura.server";
import { latestComments } from "~/server/content/posts.server";

let server: Awaited<ReturnType<typeof createDB>>;
const POST = randomUUID();

async function conta(username: string, nome: string, status = "ativo") {
  const id = randomUUID();
  await exec("INSERT INTO users (id, email, status, origin, released_at) VALUES (?, ?, ?, 'novo', NOW(3))", [id, `${username}@example.com`, status]);
  await exec("INSERT INTO profiles (id, username, display_name) VALUES (?, ?, ?)", [id, username, nome]);
  await exec("INSERT INTO wallets (user_id, level) VALUES (?, 9)", [id]);
  return id;
}
async function comentario(autor: string, texto: string, quando: string, extra: Record<string, unknown> = {}, pai: string | null = null) {
  const id = randomUUID();
  await exec("INSERT INTO post_comments (id, post_id, author_id, parent_id, content, created_at, origin) VALUES (?, ?, ?, ?, ?, ?, 'site')", [id, POST, autor, pai, texto, quando]);
  for (const [k, v] of Object.entries(extra)) await exec(`UPDATE post_comments SET ${k} = ? WHERE id = ?`, [v, id]);
  return id;
}

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  Object.assign(process.env, { DB_NAME: server.dbName, DB_USER: server.username });
  setPool(createPool({ ...config, connectionLimit: 4 }));
  await gravarAbertura("todos");
  await exec("INSERT INTO posts (id, slug, title, post_type, status, published_at, content_html) VALUES (?, 'materia-teste', 'Matéria de teste', 'news', 'published', NOW(3) - INTERVAL 1 DAY, '<p>x</p>')", [POST]);
}, 120_000);
afterAll(async () => {
  setPool(undefined);
  await server?.stop();
});

describe("comentariosDaMateria", () => {
  it("autor ao vivo com nível e link, mais novo em cima, apagado/oculto fora e excluída anonimizada", async () => {
    const ana = await conta("ana", "Ana Silva");
    const bia = await conta("bia", "Bia");
    const velha = await conta("velha", "Nome Antigo", "excluido");
    const c1 = await comentario(ana, "primeiro", "2026-12-01 10:00:00");
    await comentario(bia, "resposta da bia", "2026-12-01 11:00:00", {}, c1);
    await comentario(velha, "de conta excluída", "2026-12-01 12:00:00");
    await comentario(ana, "apagado", "2026-12-01 13:00:00", { deleted_at: "2026-12-01 13:05:00" });
    await comentario(bia, "oculto", "2026-12-01 14:00:00", { hidden_at: "2026-12-01 14:05:00" });
    await comentario(ana, "editado", "2026-12-01 09:00:00", { edited_at: "2026-12-01 09:03:00", likes_count: 4 });

    const l = await comentariosDaMateria(POST);
    expect(l.total).toBe(4); // primeiro + resposta + excluída + editado
    expect(l.raizes.map((r) => r.texto)).toEqual(["de conta excluída", "primeiro", "editado"]); // mais novo primeiro
    const primeiro = l.raizes.find((r) => r.texto === "primeiro")!;
    expect(primeiro.autor).toEqual({ nome: "Ana Silva", username: "ana", avatar: null, nivel: 9, link: "/u/ana" });
    expect(primeiro.respostas.map((r) => [r.autor?.nome, r.texto])).toEqual([["Bia", "resposta da bia"]]);
    expect(l.raizes[0].autor).toMatchObject({ nome: "Conta excluída", username: null, link: null });
    const editado = l.raizes.find((r) => r.texto === "editado")!;
    expect(editado).toMatchObject({ editado: true, curtidas: 4 });
    expect(JSON.stringify(l)).not.toContain("example.com"); // nenhum e-mail nem id de autor sai
  });

  it("link do perfil some com a abertura fechada, e a lateral ignora apagado, oculto e mostra 'Conta excluída'", async () => {
    await gravarAbertura("fechado");
    const l = await comentariosDaMateria(POST);
    expect(l.raizes.find((r) => r.texto === "primeiro")!.autor!.link).toBeNull();
    await gravarAbertura("todos");
    const lateral = await latestComments("news", 10);
    expect(lateral.map((c) => c.content)).not.toContain("apagado");
    expect(lateral.map((c) => c.content)).not.toContain("oculto");
    expect(lateral.find((c) => c.content === "de conta excluída")!.author).toMatchObject({ name: "Conta excluída", url: "" });
  });
});
