// A página de busca: o que cada aba acha, o anime em destaque e o que fica de fora.
import { randomUUID } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { buscar, quisDizer } from "~/server/busca.server";
import { clearCache } from "~/server/cache.server";
import { gravarAbertura } from "~/server/auth/abertura.server";
import { createPool, exec, setPool } from "~/server/db.server";
import { buscarPessoas } from "~/server/perfil/busca.server";
import { gravarSistema } from "~/server/sistemas/sistemas.server";

let server: Awaited<ReturnType<typeof createDB>>;
const post = (tipo: string, titulo: string, dias = 1) =>
  exec("INSERT INTO posts (id, post_type, slug, status, title, excerpt, content_html, published_at) VALUES (?, ?, ?, 'published', ?, '', '<p>x</p>', UTC_TIMESTAMP(3) - INTERVAL ? DAY)", [randomUUID(), tipo, randomUUID(), titulo, dias]);
const anime = (id: number, titulo: string, ingles: string | null, pop: number, adulto = 0) =>
  exec("INSERT INTO anime_catalog (anilist_id, title, title_english, popularity, is_adult) VALUES (?, ?, ?, ?, ?)", [id, titulo, ingles, pop, adulto]);
const album = (slug: string, nome: string, rascunho = 0) =>
  exec("INSERT INTO sticker_albums (id, slug, name, draft, created_at, updated_at) VALUES (?, ?, ?, ?, NOW(3), NOW(3))", [randomUUID(), slug, nome, rascunho]);

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  Object.assign(process.env, { DB_NAME: server.dbName, DB_USER: server.username });
  setPool(createPool({ ...config, connectionLimit: 6 }));
  for (let i = 0; i < 30; i++) await post("news", `One Piece: notícia ${i}`, i + 1);
  await post("article", "Guia de One Piece");
  await post("news", "One Piece do futuro", -1);
  await anime(1, "ONE PIECE FILM: RED", null, 900);
  await anime(2, "ONE PIECE", "ONE PIECE", 500);
  await anime(3, "Kimetsu no Yaiba", "Demon Slayer", 800);
  await anime(4, "One Piece adulto", null, 999, 1);
  await exec("DELETE FROM sticker_albums");
  await album("one-piece", "One Piece");
  await album("one-piece-2", "One Piece secreto", 1);
  const id = randomUUID();
  await exec("INSERT INTO users (id, email, status, origin) VALUES (?, 'a@example.com', 'ativo', 'novo')", [id]);
  await exec("INSERT INTO profiles (id, username, display_name) VALUES (?, 'ana_otaku', 'Ana')", [id]);
  await gravarAbertura("todos");
  await gravarSistema("perfil", "todos", true);
  await gravarSistema("figurinhas", "todos", true);
}, 120_000);
beforeEach(() => clearCache());
afterAll(async () => {
  setPool(undefined);
  await server?.stop();
});

describe("buscar", () => {
  it("junta tudo, com o nome igual em destaque e sem repetir na lista", async () => {
    const r = await buscar("one piece", "tudo", 1);
    expect(r.total).toEqual({ noticias: 30, artigos: 1, animes: 2, albuns: 1, pessoas: 0 });
    expect(r.destaque?.id).toBe(2);
    expect(r.albumDoDestaque?.slug).toBe("one-piece");
    expect(r.animes.map((a) => a.id)).toEqual([1]);
    expect(r.posts).toHaveLength(8);
  });
  it("cada aba traz só o que é dela, com páginas", async () => {
    const n = await buscar("one piece", "noticias", 2);
    expect([n.posts.length, n.pagina, n.paginas, n.animes.length, n.albuns.length]).toEqual([6, 2, 2, 0, 0]);
    expect((await buscar("one piece", "artigos", 1)).posts).toHaveLength(1);
    expect((await buscar("one piece", "animes", 9)).animes.map((a) => a.id)).toEqual([2, 1]);
  });
  it("acha pelo nome em inglês e com palavras puladas", async () => {
    expect((await buscar("demon slayer", "tudo", 1)).destaque?.id).toBe(3);
    expect((await buscar("kimetsu yaiba", "animes", 1)).animes.map((a) => a.id)).toEqual([3]);
  });
  it("sistema de figurinhas fechado: nenhum álbum", async () => {
    await gravarSistema("figurinhas", "todos", false);
    expect((await buscar("one piece", "tudo", 1)).total.albuns).toBe(0);
    await gravarSistema("figurinhas", "todos", true);
  });
  it("sugere o nome certo", async () => expect(await quisDizer("kimetsu no yaeba")).toBe("Kimetsu no Yaiba"));
});

it("pessoas com sublinhado no @ aparecem, e o sublinhado não vira curinga", async () => {
  expect((await buscarPessoas("ana_ot")).map((p) => p.username)).toEqual(["ana_otaku"]);
  expect(await buscarPessoas("a_a")).toEqual([]);
});
