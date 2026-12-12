// Junção das fontes de "Pessoas para conhecer" e as consultas com banco (docs/plano-quarto-amizades-retorno.md, fatia 6).
import { randomUUID } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { juntarSugestoes, type Sugestao } from "~/lib/social/sugestoes";
import { createPool, exec, setPool } from "~/server/db.server";
import { bloquear } from "~/server/social/bloqueio.server";
import { sugestoesPara } from "~/server/social/sugestoes.server";

const s = (id: string, motivo: string): Sugestao => ({ id, motivo, nome: id, username: id, retrato: null });
let server: Awaited<ReturnType<typeof createDB>>;

async function conta(username: string, privacidade = "todos") {
  const id = randomUUID();
  await exec("INSERT INTO users (id, email, status, origin) VALUES (?, ?, 'ativo', 'novo')", [id, `${id}@example.com`]);
  await exec("INSERT INTO profiles (id, username, display_name, interact_privacy) VALUES (?, ?, ?, ?)", [id, username, username, privacidade]);
  return id;
}

const segue = (a: string, b: string) => exec("INSERT INTO user_follows (follower_id, following_id) VALUES (?, ?)", [a, b]);
const favorito = (u: string, anime: number) => exec("INSERT INTO anime_favorites (user_id, anime_id, title) VALUES (?, ?, ?)", [u, anime, `Anime ${anime}`]);

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  setPool(createPool({ ...config, connectionLimit: 6 }));
}, 120_000);
afterAll(async () => {
  setPool(undefined);
  await server?.stop();
});

describe("juntarSugestoes", () => {
  it("mantém a ordem das fontes, sem repetir, até o limite", () => {
    const r = juntarSugestoes([[s("a", "Te segue")], [s("a", "Interagiu"), s("b", "Interagiu"), s("c", "Interagiu")]], 2);
    expect(r.map((x) => [x.id, x.motivo])).toEqual([["a", "Te segue"], ["b", "Interagiu"]]);
  });
});

describe("sugestoesPara", () => {
  it("cada fonte com o seu motivo; fora quem já sigo, quem está bloqueado e quem só aceita amigos", async () => {
    const eu = await conta("eu_s");
    const [fa, amigo, comum, gosto, seguido, chato, fechado] = [await conta("fa_s", "amigos"), await conta("amigo_s"), await conta("comum_s"), await conta("gosto_s"), await conta("seguido_s"), await conta("chato_s"), await conta("fechado_s", "amigos")];
    await segue(fa, eu); // te segue (aparece mesmo com privacidade fechada)
    await segue(eu, amigo);
    await segue(amigo, eu);
    await segue(amigo, comum);
    await segue(comum, amigo); // amigo do amigo
    for (const anime of [1, 2]) {
      await favorito(eu, anime);
      await favorito(gosto, anime);
      await favorito(seguido, anime);
      await favorito(chato, anime);
      await favorito(fechado, anime);
    }
    await segue(eu, seguido);
    await bloquear(eu, chato);
    expect((await sugestoesPara(eu)).map((x) => [x.username, x.motivo])).toEqual([
      ["fa_s", "Te segue"],
      ["comum_s", "1 amigo em comum"],
      ["gosto_s", "Também ama Anime 1"],
    ]);
  });
});
