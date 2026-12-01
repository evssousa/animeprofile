// Quarto otaku: migration 023 e o catálogo (importar kit, listar, salvar, duplicar, status e apagar).
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { createPool, exec, query, setPool } from "~/server/db.server";
import { apagarItem, duplicarItem, importarKitMoveis, importarKitVestiveis, listarItens, mudarStatus, obterItem, salvarItem, salvarMiniatura } from "~/server/mundo/catalogo.server";
import { obterBonecoTeste, salvarBonecoTeste } from "~/server/mundo/avatares.server";
import { apagarModelo, copiarLugar, criarModelo, listarModelos, mudarStatusModelo, obterLugarPainel, obterLugarTeste, salvarFotoLugar, salvarLugar } from "~/server/mundo/lugares.server";
import { ESTILO_PADRAO } from "~/lib/mundo/lugar";
import { criarQuartoDoUsuario, darItem, inventarioDoUsuario, obterQuartoDoUsuario, opcoesIniciais, resumoMundo, salvarQuartoDoUsuario, tirarItem, usuarioParaPrevia } from "~/server/mundo/usuario.server";
import { obterBonecoDoUsuario, salvarBonecoDoUsuario, salvarRostoDoUsuario } from "~/server/mundo/avatares.server";
import { itensParaUsuario } from "~/server/mundo/catalogo.server";
import { lookPadrao, vestir } from "~/lib/mundo/avatar";
import { KIT_VESTIVEIS } from "~/lib/mundo/kit-vestiveis";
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
    expect(r.contagem.todos).toBe(28);
    expect(r.porTipo.movel).toBe(28);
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

describe("roupas e boneco de teste", () => {
  it("importa o kit de roupas uma vez só", async () => {
    expect(await importarKitVestiveis()).toBe(KIT_VESTIVEIS.length);
    expect(await importarKitVestiveis()).toBe(0);
    const r = await listarItens({ tipo: "vestivel", categoria: "cabelo" });
    expect(r.itens).toHaveLength(7);
    expect(r.porTipo.vestivel).toBe(30);
  });

  it("recusa roupa com parte solta", async () => {
    const roupa = { ...novo({ slug: "laco-teste", kind: "vestivel", slot: "cabeca", category: "cabeca", placement: null }) };
    expect(await salvarItem(roupa)).toMatchObject({ ok: false, erro: expect.stringMatching(/osso/) });
    const presa = { ...roupa, model: { v: 1, variantes: [{ nome: "A", cor1: "#4fb3e8" }], partes: [{ f: "esfera", p: [0, 0.45, 0], s: [0.1, 0.1, 0.1], c: "cor1", osso: "cabeca" }] } };
    expect(await salvarItem(presa)).toMatchObject({ ok: true });
  });

  it("salva o boneco de teste com versão e avisa conflito", async () => {
    expect(await obterBonecoTeste()).toEqual({ look: lookPadrao(), version: 0 });
    const [cabelo] = await query<{ id: number }>("SELECT id FROM world_items WHERE slug = 'cabelo-longo-liso'");
    const look = vestir(lookPadrao(), "cabelo", { item: Number(cabelo.id), variante: 0 });
    expect(await salvarBonecoTeste(look, 0)).toEqual({ ok: true, version: 1 });
    expect(await salvarBonecoTeste(look, 0)).toMatchObject({ ok: false, conflito: true });
    expect(await salvarBonecoTeste(vestir(look, "baixo", { item: Number(cabelo.id), variante: 0 }), 1)).toMatchObject({ ok: false, erro: expect.stringMatching(/slot/) });
    expect(await obterBonecoTeste()).toEqual({ look, version: 1 });
    // item vestido não pode ser apagado (mesmo se virar rascunho)
    await mudarStatus(Number(cabelo.id), "draft");
    expect(await apagarItem(Number(cabelo.id))).toBe(false);
  });
});

describe("quarto de teste", () => {
  it("cria vazio, salva peças com versão, recusa sobreposição e conflito", async () => {
    const l = await obterLugarTeste();
    expect(l).toMatchObject({ w: 10, d: 10, version: 0, pecas: [] });
    expect((await obterLugarTeste()).id).toBe(l.id);
    const [cama] = await query<{ id: number }>("SELECT id FROM world_items WHERE slug = 'cama-onigiri'");
    const [tapete] = await query<{ id: number }>("SELECT id FROM world_items WHERE slug = 'tapete-sakura'");
    const pecas = [
      { item: Number(tapete.id), surface: "chao", x: 0, y: 0, rot: 0, variant: 0 },
      { item: Number(cama.id), surface: "chao", x: 1, y: 0, rot: 0, variant: 1 },
    ];
    const estilo = { ...ESTILO_PADRAO, luz: "noite" };
    expect(await salvarLugar(l.id, { w: 12, d: 10, estilo, pecas }, 0)).toEqual({ ok: true, version: 1 });
    expect(await salvarLugar(l.id, { w: 12, d: 10, estilo, pecas }, 0)).toMatchObject({ ok: false, conflito: true });
    expect(await salvarLugar(l.id, { w: 12, d: 10, estilo, pecas: [...pecas, pecas[1]] }, 1)).toMatchObject({ ok: false, erro: expect.stringMatching(/peça 3/) });
    const de_novo = await obterLugarTeste();
    expect(de_novo).toMatchObject({ w: 12, version: 1, estilo: { luz: "noite" } });
    expect(de_novo.pecas).toEqual(pecas);
    // item escondido que já estava no quarto continua; um escondido novo não entra
    const [lua] = await query<{ id: number }>("SELECT id FROM world_items WHERE slug = 'luminaria-lua'");
    await mudarStatus(Number(lua.id), "hidden");
    expect(await salvarLugar(l.id, { w: 12, d: 10, estilo, pecas: [...pecas, { item: Number(lua.id), surface: "chao", x: 9, y: 9, rot: 0, variant: 0 }] }, 1)).toMatchObject({ ok: false });
  });
});

