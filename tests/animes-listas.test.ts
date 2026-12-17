// Favoritar e seguir animes (docs/plano-animes-favoritos-seguir.md): regras com banco de verdade e o aviso de episódio.
import { randomUUID } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { avisoEpisodio, MAX_FAVORITOS } from "~/lib/anime";
import { alternarFavorito, alternarSeguir, avisarEpisodios, estadoAnime, listaFavoritos, listaSeguindo } from "~/server/anime/listas.server";
import { clearCache } from "~/server/cache.server";
import { createPool, exec, query, setPool } from "~/server/db.server";
import { linkDe } from "~/server/notificacoes/notificacoes.server";

describe("texto do aviso", () => {
  it("lê o tipo novo e o do site antigo", () => {
    expect(avisoEpisodio("anime_release:21:1100:One Piece")).toEqual({ mensagem: "Saiu o episódio 1100 de One Piece.", link: "/animes/21" });
    expect(avisoEpisodio("anime_release:5:3:")?.mensagem).toBe("Saiu o episódio 3 de um anime que você segue.");
    expect(avisoEpisodio("album_near_complete:x")).toBeNull();
    expect(linkDe({ type: "anime_release:21:2:X", link: null })).toBe("/animes/21");
  });
});

describe("com banco", () => {
  let server: Awaited<ReturnType<typeof createDB>>;
  const agora = new Date("2026-12-17T18:00:00Z");

  async function conta(status = "ativo") {
    const id = randomUUID();
    await exec("INSERT INTO users (id, email, status, origin) VALUES (?, ?, ?, 'novo')", [id, `${id}@example.com`, status]);
    return id;
  }
  async function sistema(todos: boolean) {
    await exec("INSERT INTO system_config (name, value) VALUES ('sistema.animes-listas', ?) ON DUPLICATE KEY UPDATE value = VALUES(value)", [JSON.stringify({ admin: false, todos })]);
    clearCache();
  }
  const anime = (id: number, title: string, extra: { adulto?: boolean; proximo?: [number, string] } = {}) =>
    exec("INSERT INTO anime_catalog (anilist_id, title, cover_url, format, status, is_adult, next_episode, next_airing_at) VALUES (?,?,?,?,?,?,?,?)", [
      id, title, `https://img/${id}.jpg`, "TV", "RELEASING", extra.adulto ? 1 : 0, extra.proximo?.[0] ?? null, extra.proximo?.[1] ?? null,
    ]);
  const episodio = (id: number, ep: number, quando: string) => exec("INSERT INTO anime_airing (anilist_id, episode, airing_at) VALUES (?,?,?)", [id, ep, quando]);
  const avisos = (userId: string) => query<{ type: string; message: string; link: string }>("SELECT type, message, link FROM notifications WHERE user_id = ? ORDER BY created_at", [userId]);

  beforeAll(async () => {
    server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
    const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
    await migrate(config, () => {});
    setPool(createPool({ ...config, connectionLimit: 4 }));
  }, 120_000);
  afterAll(async () => {
    setPool(undefined);
    await server?.stop();
  });
  beforeEach(async () => {
    await exec("DELETE FROM users");
    await exec("DELETE FROM anime_airing");
    await exec("DELETE FROM anime_catalog");
    await sistema(true);
  });

  it("favorita com título e capa do catálogo, no fim da lista, e tira", async () => {
    const ana = await conta();
    await anime(1, "Frieren");
    await anime(2, "Dandadan");
    await exec("INSERT INTO anime_favorites (user_id, anime_id, title, pinned_position) VALUES (?, 2, 'Dandadan', 1)", [ana]);
    expect(await alternarFavorito(ana, 1, true)).toEqual({ ok: true, ligado: true });
    expect(await alternarFavorito(ana, 1, true)).toEqual({ ok: true, ligado: true }); // repetir não duplica
    expect((await listaFavoritos(ana)).map((a) => [a.id, a.titulo, a.capa])).toEqual([
      [2, "Dandadan", "https://img/2.jpg"],
      [1, "Frieren", "https://img/1.jpg"],
    ]);
    expect(await estadoAnime(ana, 1)).toEqual({ favorito: true, seguindo: false });
    expect(await alternarFavorito(ana, 1, false)).toEqual({ ok: true, ligado: false });
    expect(await estadoAnime(ana, 1)).toEqual({ favorito: false, seguindo: false });
  });

  it("recusa anime fora do catálogo, adulto e passar do teto", async () => {
    const ana = await conta();
    await anime(3, "Adulto", { adulto: true });
    expect((await alternarFavorito(ana, 999, true)).ok).toBe(false);
    expect((await alternarSeguir(ana, 3, true)).ok).toBe(false);
    for (let i = 0; i < MAX_FAVORITOS; i++) await exec("INSERT INTO anime_favorites (user_id, anime_id, title) VALUES (?, ?, 'x')", [ana, 10_000 + i]);
    await anime(4, "Novo");
    const r = await alternarFavorito(ana, 4, true);
    expect(r.ok).toBe(false);
  });

  it("seguindo lista primeiro o episódio mais próximo", async () => {
    const ana = await conta();
    await anime(1, "Sem data");
    await anime(2, "Depois", { proximo: [5, "2026-12-20 12:00:00"] });
    await anime(3, "Antes", { proximo: [8, "2026-12-18 12:00:00"] });
    for (const id of [1, 2, 3]) await alternarSeguir(ana, id, true);
    const l = await listaSeguindo(ana);
    expect(l.map((a) => a.titulo)).toEqual(["Antes", "Depois", "Sem data"]);
    expect(l[0].proximo).toEqual({ episodio: 8, quando: "2026-12-18T12:00:00.000Z" });
  });

  it("avisa quem segue uma vez por episódio, só o que já saiu na janela e só conta ativa", async () => {
    const ana = await conta();
    const bia = await conta();
    const susp = await conta("suspenso");
    await anime(1, "Frieren");
    await anime(2, "Ninguém segue");
    for (const u of [ana, bia, susp]) await alternarSeguir(u, 1, true);
    await alternarSeguir(bia, 2, false);
    await episodio(1, 10, "2026-12-17 17:30:00"); // saiu há 30 min
    await episodio(1, 11, "2026-12-24 17:30:00"); // futuro
    await episodio(1, 9, "2026-12-16 17:30:00"); // velho demais (24 h)
    await episodio(2, 4, "2026-12-17 17:00:00"); // ninguém segue
    expect(await avisarEpisodios(agora)).toEqual({ episodios: 1, avisos: 2 });
    expect(await avisos(ana)).toEqual([{ type: "anime_release:1:10:Frieren", message: "Saiu o episódio 10 de Frieren.", link: "/animes/1" }]);
    expect(await avisos(susp)).toEqual([]);
    expect(await avisarEpisodios(agora)).toEqual({ episodios: 0, avisos: 0 }); // não repete
    expect(await avisos(bia)).toHaveLength(1);
  });

  it("com o sistema desligado não avisa ninguém (e não guarda para depois)", async () => {
    const ana = await conta();
    await anime(1, "Frieren");
    await alternarSeguir(ana, 1, true);
    await episodio(1, 10, "2026-12-17 17:30:00");
    await sistema(false);
    expect(await avisarEpisodios(agora)).toEqual({ episodios: 1, avisos: 0 });
    await sistema(true);
    expect(await avisarEpisodios(agora)).toEqual({ episodios: 0, avisos: 0 });
    expect(await avisos(ana)).toEqual([]);
  });
});
