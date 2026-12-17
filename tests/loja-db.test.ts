// Loja de perfil com banco de verdade: comprar (uma cobrança só, preço do banco), equipar com posse e o visual público.
import { randomUUID } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { createPool, exec, query, setPool } from "~/server/db.server";
import type { TipoLoja } from "~/lib/loja/regras";
import { ErroEconomia } from "~/server/economia/carteira.server";
import { limparCatalogo } from "~/server/loja/catalogo.server";
import { comprarItem, equipar, estadoLoja } from "~/server/loja/loja.server";
import { visuaisDe } from "~/server/loja/visual.server";
import { clearCache } from "~/server/cache.server";

let server: Awaited<ReturnType<typeof createDB>>;
const agora = new Date("2026-12-10T15:00:00Z");

async function conta(ap = 2000, w: Record<string, string | number> = {}) {
  const id = randomUUID();
  await exec("INSERT INTO users (id, email, status, origin) VALUES (?, ?, 'ativo', 'novo')", [id, `${id}@example.com`]);
  const cols = ["user_id", "ap_coins", ...Object.keys(w)];
  await exec(`INSERT INTO wallets (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`, [id, ap, ...Object.values(w)]);
  return id;
}
const saldo = async (id: string) => Number((await query<{ a: number }>("SELECT ap_coins a FROM wallets WHERE user_id = ?", [id]))[0].a);
const compra = (u: string, tipo: TipoLoja, id: string, precoVisto: number, usar = false, pedido = randomUUID()) => comprarItem(u, { tipo, id, pedido, precoVisto, usar }, agora);

/** Liga ou desliga o sistema Premium (Rubis e plano só valem com ele ligado; docs/plano-rubis-em-ap.md). */
async function premium(ligado: boolean) {
  await exec("INSERT INTO system_config (name, value) VALUES ('sistema.premium', ?) ON DUPLICATE KEY UPDATE value = VALUES(value)", [JSON.stringify({ admin: ligado, todos: ligado })]);
  clearCache();
}

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  setPool(createPool({ ...config, connectionLimit: 8 }));
  await premium(true); // os testes de Premium e Rubis contam com o sistema ligado
  await exec("INSERT INTO profile_frames (id, label, anime, description, category, tier, price, currency, image_url) VALUES ('mold-ok','Folhas','Fofo','','comum','raro',1000,'coins','/media/cosmeticos/frames/ok.png'), ('mold-rubi','Chamas','Anime','','especial','raro',4,'rubis','/media/cosmeticos/frames/r.png'), ('mold-fora','Sem arte','Fofo','','comum','raro',500,'coins','https://antigo.example/x.png')");
}, 120_000);
afterAll(async () => {
  await server?.stop();
});

