// Busca de pessoas: só aparece quem teria perfil público agora (conta ativa, sem exclusão pedida, liberada no modo lista).
import { randomUUID } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { createPool, exec, setPool } from "~/server/db.server";
import { gravarAbertura } from "~/server/auth/abertura.server";
import { gravarSistema } from "~/server/sistemas/sistemas.server";
import { buscarPessoas } from "~/server/perfil/busca.server";

let server: Awaited<ReturnType<typeof createDB>>;
async function pessoa(username: string, nome: string, extra = "") {
  const id = randomUUID();
  await exec("INSERT INTO users (id, email, status, origin, released_at) VALUES (?, ?, 'ativo', 'novo', NOW(3))", [id, `${username}@example.com`]);
  await exec("INSERT INTO profiles (id, username, display_name) VALUES (?, ?, ?)", [id, username, nome]);
  if (extra) await exec(`UPDATE users SET ${extra} WHERE id = ?`, [id]);
  return id;
}

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  Object.assign(process.env, { DB_NAME: server.dbName, DB_USER: server.username });
  setPool(createPool({ ...config, connectionLimit: 4 }));
}, 120_000);
afterAll(async () => {
  setPool(undefined);
  await server?.stop();
});

describe("buscarPessoas", () => {
  it("achados por @ ou nome; sem exclusão pedida; respeita abertura e sistema", async () => {
    await pessoa("naruto_fan", "Ana Souza");
    await pessoa("sasuke", "Anaí Lima");
    await pessoa("saindo", "Ana Saindo", "deletion_requested_at = NOW(3)");
    await pessoa("sem_lib", "Ana Fora", "released_at = NULL");

    // Sistema Meu Perfil fora do ar para todos: ninguém.
    await gravarAbertura("todos");
    await gravarSistema("perfil", "todos", false);
    expect(await buscarPessoas("ana")).toEqual([]);

    await gravarSistema("perfil", "todos", true);
    const todos = (await buscarPessoas("ana")).map((p) => p.username).sort();
    expect(todos).toEqual(["naruto_fan", "sasuke", "sem_lib"]); // "saindo" some (exclusão pedida)
    expect((await buscarPessoas("@naruto")).map((p) => p.username)).toEqual(["naruto_fan"]);
    expect(await buscarPessoas("a")).toEqual([]); // 1 letra não busca
    expect(await buscarPessoas("100%")).toEqual([]); // curinga escapado

    await gravarAbertura("lista");
    expect((await buscarPessoas("ana")).map((p) => p.username).sort()).toEqual(["naruto_fan", "sasuke"]); // sem_lib fora
    await gravarAbertura("fechado");
    expect(await buscarPessoas("ana")).toEqual([]);
  });
});
