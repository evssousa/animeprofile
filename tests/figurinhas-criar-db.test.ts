// Painel: criar álbum em rascunho, enviar figurinha, publicar e excluir. Rascunho não pode vazar para o site nem para o sorteio.
import { randomUUID } from "node:crypto";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createDB } from "mysql-memory-server";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { createPool, exec, query, setPool } from "~/server/db.server";
import { alternarSorteio, figurinhasDoAlbum, ordenarFigurinhas, resumoFigurinhas } from "~/server/stickers/admin-figurinhas.server";
import { criarAlbum, editarAlbum, excluirFigurinha, excluirRascunho, novaFigurinha, publicarAlbum, salvarImagemFigurinha } from "~/server/stickers/figurinhas-criar.server";
import { albumsForSitemap, collectionTeaser, getAlbum, listAlbums } from "~/server/stickers/stickers.server";

let server: Awaited<ReturnType<typeof createDB>>;
let pasta: string;
const env = { ...process.env };
const foto = async (w: number, h: number) => new File([new Uint8Array(await sharp({ create: { width: w, height: h, channels: 3, background: "#a33" } }).png().toBuffer())], "gojo.png", { type: "image/png" });
const dados = (nome: string, anilist = "") => ({ nome, descricao: "", anilist });

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  Object.assign(process.env, { DB_NAME: server.dbName, DB_USER: server.username });
  setPool(createPool({ ...config, connectionLimit: 4 }));
  pasta = await mkdtemp(join(tmpdir(), "ap-figs-"));
  process.env.MEDIA_DIR = pasta;
}, 120_000);
afterAll(async () => {
  process.env = env;
  setPool(undefined);
  await server?.stop();
  await rm(pasta, { recursive: true, force: true });
});

async function album(nome: string) {
  const r = await criarAlbum(dados(nome));
  if (!r.ok) throw new Error(r.erro);
  return r.id;
}
async function imagem() {
  const r = await salvarImagemFigurinha(await foto(900, 1200));
  if (!r.ok) throw new Error(r.erro);
  return r;
}

const nova = async (id: string, nome: string, img: Awaited<ReturnType<typeof imagem>>) => (await novaFigurinha(id, { nome, raridade: "comum", noSorteio: true }, img))!;