describe("comprar", () => {
  it("debita o preço do banco, cria a posse com price_paid e lança no extrato", async () => {
    const u = await conta();
    const r = await compra(u, "cor", "rose", 500);
    expect(r.resultado).toMatchObject({ pago: 500, jaTinha: false });
    expect(await saldo(u)).toBe(1500);
    expect(Number((await query<{ p: number }>("SELECT price_paid p FROM user_name_colors WHERE user_id = ? AND color_id = 'rose'", [u]))[0].p)).toBe(500);
    expect(Number((await query<{ n: number }>("SELECT COUNT(*) n FROM wallet_ledger WHERE user_id = ? AND source = 'loja' AND delta = -500", [u]))[0].n)).toBe(1);
  });

  it("o mesmo pedido duas vezes cobra uma vez; pedidos diferentes ao mesmo tempo, também", async () => {
    const u = await conta();
    const pedido = randomUUID();
    await compra(u, "emblema", "star", 300, false, pedido);
    expect((await compra(u, "emblema", "star", 300, false, pedido)).repetido).toBe(true);
    expect(await saldo(u)).toBe(1700);
    const v = await conta();
    const [a, b] = await Promise.all([compra(v, "emblema", "heart", 300), compra(v, "emblema", "heart", 300)]);
    expect(await saldo(v)).toBe(1700);
    expect([a.resultado.jaTinha, b.resultado.jaTinha].sort()).toEqual([false, true]);
  });

  it("sem saldo falha e nada muda; preço visto diferente avisa e não cobra", async () => {
    const u = await conta(100);
    await expect(compra(u, "cor", "rose", 500)).rejects.toMatchObject({ codigo: "sem_saldo" });
    expect(await saldo(u)).toBe(100);
    const v = await conta();
    await expect(compra(v, "cor", "rose", 400)).rejects.toMatchObject({ codigo: "preco_mudou" });
    expect(await saldo(v)).toBe(2000);
    expect(Number((await query<{ n: number }>("SELECT COUNT(*) n FROM user_name_colors WHERE user_id = ?", [v]))[0].n)).toBe(0);
  });

  it("não vende item de Rubis, de nível, inativo nem moldura sem arte; item inexistente = 404", async () => {
    const u = await conta(100000);
    await expect(compra(u, "cor", "grad-sunset", 30)).rejects.toMatchObject({ codigo: "nao_vende" });
    await expect(compra(u, "cor", "lvl-prestige", 0)).rejects.toMatchObject({ codigo: "nao_vende" });
    await expect(compra(u, "moldura", "mold-rubi", 4)).rejects.toMatchObject({ codigo: "nao_vende" });
    await expect(compra(u, "moldura", "mold-fora", 500)).rejects.toMatchObject({ codigo: "nao_vende" });
    await exec("UPDATE cosmetic_items SET active = 0 WHERE kind = 'cor' AND id = 'amber'");
    await expect(compra(u, "cor", "amber", 500)).rejects.toMatchObject({ codigo: "nao_vende" });
    await expect(compra(u, "cor", "nao-existe", 1)).rejects.toMatchObject({ codigo: "nao_existe", status: 404 });
    expect(await saldo(u)).toBe(100000);
  });

  it("Premium desligado: item de Rubis sai em AP pela taxa do tipo e o desconto do plano não vale", async () => {
    await premium(false);
    try {
      const u = await conta(5000, { premium_plan: "ouro", premium_until: "2027-06-01 00:00:00.000" });
      expect((await estadoLoja(u, agora)).desconto).toBe(0);
      expect((await compra(u, "cor", "grad-sunset", 1500)).resultado.pago).toBe(1500); // 30 Rubis × 50
      expect(await saldo(u)).toBe(3500);
    } finally {
      await premium(true);
    }
  });

  it("desconto do Premium Ouro (50%) é aplicado; moldura vendável compra normalmente", async () => {
    const u = await conta(5000, { premium_plan: "ouro", premium_until: "2027-06-01 00:00:00.000" });
    expect((await compra(u, "moldura", "mold-ok", 500)).resultado.pago).toBe(500);
    expect(await saldo(u)).toBe(4500);
  });

  it("quem já tem item de Rubis (do antigo) pode 'comprar com usar' sem pagar: só equipa", async () => {
    const u = await conta();
    await exec("INSERT INTO user_name_colors (user_id, color_id) VALUES (?, 'grad-sunset')", [u]);
    const r = await compra(u, "cor", "grad-sunset", 0, true);
    expect(r.resultado).toMatchObject({ pago: 0, jaTinha: true, usando: true });
    expect((await estadoLoja(u, agora)).equipado.cor).toBe("grad-sunset");
  });

  it("'usar agora' equipa na mesma compra", async () => {
    const u = await conta();
    await compra(u, "cor", "violet", 700, true);
    expect((await estadoLoja(u, agora)).equipado.cor).toBe("violet");
  });
});

describe("equipar", () => {
  it("sem posse recusa; com posse equipa, inclusive item de nível; tirar zera", async () => {
    const u = await conta();
    await expect(equipar(u, { slot: "cor", id: "gold" })).rejects.toMatchObject({ codigo: "sem_posse", status: 403 });
    await exec("INSERT INTO user_name_colors (user_id, color_id) VALUES (?, 'lvl-prestige')", [u]);
    await equipar(u, { slot: "cor", id: "lvl-prestige" });
    expect((await estadoLoja(u, agora)).equipado.cor).toBe("lvl-prestige");
    await equipar(u, { slot: "cor", id: null });
    expect((await estadoLoja(u, agora)).equipado.cor).toBeNull();
  });

  it("emblemas especiais: só os que tem, no máximo 3", async () => {
    const u = await conta();
    const ts: string[] = [];
    for (let i = 0; i < 4; i++) {
      const t = randomUUID();
      ts.push(t);
      await exec("INSERT INTO custom_emblem_templates (id, name, image_url) VALUES (?, ?, ?)", [t, `Emblema ${i}`, `/media/e${i}.png`]);
      await exec("INSERT INTO user_custom_emblems (id, user_id, template_id) VALUES (?, ?, ?)", [randomUUID(), u, t]);
    }
    await expect(equipar(u, { slot: "especiais", ids: ts })).rejects.toMatchObject({ codigo: "limite" });
    await expect(equipar(u, { slot: "especiais", ids: [randomUUID()] })).rejects.toMatchObject({ codigo: "sem_posse" });
    await equipar(u, { slot: "especiais", ids: ts.slice(0, 2) });
    expect((await estadoLoja(u, agora)).equipado.especiais).toEqual(ts.slice(0, 2));
  });
});

