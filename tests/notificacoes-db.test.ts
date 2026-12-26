import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { createPool, exec, query, setPool, tx } from "~/server/db.server";
import { contarNaoLidas, limparAntigas, linkDe, listarAvisos, marcarLidas, naoLidasPorCategoria, notificar, proximosEpisodios } from "~/server/notificacoes/notificacoes.server";

let server: Awaited<ReturnType<typeof createDB>>;
const A = randomUUID();
const B = randomUUID();
const POST = randomUUID();
const aviso = (u: string, type: string, extra: { message?: string; link?: string; post?: string; lida?: boolean; dias?: number } = {}) =>
  exec("INSERT INTO notifications (id, user_id, type, message, link, post_id, read_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP(3) - INTERVAL ? DAY)", [randomUUID(), u, type, extra.message ?? null, extra.link ?? null, extra.post ?? null, extra.lida ? new Date().toISOString().replace("T", " ").replace("Z", "") : null, extra.dias ?? 0]);

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  setPool(createPool({ ...config, connectionLimit: 4 }));
  for (const [id, em] of [[A, "a@example.com"], [B, "b@example.com"]]) await exec("INSERT INTO users (id, email, status, origin) VALUES (?, ?, 'ativo', 'novo')", [id, em]);
  await exec("INSERT INTO posts (id, post_type, slug, status, title, content_html) VALUES (?, 'news', 'uma-noticia', 'published', 'T', '<p>x</p>')", [POST]);
}, 120_000);
afterAll(async () => {
  await server?.stop();
});