describe("álbum novo no painel", () => {
  it("rascunho não aparece no site; publicar liga o álbum e o sorteio", async () => {
    const id = await album("Jujutsu Kaisen");
    expect(await publicarAlbum(id)).toMatchObject({ ok: false });
    const img = await imagem();
    for (const [nome, raridade] of [["Gojo", "lendario"], ["Yuji", "comum"]]) expect(await novaFigurinha(id, { nome, raridade, noSorteio: true }, img)).toBeTruthy();
    const f = (await figurinhasDoAlbum(id))!;
    expect(f.album.draft).toBe(true);
    expect(f.figurinhas.map((x) => [x.name, x.numero, x.active])).toEqual([["Gojo", 1, false], ["Yuji", 2, false]]);
    await alternarSorteio(f.figurinhas[0].id, true); // em rascunho não faz nada
    expect((await figurinhasDoAlbum(id))!.figurinhas[0].active).toBe(false);
    expect(await getAlbum("jujutsu-kaisen")).toBeNull();
    expect(await listAlbums()).toHaveLength(0);
    expect(await albumsForSitemap()).toHaveLength(0);
    expect((await collectionTeaser()).stickers).toBe(0);
    expect((await resumoFigurinhas()).albuns[0]).toMatchObject({ rascunho: true });

    expect(await publicarAlbum(id)).toEqual({ ok: true });
    expect((await getAlbum("jujutsu-kaisen"))!.stickers.every((s) => s.active)).toBe(true);
    await alternarSorteio(f.figurinhas[1].id, false);
    expect(await publicarAlbum(id)).toMatchObject({ ok: false }); // não religa a que saiu do sorteio
    expect((await figurinhasDoAlbum(id))!.figurinhas[1].active).toBe(false);
    expect(await excluirRascunho(id)).toMatchObject({ ok: false });
  });

  it("em álbum publicado, a nova cai no fim, mesmo quando há figurinha sem ordem", async () => {
    const id = await album("Ordem");
    const img = await imagem();
    await novaFigurinha(id, { nome: "A", raridade: "comum", noSorteio: true }, img);
    await publicarAlbum(id);
    await exec("INSERT INTO sticker_catalog (id, album_id, name, rarity, xp, active, created_at, updated_at) VALUES ('sem-ordem', ?, 'B', 'comum', 5, 1, UTC_TIMESTAMP(3) - INTERVAL 1 DAY, UTC_TIMESTAMP(3))", [id]);
    await novaFigurinha(id, { nome: "C", raridade: "raro", noSorteio: false }, img);
    expect((await figurinhasDoAlbum(id))!.figurinhas.map((x) => [x.name, x.active])).toEqual([["A", true], ["B", true], ["C", false]]);
  });

  it("endereço repetido ganha número; anime aceita o endereço da página", async () => {
    const a = await album("Dan Da Dan");
    const b = await album("Dan Da Dan");
    expect((await figurinhasDoAlbum(a))!.album.slug).toBe("dan-da-dan");
    expect((await figurinhasDoAlbum(b))!.album.slug).toBe("dan-da-dan-2");
    await editarAlbum(a, dados("Dandadan", "https://animeprofile.com.br/animes/171018"));
    expect((await figurinhasDoAlbum(a))!.album).toMatchObject({ name: "Dandadan", slug: "dan-da-dan", anilist_id: 171018 });
    expect(await editarAlbum(a, dados("Dandadan", "não sei"))).toMatchObject({ ok: false });
    expect(await excluirRascunho(b)).toEqual({ ok: true });
    expect(await figurinhasDoAlbum(b)).toBeNull();
  });

  it("figurinha que alguém tem não se exclui", async () => {
    const id = await album("Donos");
    const fig = (await novaFigurinha(id, { nome: "X", raridade: "epico", noSorteio: true }, await imagem()))!;
    const u = randomUUID();
    await exec("INSERT INTO users (id, email, status, origin) VALUES (?, 'x@example.com', 'ativo', 'novo')", [u]);
    await exec("INSERT INTO user_stickers (user_id, sticker_id, count, stars, fragments) VALUES (?, ?, 1, 0, 0)", [u, fig]);
    expect(await excluirFigurinha(fig)).toBe(0);
    await query("DELETE FROM user_stickers WHERE user_id = ?", [u]);
    expect(await excluirFigurinha(fig)).toBe(1);
  });

  it("ordem: os números seguem a ordem gravada; lista que não é o álbum inteiro é recusada", async () => {
    const id = await album("Ordem");
    const img = await imagem();
    const [a, b, c] = [await nova(id, "A", img), await nova(id, "B", img), await nova(id, "C", img)];
    await exec("UPDATE sticker_catalog SET sort_order = NULL WHERE id = ?", [b]);
    expect(await ordenarFigurinhas(id, [c, a, b])).toEqual({ ok: true });
    const nomes = async () => (await figurinhasDoAlbum(id))!.figurinhas.map((x) => `${x.numero}${x.name}`).join(" ");
    expect(await nomes()).toBe("1C 2A 3B");
    for (const ruim of [[], [c, a], [c, a, a], [c, a, randomUUID()]]) expect(await ordenarFigurinhas(id, ruim)).toMatchObject({ ok: false });
    await nova(id, "D", img);
    expect(await nomes()).toBe("1C 2A 3B 4D");
  });

  it("imagem: grava a arte e a miniatura; recusa pequena e arquivo que não é imagem", async () => {
    const r = await imagem();
    expect(r).toMatchObject({ largura: 900, altura: 1200 });
    const nomes = await readdir(join(pasta, "figurinhas"));
    expect(nomes).toContain(r.url.split("/").pop());
    expect(nomes).toContain(r.thumb.split("/").pop());
    expect(await salvarImagemFigurinha(await foto(200, 300))).toMatchObject({ ok: false });
    expect(await salvarImagemFigurinha(new File(["olá, isto é texto"], "a.png", { type: "image/png" }))).toMatchObject({ ok: false });
  });
});