describe("visual público", () => {
  it("mostra só o que a conta tem: equipado sem ter some", async () => {
    clearCache();
    limparCatalogo();
    const u = await conta();
    await exec("INSERT INTO user_name_colors (user_id, color_id) VALUES (?, 'rose')", [u]);
    await exec("INSERT INTO user_equipped (user_id, equipped_name_color, equipped_nick_emblem, equipped_frame_id) VALUES (?, 'rose', 'crown', 'mold-ok')", [u]);
    const v = (await visuaisDe([u]))[u];
    expect(v.cor).toMatchObject({ cor: "#ec4899" });
    expect(v.emblema).toBeUndefined(); // 'crown' equipado, mas a conta não tem
    expect(v.moldura).toBeUndefined(); // idem
    const e = await estadoLoja(u, agora);
    expect(e.equipado).toMatchObject({ cor: "rose", emblema: null, moldura: null });
  });
});

describe("cartão para compartilhar", () => {
  it("compra vale só pela posse: não equipa, não aparece no visual, comprar de novo não cobra", async () => {
    clearCache();
    await exec("INSERT INTO cosmetic_items (kind, id, label, category, price, currency, value, tint, sort_order) VALUES ('cartao','teste-neon','Neon teste','comum',800,'coins','neon',NULL,99)");
    limparCatalogo();
    const u = await conta(3000);
    const r = await compra(u, "cartao", "teste-neon", 800, true);
    expect(r.resultado).toMatchObject({ pago: 800, usando: false });
    expect(await saldo(u)).toBe(2200);
    const e = await estadoLoja(u, agora);
    expect(e.tem.cartao).toEqual(["teste-neon"]);
    expect(e.equipado.cartao).toBeNull();
    await expect(equipar(u, { slot: "cartao", id: "teste-neon" })).rejects.toMatchObject({ codigo: "so_posse" });
    expect((await compra(u, "cartao", "teste-neon", 800)).resultado.jaTinha).toBe(true);
    expect(await saldo(u)).toBe(2200);
  });
});

describe("efeito de visita", () => {
  it("compra, equipa e aparece no visual; tirar ou perder a posse some; neve respeita a época", async () => {
    clearCache();
    await exec("INSERT INTO cosmetic_items (kind, id, label, category, price, currency, value, tint, sort_order) VALUES ('visita','teste-neve','Neve teste','comum',2500,'coins','neve',NULL,99)");
    limparCatalogo();
    const u = await conta(6000);
    const r = await compra(u, "visita", "teste-neve", 2500, true);
    expect(r.resultado).toMatchObject({ pago: 2500, usando: true });
    clearCache();
    expect((await visuaisDe([u]))[u].visita).toEqual({ chave: "neve" });
    await equipar(u, { slot: "visita", id: null });
    clearCache();
    expect((await visuaisDe([u]))[u].visita).toBeUndefined();
    await equipar(u, { slot: "visita", id: "teste-neve" });
    await exec("DELETE FROM user_cosmetics WHERE user_id = ? AND kind = 'visita'", [u]);
    clearCache();
    expect((await visuaisDe([u]))[u].visita).toBeUndefined(); // escolha sem posse não vale
  });
});

describe("título", () => {
  it("o texto vem do catálogo; tom fora do registro não aparece", async () => {
    clearCache();
    await exec("INSERT INTO cosmetic_items (kind, id, label, category, price, currency, value, tint, sort_order) VALUES ('titulo','teste-nakama','Nakama teste','especial',1000,'coins','ouro',NULL,98),('titulo','teste-ruim','Ruim','comum',100,'coins','xyz',NULL,99)");
    limparCatalogo();
    const u = await conta(3000);
    expect((await compra(u, "titulo", "teste-nakama", 1000, true)).resultado).toMatchObject({ pago: 1000, usando: true });
    clearCache();
    expect((await visuaisDe([u]))[u].titulo).toEqual({ texto: "Nakama teste", tom: "ouro", raro: true });
    await exec("INSERT INTO user_cosmetics (user_id, kind, item_id) VALUES (?, 'titulo', 'teste-ruim')", [u]);
    await equipar(u, { slot: "titulo", id: "teste-ruim" });
    clearCache();
    expect((await visuaisDe([u]))[u].titulo).toBeUndefined();
  });
});

