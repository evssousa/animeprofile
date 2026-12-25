// Dados do perfil público com banco de verdade: vitrine, álbuns com capa, animes e a regra de quem aparece.
import { randomUUID } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { createPool, exec, query, setPool } from "~/server/db.server";
import { gravarAbertura } from "~/server/auth/abertura.server";
import { fixarFigurinha, perfilPublico } from "~/server/perfil/perfil.server";

let server: Awaited<ReturnType<typeof createDB>>;
const ALB = randomUUID();

async function conta(username: string, liberada = true) {
  const id = randomUUID();
  await exec("INSERT INTO users (id, email, status, origin, released_at) VALUES (?, ?, 'ativo', 'novo', ?)", [id, `${id}@example.com`, liberada ? new Date() : null]);
  await exec("INSERT INTO profiles (id, username, display_name) VALUES (?, ?, ?)", [id, username, username]);
  return id;
}

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  Object.assign(process.env, { DB_NAME: server.dbName, DB_USER: server.username });
  setPool(createPool({ ...config, connectionLimit: 4 }));
  await exec("INSERT INTO sticker_albums (id, slug, name, cover_url, created_at, updated_at) VALUES (?, 'alb', 'Álbum', '/media/capa.webp', NOW(3), NOW(3))", [ALB]);
  const raridades = ["comum", "comum", "raro", "raro", "epico", "lendario", "comum", "comum"];
  for (const [i, r] of raridades.entries()) await exec("INSERT INTO sticker_catalog (id, album_id, name, rarity, thumb_url, created_at, updated_at) VALUES (?, ?, ?, ?, ?, NOW(3), NOW(3))", [`s${i}`, ALB, `Fig ${i}`, r, `/t${i}.webp`]);
  await gravarAbertura("todos");
}, 120_000);
afterAll(async () => {
  await server?.stop();
});

describe("perfilPublico", () => {
  it("vitrine com 6, as fixadas primeiro; álbum com as mais raras e contagem por raridade", async () => {
    const id = await conta("ana");
    for (let i = 0; i < 8; i++) await exec("INSERT INTO user_stickers (user_id, sticker_id, `count`, favorite, first_obtained_at) VALUES (?, ?, 1, ?, NOW(3))", [id, `s${i}`, i === 0 || i === 1 ? 1 : 0]);
    const p = (await perfilPublico("ana"))!;
    expect(p.vitrine).toHaveLength(6);
    expect(p.vitrine.slice(0, 2).every((v) => v.fixada)).toBe(true);
    expect(p.vitrine[2].raridade).toBe("lendario");
    expect(p.figurinhas.total).toBe(8);
    expect(p.figurinhas.albuns[0]).toMatchObject({ slug: "alb", tem: 8, total: 8 });
    expect(p.figurinhas.albuns[0].raras.map((r) => r.raridade)).toEqual(["lendario", "epico", "raro"]);
    expect(p.figurinhas.raridades).toEqual({ comum: { tem: 4, total: 4 }, raro: { tem: 2, total: 2 }, epico: { tem: 1, total: 1 }, lendario: { tem: 1, total: 1 } });
    expect(p.quarto).toBeNull();
  });

  it("sem figurinhas: vitrine vazia e total 0", async () => {
    await conta("bia");
    const p = (await perfilPublico("bia"))!;
    expect(p.vitrine).toEqual([]);
    expect(p.figurinhas.total).toBe(0);
  });

  it("animes favoritos pela posição fixada", async () => {
    const id = await conta("caio");
    await exec("INSERT INTO anime_favorites (user_id, anime_id, title, pinned_position) VALUES (?, 1, 'Sem posição', NULL), (?, 2, 'Segundo', 2), (?, 3, 'Primeiro', 1)", [id, id, id]);
    const p = (await perfilPublico("caio"))!;
    expect(p.animes.map((a) => a.titulo)).toEqual(["Primeiro", "Segundo", "Sem posição"]);
    expect(p.animes[0].link).toBe("/animes/3");
  });

  it("conta fora da lista não aparece", async () => {
    await conta("duda", false);
    await gravarAbertura("lista");
    expect(await perfilPublico("duda")).toBeNull();
    await gravarAbertura("todos");
  });
});

describe("fixarFigurinha", () => {
  it("recusa figurinha que a pessoa não tem; fixa e desafixa", async () => {
    const id = await conta("eva");
    await exec("INSERT INTO user_stickers (user_id, sticker_id, `count`) VALUES (?, 's0', 1)", [id]);
    expect(await fixarFigurinha(id, "s1", true)).toMatchObject({ ok: false });
    expect(await fixarFigurinha(id, "s0", true)).toEqual({ ok: true });
    expect((await perfilPublico("eva"))!.vitrine[0]).toMatchObject({ id: "s0", fixada: true });
    expect(await fixarFigurinha(id, "s0", false)).toEqual({ ok: true });
    expect((await perfilPublico("eva"))!.vitrine[0].fixada).toBe(false);
  });

  it("não passa de 6, nem com chamadas ao mesmo tempo", async () => {
    const id = await conta("fabio");
    for (let i = 0; i < 8; i++) await exec("INSERT INTO user_stickers (user_id, sticker_id, `count`) VALUES (?, ?, 1)", [id, `s${i}`]);
    const r = await Promise.all(Array.from({ length: 8 }, (_, i) => fixarFigurinha(id, `s${i}`, true)));
    expect(r.filter((x) => x.ok)).toHaveLength(6);
    const [n] = await query<{ n: number }>("SELECT COUNT(*) n FROM user_stickers WHERE user_id = ? AND favorite = 1", [id]);
    expect(Number(n.n)).toBe(6);
  });
});

describe("perfilPublico: sobre mim e catálogo", () => {
  it("traz o texto longo, o local e o total do catálogo ativo", async () => {
    const id = await conta("gabi");
    await exec("UPDATE profiles SET personal_bio = ' Oi! ', location = 'Fortaleza' WHERE id = ?", [id]);
    const p = (await perfilPublico("gabi"))!;
    expect(p.sobre).toBe("Oi!");
    expect(p.local).toBe("Fortaleza");
    expect(p.figurinhas.catalogo).toBe(8);
  });
});
