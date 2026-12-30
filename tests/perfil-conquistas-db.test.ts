// Conquistas e gosto no perfil, com banco: o que fica escondido, a escolha do dono e a rota. docs/plano-coluna-perfil.md.
import { randomUUID } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { createPool, exec, setPool } from "~/server/db.server";
import { conquistasDoPerfil, fixarConquistas, gostoDoPerfil, meusFavoritos } from "~/server/perfil/conquistas.server";

let server: Awaited<ReturnType<typeof createDB>>;
const eu = randomUUID();
const ids: Record<string, string> = {};

async function conquista(slug: string, rarity: string, tipo: string, secreta = 0, ganha = true) {
  ids[slug] = randomUUID();
  await exec("INSERT INTO achievements (id, slug, name, description, category, rarity, icon, xp_reward, coin_reward, requirement_type, requirement_value, is_secret) VALUES (?,?,?,?,'geral',?,'Star',0,0,?,1,?)", [ids[slug], slug, slug, "texto", rarity, tipo, secreta]);
  if (ganha) await exec("INSERT INTO user_achievements (id, user_id, achievement_id, earned_at) VALUES (?,?,?,UTC_TIMESTAMP(3))", [randomUUID(), eu, ids[slug]]);
}

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  setPool(createPool({ ...config, connectionLimit: 4 }));
  await exec("INSERT INTO users (id, email, status, origin) VALUES (?, ?, 'ativo', 'novo')", [eu, "eu@example.com"]);
  await exec("INSERT INTO profiles (id, username, display_name) VALUES (?, 'eu_c', 'Eu')", [eu]);
}, 120_000);
afterAll(async () => {
  setPool(undefined);
  await server?.stop();
});

describe("conquistas no perfil", () => {
  it("esconde saldo, gasto, clã e secretas; mostra as mais raras primeiro", async () => {
    await conquista("leitor", "comum", "posts_read");
    await conquista("fundador", "lendario", "event_founders_legacy");
    for (const [s, t] of [["ap", "total_coins_earned"], ["rubi", "rubis_spent"], ["cla", "joined_clan"], ["cla2", "clan_loyalty_days"], ["concurso", "room_contest_wins"]]) await conquista(s, "epico", t);
    await conquista("secreta", "epico", "konami", 1);
    await conquista("nao-tenho", "raro", "posts_read", 0, false);
    expect((await conquistasDoPerfil(eu)).map((c) => c.nome)).toEqual(["fundador", "leitor"]);
  });
  it("o dono escolhe só entre as que aparecem, até 4; lista vazia volta ao padrão", async () => {
    for (const s of ["ap", "secreta", "nao-tenho"]) expect(await fixarConquistas(eu, [ids[s]]), s).toMatchObject({ ok: false });
    expect(await fixarConquistas(eu, ["1", "2", "3", "4", "5"])).toMatchObject({ ok: false, erro: expect.stringContaining("máximo 4") });
    expect(await fixarConquistas(eu, [ids.leitor])).toMatchObject({ ok: true, conquistas: [{ nome: "leitor" }, { nome: "fundador" }] });
    expect(await fixarConquistas(eu, [])).toMatchObject({ ok: true, conquistas: [{ nome: "fundador" }, { nome: "leitor" }] });
  });
  it("gosto sai dos gêneros do catálogo, em português", async () => {
    expect(await gostoDoPerfil(eu)).toBeNull();
    for (const [id, g] of [[1, ["Action", "Drama"]], [2, ["Action"]], [3, ["Action", "Sci-Fi"]]] as const) {
      await exec("INSERT INTO anime_catalog (anilist_id, title, genres) VALUES (?,?,?)", [id, `A${id}`, JSON.stringify(g)]);
      await exec("INSERT INTO anime_favorites (user_id, anime_id, title) VALUES (?,?,?)", [eu, id, `A${id}`]);
    }
    expect(await gostoDoPerfil(eu)).toEqual({ total: 3, generos: [{ nome: "Ação", vezes: 3 }, { nome: "Drama", vezes: 1 }, { nome: "Ficção científica", vezes: 1 }] });
    expect((await meusFavoritos(eu)).sort()).toEqual([1, 2, 3]);
  });
});
