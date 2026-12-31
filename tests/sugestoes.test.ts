// Junção das fontes de "Pessoas para conhecer" e as consultas com banco (docs/plano-quarto-amizades-retorno.md, fatia 6).
import { randomUUID } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { franquia } from "~/lib/franquia";
import { juntarSugestoes, type Sugestao } from "~/lib/social/sugestoes";
import { createPool, exec, setPool } from "~/server/db.server";
import { bloquear } from "~/server/social/bloqueio.server";
import { definirNasSugestoes } from "~/server/perfil/privacidade.server";
import { ordenarPorVistos } from "~/components/social/usar-vistos";
import { animesParaEscolher, pessoasComDetalhes, pessoasDaChegada, pessoasParaConhecer } from "~/server/social/chegada.server";
import { recemChegados, sugestoesPara } from "~/server/social/sugestoes.server";

const s = (id: string, motivo: string): Sugestao => ({ id, motivo, nome: id, username: id, retrato: null });
let server: Awaited<ReturnType<typeof createDB>>;

async function conta(username: string, privacidade = "todos") {
  const id = randomUUID();
  await exec("INSERT INTO users (id, email, status, origin) VALUES (?, ?, 'ativo', 'novo')", [id, `${id}@example.com`]);
  await exec("INSERT INTO profiles (id, username, display_name, interact_privacy) VALUES (?, ?, ?, ?)", [id, username, username, privacidade]);
  return id;
}

const segue = (a: string, b: string) => exec("INSERT INTO user_follows (follower_id, following_id) VALUES (?, ?)", [a, b]);
const favorito = (u: string, anime: number) => exec("INSERT INTO anime_favorites (user_id, anime_id, title) VALUES (?, ?, ?)", [u, anime, ["", "Lua Clara", "Rio Fundo", "Lua Clara 2nd Season", "Torre Alta"][anime]]);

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
      ["gosto_s", "Vocês amam 2 animes iguais"],
    ]);
  });
});