describe("quartos-modelo", () => {
  it("cria, salva com nome, copia do teste, duplica, muda estado e apaga", async () => {
    const teste = await obterLugarTeste();
    expect(await obterLugarPainel(teste.id, "modelo")).toBeNull(); // o teste não é modelo
    const id = await criarModelo();
    const m = await obterLugarPainel(id, "modelo");
    expect(m).toMatchObject({ kind: "modelo", status: "draft", w: 10, version: 0, pecas: [] });
    expect(await obterLugarPainel(id, "teste")).toBeNull();
    // salvar com meta: nome curto é recusado, nome bom grava junto
    const lay = { w: 8, d: 8, estilo: ESTILO_PADRAO, pecas: [] };
    expect(await salvarLugar(id, lay, 0, { name: "x", description: null, status: "active" })).toMatchObject({ ok: false });
    expect(await salvarLugar(id, lay, 0, { name: "Quarto da maga", description: "Com estrelas", status: "active" })).toEqual({ ok: true, version: 1 });
    expect(await obterLugarPainel(id, "modelo")).toMatchObject({ name: "Quarto da maga", description: "Com estrelas", status: "active", w: 8 });
    // a partir do quarto de teste (que tem peças)
    const n = teste.pecas.length;
    expect(n).toBeGreaterThan(0);
    const doTeste = await copiarLugar(teste.id, { kind: "modelo", name: "Modelo de teste" });
    expect((await obterLugarPainel(doTeste!, "modelo"))?.pecas).toHaveLength(n);
    // copiar um modelo para o teste substitui o teste e sobe a versão
    await copiarLugar(id, teste.id);
    const t2 = await obterLugarTeste();
    expect(t2.pecas).toHaveLength(0);
    expect(t2.w).toBe(8);
    expect(t2.version).toBe(teste.version + 1);
    expect(await salvarFotoLugar(id, "/media/mundo/q.webp")).toBe(true);
    expect(await salvarFotoLugar(teste.id, "/media/mundo/q.webp")).toBe(false);
    expect(await mudarStatusModelo(doTeste!, "active")).toBe(true);
    const lista = await listarModelos();
    expect(lista.map((x) => x.name)).toEqual(["Quarto da maga", "Modelo de teste"]);
    expect(lista[1]).toMatchObject({ status: "active", pecas: n });
    expect(lista[0].thumbUrl).toBe("/media/mundo/q.webp");
    expect(await apagarModelo(doTeste!)).toBe(true);
    expect(await apagarModelo(teste.id)).toBe(false); // o teste não se apaga por aqui
    expect(await listarModelos()).toHaveLength(1);
  });
});

