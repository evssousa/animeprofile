// Quarto otaku: migration 023 e o catálogo (importar kit, listar, salvar, duplicar, status e apagar).
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { createPool, exec, query, setPool } from "~/server/db.server";
import { apagarItem, duplicarItem, importarKitMoveis, listarItens, mudarStatus, obterItem, salvarItem, salvarMiniatura } from "~/server/mundo/catalogo.server";
import { KIT_MOVEIS } from "~/lib/mundo/kit-moveis";

let server: Awaited<ReturnType<typeof createDB>>;

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  setPool(createPool({ ...config, connectionLimit: 4 }));
}, 120_000);

afterAll(async () => {
  await server?.stop();
});

const novo = (extra: Record<string, unknown> = {}) => ({
  slug: "pufe-teste", name: "Pufe teste", kind: "movel", slot: null, category: "sofa", collection: "magia", placement: "chao", w: 1, d: 1, h: 1,
  freeColors: false, imageUrl: null, price: 100, currency: "coins", status: "draft", starter: false,
  model: { v: 1, variantes: [{ nome: "A", cor1: "#4fb3e8" }], partes: [{ f: "esfera", p: [0, 0.2, 0], s: [0.4, 0.38, 0.4], c: "cor1" }] },
  ...extra,
});

describe("catálogo do mundo", () => {
  it("importa o kit uma vez só", async () => {
    expect(await importarKitMoveis()).toBe(KIT_MOVEIS.length);
    expect(await importarKitMoveis()).toBe(0);
    const r = await listarItens({ tipo: "movel" });
    expect(r.contagem.todos).toBe(24);
    expect(r.porTipo.movel).toBe(24);
    expect(r.itens.every((i) => i.thumbUrl === null)).toBe(true);
  });

  it("filtra por categoria, coleção e busca", async () => {
    expect((await listarItens({ tipo: "movel", categoria: "cama" })).itens.map((i) => i.slug).sort()).toEqual(["cama-onigiri", "futon"]);
    expect((await listarItens({ tipo: "movel", colecao: "mecha" })).itens).toHaveLength(2);
    expect((await listarItens({ tipo: "movel", q: "sakura" })).itens.length).toBeGreaterThanOrEqual(2);
  });

  it("salva, recusa endereço repetido e móvel fora do tamanho", async () => {
    const r = await salvarItem(novo());
    expect(r.ok).toBe(true);
    expect(await salvarItem(novo())).toMatchObject({ ok: false, erro: expect.stringMatching(/endereço/) });
    expect(await salvarItem(novo({ slug: "grande", w: 1, model: { v: 1, variantes: [{ nome: "A", cor1: "#4fb3e8" }], partes: [{ f: "caixa", p: [0, 0.2, 0], s: [1.2, 0.4, 0.4], rr: 0.05, c: "cor1" }] } }))).toMatchObject({ ok: false, erro: expect.stringMatching(/largura/) });
    if (!r.ok) return;
    expect(await salvarMiniatura(r.id, "/media/mundo/abc.webp")).toBe(true);
    expect(await salvarItem(novo({ name: "Pufe azul" }), r.id)).toMatchObject({ ok: true });
    const i = await obterItem(r.id);
    expect(i?.name).toBe("Pufe azul");
    expect(i?.thumbUrl).toBe("/media/mundo/abc.webp");
  });

  it("duplica como rascunho, muda status e só apaga rascunho sem uso", async () => {
    const [orig] = await query<{ id: number }>("SELECT id FROM world_items WHERE slug = 'kotatsu'");
    const copia = await duplicarItem(orig.id);
    expect(copia).toBeTruthy();
    const c = await obterItem(copia!);
    expect(c?.slug).toBe("kotatsu-2");
    expect(c?.status).toBe("draft");
    expect(await apagarItem(orig.id)).toBe(false); // à venda
    const { insertId: lugar } = await exec("INSERT INTO places (kind, name) VALUES ('teste', 'Teste')");
    await exec("INSERT INTO place_pieces (place_id, item_id, x, y) VALUES (?, ?, 0, 0)", [lugar, copia]);
    expect(await apagarItem(copia!)).toBe(false); // em uso
    await exec("DELETE FROM place_pieces WHERE item_id = ?", [copia]);
    expect(await apagarItem(copia!)).toBe(true);
    expect(await mudarStatus(orig.id, "hidden")).toBe(true);
    expect((await obterItem(orig.id))?.status).toBe("hidden");
  });
});