describe("chegada", () => {
  it("a mesma obra em outra temporada conta, e quem pede para sair não aparece", async () => {
    const [eu, outra] = [await conta("eu_t"), await conta("outra_t")];
    await favorito(eu, 1);
    await favorito(outra, 3); // 2ª temporada da mesma obra
    expect((await sugestoesPara(eu)).find((x) => x.username === "outra_t")?.motivo).toBe("Também ama Lua Clara");
    await definirNasSugestoes(outra, false);
    expect((await sugestoesPara(eu)).some((x) => x.username === "outra_t")).toBe(false);
    await definirNasSugestoes(outra, true);
    expect((await sugestoesPara(eu)).some((x) => x.username === "outra_t")).toBe(true);
  });

  it("acabou de chegar: só com foto e anime favorito, com o dia; a janela guarda lugar para eles", async () => {
    const eu = await conta("eu_n");
    await favorito(eu, 4);
    const [pronta, semFoto, semAnime, antiga] = [await conta("pronta_n"), await conta("semfoto_n"), await conta("semanime_n"), await conta("antiga_n")];
    for (const id of [pronta, semAnime, antiga]) await exec("UPDATE profiles SET avatar_url = '/media/x.webp' WHERE id = ?", [id]);
    for (const id of [pronta, semFoto, antiga]) await favorito(id, 2);
    await exec("UPDATE users SET created_at = UTC_TIMESTAMP(3) WHERE id IN (?)", [[pronta, semFoto, semAnime]]);
    await exec("UPDATE users SET created_at = UTC_TIMESTAMP(3) - INTERVAL 60 DAY WHERE id = ?", [antiga]);
    expect((await recemChegados(eu)).map((x) => [x.username, x.motivo])).toEqual([["pronta_n", "Chegou hoje"]]);
    for (let n = 0; n < 7; n++) await favorito(await conta(`fa${n}_n`), 4);
    const lista = await pessoasDaChegada(eu);
    expect(lista).toHaveLength(6);
    expect(lista.at(-1)).toMatchObject({ username: "pronta_n", motivo: "Chegou hoje", foto: "/media/x.webp", relacao: "nenhuma" });
    expect(lista[0]!.motivo).toBe("Também ama Torre Alta");
  });

  it("pessoas para conhecer: uma lista só, sem repetir, e quem já me segue vem marcado", async () => {
    const [eu, nova] = [await conta("eu_p"), await conta("nova_p")];
    await favorito(nova, 2);
    await exec("UPDATE profiles SET avatar_url = '/media/n.webp' WHERE id = ?", [nova]);
    await exec("UPDATE users SET created_at = UTC_TIMESTAMP(3) WHERE id = ?", [nova]);
    await segue(nova, eu);
    const lista = await pessoasParaConhecer(eu);
    expect(lista.filter((p) => p.username === "nova_p")).toMatchObject([{ motivo: "Te segue", relacao: "te_segue", foto: "/media/n.webp" }]);
    expect(new Set(lista.map((p) => p.username)).size).toBe(lista.length);
    await exec("UPDATE profiles SET bio = 'Oi!' WHERE id = ?", [nova]);
    const completa = (await pessoasComDetalhes(eu)).find((p) => p.username === "nova_p");
    expect(completa).toMatchObject({ motivo: "Te segue", bio: "Oi!", nivel: 1, capa: null });
    expect(JSON.stringify(completa)).not.toContain(nova); // o id não vai para o navegador
    await segue(eu, nova);
    expect((await pessoasParaConhecer(eu)).some((p) => p.username === "nova_p")).toBe(false);
  });

  it("o resto da comunidade entra com um motivo verdadeiro; perfil vazio e quem saiu das sugestões, não", async () => {
    const [eu, comAnime, soFoto, vazia, saiu] = [await conta("eu_c"), await conta("canime_c"), await conta("sofoto_c"), await conta("vazia_c"), await conta("saiu_c")];
    for (const id of [soFoto, saiu]) await exec("UPDATE profiles SET avatar_url = '/media/x.webp' WHERE id = ?", [id]);
    await exec("UPDATE users SET created_at = '2026-04-10 12:00:00' WHERE id IN (?)", [[comAnime, soFoto, vazia, saiu]]);
    await favorito(comAnime, 2);
    await definirNasSugestoes(saiu, false);
    const motivo = Object.fromEntries((await pessoasParaConhecer(eu)).filter((p) => p.username.endsWith("_c")).map((p) => [p.username, p.motivo]));
    expect(motivo).toEqual({ canime_c: "Ama Rio Fundo", sofoto_c: "Por aqui desde abril de 2026" });
  });

  it("quem ainda não apareceu vem antes; depois, quem apareceu há mais tempo", () => {
    const l = ["a", "b", "c", "d"].map((username) => ({ username }));
    expect(ordenarPorVistos(l, { a: 20, c: 10 }).map((p) => p.username)).toEqual(["b", "d", "c", "a"]);
  });

  it("animes para escolher: um por obra, sem adulto e sem capa vazia", async () => {
    const p = (id: number, t: string, pop: number, capa: string | null = "https://x/c.jpg", adulto = 0) =>
      exec("INSERT INTO anime_catalog (anilist_id, title, cover_url, popularity, is_adult, synced_at) VALUES (?, ?, ?, ?, ?, UTC_TIMESTAMP())", [id, t, capa, pop, adulto]);
    await p(1, "Lua Clara", 90);
    await p(3, "Lua Clara 2nd Season", 80);
    await p(5, "Sem Capa", 70, null);
    await p(6, "Adulto", 60, "https://x/c.jpg", 1);
    await p(2, "Rio Fundo", 50);
    const eu = await conta("eu_a");
    await favorito(eu, 1);
    const r = await animesParaEscolher(eu);
    expect(r.animes.map((a) => a.titulo)).toEqual(["Lua Clara", "Rio Fundo"]);
    expect(r.escolhidos.map((a) => a.id)).toEqual([1]);
  });
});

describe("franquia", () => {
  it("tira temporada, parte e subtítulo, sem estragar nome curto", () => {
    expect(["BLEACH: Sennen Kessen-hen", "Shingeki no Kyojin Season 3 Part 2", "Shingeki no Kyojin: The Final Season", "Boku no Hero Academia 2", "Mushoku Tensei III: Isekai", "Re:Zero kara Hajimeru 4th Season", "Mob Psycho 100", "86", "HUNTER×HUNTER (2011)"].map(franquia))
      .toEqual(["BLEACH", "Shingeki no Kyojin", "Shingeki no Kyojin", "Boku no Hero Academia", "Mushoku Tensei", "Re:Zero kara Hajimeru", "Mob Psycho 100", "86", "HUNTER×HUNTER"]);
  });
});