describe("notificações", () => {
  it("lista só as da própria conta, com o endereço certo e texto padrão quando falta mensagem", async () => {
    await aviso(A, "level_reward", { message: "Nível 3 alcançado!", link: "/check-in" });
    await aviso(A, "album_near_complete:one-piece", { message: "Falta só 1 figurinha" });
    await aviso(A, "post_publicado", { post: POST });
    await aviso(B, "level_reward", { message: "da outra conta" });
    const { avisos } = await listarAvisos(A);
    expect(avisos).toHaveLength(3);
    expect(avisos.map((a) => a.link).sort()).toEqual(["/check-in", "/figurinhas/one-piece", "/noticias/uma-noticia"]);
    expect(avisos.find((a) => a.tipo === "post_publicado")?.mensagem).toBe("Você tem um aviso novo.");
    expect(await contarNaoLidas(A)).toBe(3);
    expect(await contarNaoLidas(B)).toBe(1);
  });

  it("marcar uma, marcar todas, e nunca mexe em aviso de outra conta", async () => {
    const { avisos } = await listarAvisos(A);
    expect(await marcarLidas(B, [avisos[0].id])).toBe(0); // id de A usado por B: nada muda
    expect(await marcarLidas(A, [avisos[0].id])).toBe(1);
    expect(await contarNaoLidas(A)).toBe(2);
    expect(await listarAvisos(A, { naoLidas: true })).toMatchObject({ avisos: expect.any(Array) });
    await marcarLidas(A, "todas");
    expect(await contarNaoLidas(A)).toBe(0);
    expect(await contarNaoLidas(B)).toBe(1);
  });

  it("paginação: 'mais' e corte por data", async () => {
    for (let i = 0; i < 5; i++) await aviso(B, "x", { message: `n${i}`, dias: i + 1 });
    const p1 = await listarAvisos(B, { limite: 3 });
    expect(p1.avisos).toHaveLength(3);
    expect(p1.mais).toBe(true);
    const p2 = await listarAvisos(B, { limite: 3, antesDe: p1.avisos.at(-1)!.quando });
    expect(p2.avisos.every((a) => a.quando < p1.avisos.at(-1)!.quando)).toBe(true);
  });

  it("limpeza apaga só os lidos com mais de 90 dias", async () => {
    await aviso(A, "velho_lido", { lida: true, dias: 100 });
    await aviso(A, "velho_nao_lido", { dias: 100 });
    await limparAntigas();
    const tipos = (await query<{ type: string }>("SELECT type FROM notifications WHERE user_id = ?", [A])).map((r) => r.type);
    expect(tipos).toContain("velho_nao_lido");
    expect(tipos).not.toContain("velho_lido");
  });

  it("traz a pessoa, a resposta e a capa; bloqueio esconde a pessoa", async () => {
    const [EU, LIA, CAIO] = [randomUUID(), randomUUID(), randomUUID()];
    for (const [id, nome] of [[EU, "eu"], [LIA, "lia"], [CAIO, "caio"]]) {
      await exec("INSERT INTO users (id, email, status, origin) VALUES (?, ?, 'ativo', 'novo')", [id, `${nome}@example.com`]);
      await exec("INSERT INTO profiles (id, username, display_name) VALUES (?, ?, ?)", [id, nome, nome.toUpperCase()]);
    }
    const [raiz, resposta] = [randomUUID(), randomUUID()];
    await exec("INSERT INTO post_comments (id, post_id, author_id, parent_id, content, created_at) VALUES (?, ?, ?, NULL, 'oi', UTC_TIMESTAMP(3)), (?, ?, ?, ?, 'Também  achei!', UTC_TIMESTAMP(3))", [raiz, POST, EU, resposta, POST, LIA, raiz]);
    await tx((c) => notificar(c, EU, { type: "comentario_resposta", message: "LIA respondeu ao seu comentário em “T”", link: `/noticias/uma-noticia#c-${raiz}`, ator: LIA, post: POST }));
    await exec("INSERT INTO user_follows (follower_id, following_id) VALUES (?, ?)", [CAIO, EU]);
    await tx((c) => notificar(c, EU, { type: `seguiu:${CAIO}`, message: "CAIO começou a te seguir.", link: "/u/caio", ator: CAIO }));
    await exec("INSERT INTO anime_catalog (anilist_id, title, cover_url) VALUES (77, 'Anime', '/media/animes/77.webp')");
    await aviso(EU, "anime_release:77:8:Anime");
    await exec("INSERT INTO notifications (id, user_id, actor_id, type) VALUES (?, ?, ?, 'follow')", [randomUUID(), EU, CAIO]);

    const { avisos } = await listarAvisos(EU);
    const de = (t: string) => avisos.find((x) => x.tipo.startsWith(t))!;
    expect(de("comentario_resposta")).toMatchObject({ ator: { username: "lia" }, fala: "Também achei!" });
    expect(de("seguiu:")).toMatchObject({ ator: { username: "caio", relacao: "te_segue" } });
    expect(de("anime_release")).toMatchObject({ anime: { titulo: "Anime", episodio: 8 }, imagem: "/media/_mini/320/animes/77.webp.webp", link: "/animes/77" });
    expect(de("follow")).toMatchObject({ mensagem: "CAIO começou a te seguir", link: "/u/caio" });
    expect(await naoLidasPorCategoria(EU)).toEqual({ total: 4, pessoas: 3, animes: 1, premios: 0 });
    expect((await listarAvisos(EU, { categoria: "animes" })).avisos).toHaveLength(1);
    expect((await listarAvisos(EU, { categoria: "pessoas" })).avisos).toHaveLength(3);

    await exec("INSERT INTO user_blocks (blocker_id, blocked_id) VALUES (?, ?)", [EU, LIA]);
    expect((await listarAvisos(EU)).avisos.find((x) => x.tipo === "comentario_resposta")).toMatchObject({ ator: null, fala: null });
    await exec("DELETE FROM user_blocks WHERE blocker_id = ?", [EU]);

    // Migration 078: preenche quem gerou nos avisos que já existiam.
    await exec("INSERT INTO room_interactions (from_user, to_user, kind) VALUES (?, ?, 'oi')", [LIA, EU]);
    await exec("INSERT INTO notifications (id, user_id, type, message) VALUES (?, ?, 'quarto_interacao:oi', 'LIA te deu um oi')", [randomUUID(), EU]);
    await exec("UPDATE notifications SET actor_id = NULL, post_id = NULL WHERE user_id = ? AND type <> 'follow'", [EU]);
    for (const sql of readFileSync("db/migrations/078_avisos_autor.sql", "utf8").replace(/^--.*$/gm, "").split(";").map((x) => x.trim()).filter(Boolean)) await exec(sql);
    const depois = await query<{ type: string; actor_id: string | null }>("SELECT type, actor_id FROM notifications WHERE user_id = ?", [EU]);
    const quem = (t: string) => depois.find((x) => x.type.startsWith(t))?.actor_id;
    expect([quem("seguiu:"), quem("comentario_resposta"), quem("quarto_interacao:"), quem("anime_release")]).toEqual([CAIO, LIA, LIA, null]);
  });

  it("próximos episódios: só dos animes que a pessoa segue e do que ainda vai sair", async () => {
    await exec("INSERT INTO anime_catalog (anilist_id, title) VALUES (78, 'Outro')");
    await exec("INSERT INTO anime_follows (id, user_id, anime_id, title) VALUES (?, ?, 77, 'Anime')", [randomUUID(), A]);
    await exec("INSERT INTO anime_airing (anilist_id, episode, airing_at) VALUES (77, 8, UTC_TIMESTAMP(3) - INTERVAL 1 HOUR), (77, 9, UTC_TIMESTAMP(3) + INTERVAL 2 HOUR), (78, 1, UTC_TIMESTAMP(3) + INTERVAL 1 HOUR)");
    expect((await proximosEpisodios(A)).map((e) => [e.id, e.episodio])).toEqual([[77, 9]]);
  });

  it("linkDe recusa endereço externo", () => {
    expect(linkDe({ type: "x", link: "https://mau.com" })).toBeNull();
    expect(linkDe({ type: "x", link: "//mau.com" })).toBeNull();
  });
});