describe("mundo do usuário", () => {
  const U = "11111111-2222-3333-4444-555555555555";
  const slug = async (s: string) => Number((await query<{ id: number }>("SELECT id FROM world_items WHERE slug = ?", [s]))[0].id);

  it("prévia só com usuário existente e não excluído", async () => {
    await exec("INSERT INTO users (id, email) VALUES (?, 'a@b.c'), ('99999999-2222-3333-4444-555555555555', 'x@b.c')", [U]);
    await exec("INSERT INTO profiles (id, username, display_name) VALUES (?, 'sakura', 'Sakura')", [U]);
    await exec("UPDATE users SET status = 'excluido' WHERE id = '99999999-2222-3333-4444-555555555555'");
    expect(await usuarioParaPrevia(U)).toMatchObject({ id: U, nome: "Sakura", username: "sakura" });
    expect(await usuarioParaPrevia("99999999-2222-3333-4444-555555555555")).toBeNull();
    expect(await usuarioParaPrevia("nao-e-id")).toBeNull();
    expect(JSON.stringify(await usuarioParaPrevia(U))).not.toContain("@");
  });

  it("primeira visita: quarto pronto só com itens do kit; um quarto por usuário", async () => {
    // modelo pronto com só item do kit inicial
    const cama = await slug("cama-onigiri");
    const pufe = await slug("pufe-slime");
    const m1 = await criarModelo();
    await salvarLugar(m1, { w: 10, d: 10, estilo: ESTILO_PADRAO, pecas: [{ item: cama, surface: "chao", x: 0, y: 0, rot: 0, variant: 0 }] }, 0, { name: "Só kit", description: null, status: "active" });
    const m2 = await criarModelo();
    await salvarLugar(m2, { w: 10, d: 10, estilo: ESTILO_PADRAO, pecas: [{ item: pufe, surface: "chao", x: 0, y: 0, rot: 0, variant: 0 }] }, 0, { name: "Com loja", description: null, status: "active" });
    const ops = (await opcoesIniciais()).map((o) => o.id);
    expect(ops).toContain(m1);
    expect(ops).not.toContain(m2);
    expect(await obterQuartoDoUsuario(U)).toBeNull();
    expect(await criarQuartoDoUsuario(U, m2)).toMatchObject({ ok: false });
    const r = await criarQuartoDoUsuario(U, m1);
    expect(r.ok).toBe(true);
    expect(await criarQuartoDoUsuario(U, null)).toEqual(r); // não cria outro
    const q = await obterQuartoDoUsuario(U);
    expect(q).toMatchObject({ kind: "quarto", w: 10 });
    expect(q?.pecas).toHaveLength(1);
  });

  it("salvar o quarto respeita posse, tamanho e versão", async () => {
    const cama = await slug("cama-onigiri");
    const pufe = await slug("pufe-slime");
    const P = (item: number, x: number) => ({ item, surface: "chao", x, y: 6, rot: 0, variant: 0 });
    const base = { w: 10, d: 10, estilo: ESTILO_PADRAO };
    expect(await salvarQuartoDoUsuario(U, { ...base, pecas: [P(pufe, 0)] }, 0)).toEqual({ ok: false, erro: "Você não tem “Pufe de slime”." });
    expect(await salvarQuartoDoUsuario(U, { ...base, w: 14, d: 14, pecas: [] }, 0)).toMatchObject({ ok: false, erro: expect.stringMatching(/Tamanho/) });
    expect(await darItem(U, pufe, 2)).toEqual({ ok: true });
    expect(await darItem(U, cama)).toMatchObject({ ok: false, erro: expect.stringMatching(/kit inicial/) });
    expect(await salvarQuartoDoUsuario(U, { ...base, pecas: [P(pufe, 0), P(pufe, 1), P(pufe, 2)] }, 0)).toEqual({ ok: false, erro: "Você tem 2 de “Pufe de slime” e o quarto usa 3." });
    expect(await salvarQuartoDoUsuario(U, { ...base, pecas: [P(pufe, 0), P(pufe, 1), P(cama, 3), P(cama, 6)] }, 0)).toEqual({ ok: true, version: 1 });
    // tirar do inventário não arranca o que está posto
    expect(await tirarItem(U, pufe)).toBe(true);
    expect(await tirarItem(U, pufe)).toBe(true);
    expect(await inventarioDoUsuario(U)).toEqual([]);
    expect(await salvarQuartoDoUsuario(U, { ...base, pecas: [P(pufe, 0), P(pufe, 1)] }, 1)).toEqual({ ok: true, version: 2 });
    expect(await salvarQuartoDoUsuario(U, { ...base, pecas: [P(pufe, 0), P(pufe, 1), P(pufe, 2)] }, 2)).toMatchObject({ ok: false });
    expect(await salvarQuartoDoUsuario(U, { ...base, pecas: [] }, 1)).toMatchObject({ ok: false, conflito: true });
    // a gaveta do usuário: kit sem limite e o que ele tem
    await darItem(U, pufe);
    const gaveta = await itensParaUsuario("movel", U);
    expect(gaveta.find((i) => i.id === pufe)?.qtd).toBe(1);
    expect(gaveta.find((i) => i.id === cama)?.qtd).toBeNull();
  });

  it("boneco do usuário com posse, versão e retrato", async () => {
    const camiseta = await slug("camiseta");
    const yukata = await slug("yukata");
    expect(await obterBonecoDoUsuario(U)).toMatchObject({ version: 0, faceUrl: null });
    expect(await salvarBonecoDoUsuario(U, vestir(lookPadrao(), "inteiro", { item: yukata, variante: 0 }), 0)).toEqual({ ok: false, erro: "Você não tem “Yukata”." });
    const look = vestir(lookPadrao(), "cima", { item: camiseta, variante: 1 });
    expect(await salvarBonecoDoUsuario(U, look, 0)).toEqual({ ok: true, version: 1 });
    expect(await salvarBonecoDoUsuario(U, look, 0)).toMatchObject({ ok: false, conflito: true });
    expect(await salvarRostoDoUsuario(U, "/media/mundo/rosto.webp")).toBe(true);
    expect(await salvarRostoDoUsuario(U, "https://x/y.webp")).toBe(false);
    const r = await resumoMundo(U);
    expect(r.boneco?.faceUrl).toBe("/media/mundo/rosto.webp");
    expect(r.quarto).toMatchObject({ w: 10, pecas: 2 });
    expect(r.inventario.map((i) => i.qty)).toEqual([1]);
  });
});
