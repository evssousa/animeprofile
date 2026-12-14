// Painel de Molduras: regras do formulário e, no banco, contagens, salvar, à venda e ordem.
import { randomUUID } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { createPool, exec, query, setPool } from "~/server/db.server";
import { apagarPersonalizado, criarPersonalizado, listarEmblemas, moverPersonalizado, salvarEmblemaNick, salvarPersonalizado, alternarMoldura, apagarMoldura, criarMoldura, listarMolduras, moverMoldura, salvarMoldura } from "~/server/admin/loja-admin.server";
import { paraCampo, validarCosmetico, validarPersonalizado, validarMoldura } from "~/lib/loja/admin-regras";

const FORM = { image_url: "/m.png", scale: "138", offset_x: "0", offset_y: "0", rotation: "0", label: "Sakura", anime: "", description: "", category: "comum", tier: "raro", currency: "coins", price: "500", level_required: "", sort_order: "1", available_from: "", available_until: "", promo_price: "", promo_until: "" };

describe("validarMoldura", () => {
  it("aceita o formulário simples e converte Brasília para UTC", () => {
    const r = validarMoldura({ ...FORM, available_from: "2026-12-20T09:00" });
    expect(r.ok && r.dados.available_from?.toISOString()).toBe("2026-12-20T12:00:00.000Z");
    expect(paraCampo("2026-12-20 12:00:00.000")).toBe("2026-12-20T09:00");
  });
  it.each([
    [{ price: "-1" }, "price"],
    [{ promo_price: "500", promo_until: "2027-01-01T00:00" }, "promo_price"],
    [{ promo_price: "100" }, "promo_until"],
    [{ category: "outra" }, "category"],
    [{ image_url: "" }, "image_url"],
    [{ scale: "" }, "scale"],
    [{ available_from: "2026-12-20T09:00", available_until: "2026-12-19T09:00" }, "available_until"],
  ])("recusa %o", (troca, campo) => {
    const r = validarMoldura({ ...FORM, ...troca });
    expect(!r.ok && Object.keys(r.erros)).toContain(campo);
  });
});

describe("emblemas: regras", () => {
  it("personalizado precisa de emoji ou imagem; da Loja, de um ícone conhecido", () => {
    expect(validarPersonalizado({ name: "Fundador", emoji: "", image_url: "" }).ok).toBe(false);
    expect(validarPersonalizado({ name: "Fundador", emoji: "⭐" }).ok).toBe(true);
    const base = { ...FORM, label: "Estrela", value: "star", tint: "#ffcc00" };
    expect(validarCosmetico(base).ok).toBe(true);
    expect(validarCosmetico({ ...base, value: "inexistente" }).ok).toBe(false);
  });
});

describe("loja no banco", () => {
  let server: Awaited<ReturnType<typeof createDB>>;
  const ids = async () => (await listarMolduras()).molduras.map((m) => m.id);

  beforeAll(async () => {
    server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
    const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
    await migrate(config, () => {});
    Object.assign(process.env, { DB_NAME: server.dbName, DB_USER: server.username });
    setPool(createPool({ ...config, connectionLimit: 4 }));
    await exec("DELETE FROM profile_frames");
    for (const id of ["a", "b", "c"]) await exec("INSERT INTO profile_frames (id, label, anime, description, category, tier, price, currency, image_url, sort_order, created_at) VALUES (?, ?, '', '', 'comum', 'raro', 100, 'coins', '/m.png', 0, NOW(3))", [id, id]);
    const user = randomUUID();
    await exec("INSERT INTO users (id, email, status, origin) VALUES (?, 'a@example.com', 'ativo', 'novo')", [user]);
    await exec("INSERT INTO user_profile_frames (user_id, frame_id, price_paid, unlocked_at) VALUES (?, 'a', 100, UTC_TIMESTAMP(3))", [user]);
  }, 120_000);
  afterAll(async () => {
    await server?.stop();
  });

  it("conta donos e vendas em 30 dias", async () => {
    const r = await listarMolduras();
    expect(r.molduras[0]).toMatchObject({ id: "a", donos: 1, vendas30: 1, usando: 0 });
    expect(r.ap30).toBe(100);
  });

  it("salva, desliga e registra no admin_log", async () => {
    const v = validarMoldura({ ...FORM, promo_price: "100", promo_until: "2027-01-01T00:00" });
    expect(v.ok && (await salvarMoldura("b", v.dados))).toBe(true);
    expect(await alternarMoldura("b", false)).toBe(true);
    expect((await listarMolduras()).molduras.find((m) => m.id === "b")).toMatchObject({ nome: "Sakura", preco: 500, promo: 100, ativa: false });
    const [n] = await query<{ n: number }>("SELECT COUNT(*) n FROM admin_log WHERE action = 'loja_item'");
    expect(Number(n.n)).toBe(2);
  });

  it("cria desligada, recusa id repetido e só apaga sem dono", async () => {
    const v = validarMoldura(FORM);
    if (!v.ok) throw new Error("formulário inválido");
    expect(await criarMoldura("nova", v.dados)).toBe("ok");
    expect(await criarMoldura("nova", v.dados)).toBe("existe");
    expect((await listarMolduras()).molduras.find((m) => m.id === "nova")).toMatchObject({ ativa: false, imagem: "/m.png" });
    expect(await apagarMoldura("a")).toBe("com_dono");
    expect(await apagarMoldura("nova")).toBe("ok");
    expect(await apagarMoldura("nova")).toBe("nao_existe");
  });

  it("move dentro da aba mesmo com a ordem repetida, sem passar da ponta", async () => {
    await exec("UPDATE profile_frames SET sort_order = 0");
    const [primeiro, segundo] = await ids();
    expect(await moverMoldura(segundo, -1)).toBe(true);
    expect((await ids()).slice(0, 2)).toEqual([segundo, primeiro]);
    expect(await moverMoldura(segundo, -1)).toBe(false);
  });

  it("emblemas: cria, ordena, protege o de um ano e edita o da Loja", async () => {
    await exec("DELETE FROM custom_emblem_templates");
    const a = await criarPersonalizado({ name: "A", description: null, emoji: "⭐", image_url: null });
    const b = await criarPersonalizado({ name: "Um ano de Anime Profile", description: null, emoji: "🎉", image_url: null });
    expect(await moverPersonalizado(b, -1)).toBe(true);
    expect((await listarEmblemas()).personalizados.map((e) => e.id)).toEqual([b, a]);
    expect(await salvarPersonalizado(b, { name: "Outro", description: null, emoji: "🎉", image_url: null })).toBe("nome_fixo");
    expect(await apagarPersonalizado(b)).toBe("protegido");
    expect(await apagarPersonalizado(a)).toBe("ok");
    const [item] = (await listarEmblemas()).daLoja;
    const v = validarCosmetico({ ...FORM, label: "Novo nome", value: "star", tint: "#112233", price: "999" });
    expect(v.ok && (await salvarEmblemaNick(item.id, v.dados))).toBe(true);
    expect((await listarEmblemas()).daLoja.find((e) => e.id === item.id)).toMatchObject({ nome: "Novo nome", preco: 999, tom: "#112233" });
  });
});