describe("tipos novos (user_cosmetics e user_slots)", () => {
  it("compra grava em user_cosmetics, equipa em user_slots, exige posse e tira; favoritos só vale a posse", async () => {
    clearCache();
    await exec("INSERT INTO cosmetic_items (kind, id, label, category, price, currency, value, tint, sort_order) VALUES ('favoritos','mais-3','+3 vagas','comum',1500,'coins','3',NULL,10), ('status','maratonando','Maratonando','comum',150,'coins','neutro',NULL,10)");
    limparCatalogo();
    const u = await conta(5000);
    const r = await compra(u, "titulo", "maratonista", 300, true);
    expect(r.resultado).toMatchObject({ pago: 300, jaTinha: false, usando: true });
    expect(await saldo(u)).toBe(4700);
    expect(Number((await query<{ p: number }>("SELECT price_paid p FROM user_cosmetics WHERE user_id = ? AND kind = 'titulo' AND item_id = 'maratonista'", [u]))[0].p)).toBe(300);
    let e = await estadoLoja(u, agora);
    expect(e.tem.titulo).toEqual(["maratonista"]);
    expect(e.equipado.titulo).toBe("maratonista");
    await expect(equipar(u, { slot: "titulo", id: "nakama" })).rejects.toMatchObject({ codigo: "sem_posse" });
    await equipar(u, { slot: "titulo", id: null });
    e = await estadoLoja(u, agora);
    expect(e.equipado.titulo).toBeNull();
    expect(e.tem.titulo).toEqual(["maratonista"]); // tirar não perde a posse
    // comprar de novo não cobra
    expect((await compra(u, "titulo", "maratonista", 300)).resultado.jaTinha).toBe(true);
    expect(await saldo(u)).toBe(4700);
    // favoritos: compra, mas não equipa
    const f = await compra(u, "favoritos", "mais-3", 1500, true);
    expect(f.resultado.usando).toBe(false);
    expect((await estadoLoja(u, agora)).tem.favoritos).toEqual(["mais-3"]);
    await expect(equipar(u, { slot: "favoritos", id: "mais-3" })).rejects.toMatchObject({ codigo: "so_posse" });
  });

  it("status do dia vale 24 h: depois de vencido, some do equipado", async () => {
    const u = await conta(5000);
    await compra(u, "status", "maratonando", 150, true);
    expect((await estadoLoja(u, agora)).equipado.status).toBe("maratonando");
    await exec("UPDATE user_slots SET expires_at = NOW(3) - INTERVAL 1 MINUTE WHERE user_id = ? AND slot = 'status'", [u]);
    expect((await estadoLoja(u, agora)).equipado.status).toBeNull();
  });

  it("visuaisDe em lote devolve o mesmo que contas isoladas", async () => {
    clearCache();
    const a = await conta();
    const b = await conta();
    const c = await conta();
    await exec("INSERT INTO user_name_colors (user_id, color_id) VALUES (?, 'rose'), (?, 'sky')", [a, b]);
    await exec("INSERT INTO user_equipped (user_id, equipped_name_color) VALUES (?, 'rose'), (?, 'sky')", [a, b]);
    const lote = await visuaisDe([a, b, c, a]);
    expect(Object.keys(lote).sort()).toEqual([a, b, c].sort());
    expect(lote[a].cor).toMatchObject({ cor: "#ec4899" });
    expect(lote[b].cor).toMatchObject({ cor: "#3b82f6" });
    expect(lote[c]).toEqual({ especiais: [] });
    clearCache();
    expect((await visuaisDe([b]))[b]).toEqual(lote[b]);
  });
});

describe("estilo do comentário", () => {
  it("aparece no visual com forma e cores do item; cor inválida não vale", async () => {
    clearCache();
    await exec("INSERT INTO cosmetic_items (kind, id, label, category, price, currency, value, value_light, tint, sort_order) VALUES ('comentario','teste-barra','Barra teste','comum',600,'coins','barra','#be185d','#f472b6',97),('comentario','teste-cor-ruim','Cor ruim','comum',600,'coins','barra',NULL,'rosa',98)");
    limparCatalogo();
    const u = await conta(3000);
    expect((await compra(u, "comentario", "teste-barra", 600, true)).resultado).toMatchObject({ pago: 600, usando: true });
    clearCache();
    expect((await visuaisDe([u]))[u].comentario).toEqual({ forma: "barra", cor: "#f472b6", corClara: "#be185d" });
    await exec("INSERT INTO user_cosmetics (user_id, kind, item_id) VALUES (?, 'comentario', 'teste-cor-ruim')", [u]);
    await equipar(u, { slot: "comentario", id: "teste-cor-ruim" });
    clearCache();
    expect((await visuaisDe([u]))[u].comentario).toBeUndefined();
  });
});
