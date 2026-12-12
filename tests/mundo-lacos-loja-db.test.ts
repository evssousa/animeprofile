// Laços e loja do quarto com banco de verdade (docs/plano-quarto-lacos-loja.md): comprar e vender móveis pela carteira,
// pontos de laço, retribuir, interação travada por nível, prêmio de nível para os dois e a sequência.
import { randomUUID } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { KIT_MOVEIS } from "~/lib/mundo/kit-moveis";
import { clearCache } from "~/server/cache.server";
import { createPool, exec, query, setPool } from "~/server/db.server";
import { enviarInteracao, lacoCom, meusLacos } from "~/server/mundo/interacoes.server";
import { avisarSequenciasEmRisco } from "~/server/mundo/marcos.server";
import { comprarMovel, saldoAp, venderMovel, vitrineDaLoja } from "~/server/mundo/loja-quarto.server";

let server: Awaited<ReturnType<typeof createDB>>;

/** Conta já apta a gerar AP social (dias de casa e nível); `nova` = recém-criada, sem nível. */
async function conta(username: string, ap = 0, nova = false) {
  const id = randomUUID();
  await exec("INSERT INTO users (id, email, status, origin) VALUES (?, ?, 'ativo', 'novo')", [id, `${id}@example.com`]);
  await exec("INSERT INTO profiles (id, username, display_name) VALUES (?, ?, ?)", [id, username, username.toUpperCase()]);
  if (!nova) {
    await exec("UPDATE users SET created_at = UTC_TIMESTAMP(3) - INTERVAL 10 DAY WHERE id = ?", [id]);
    await exec("INSERT INTO wallets (user_id, ap_coins, xp) VALUES (?, ?, 100000)", [id, ap]);
  }
  return id;
}

async function movel(slug: string, price: number, starter = false) {
  const k = KIT_MOVEIS.find((m) => m.placement === "chao" && !m.small)!;
  const { insertId } = await exec(
    "INSERT INTO world_items (slug, name, kind, slot, category, collection, placement, w, d, h, free_colors, model, price, currency, status, starter, sort_order) VALUES (?, ?, 'movel', NULL, ?, NULL, 'chao', ?, ?, ?, 0, ?, ?, 'coins', 'active', ?, 1)",
    [slug, `Móvel ${slug}`, k.category, k.w, k.d, k.h, JSON.stringify(k.model), price, starter ? 1 : 0],
  );
  return Number(insertId);
}

const pedido = () => randomUUID().replace(/-/g, "").slice(0, 20);

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  Object.assign(process.env, { DB_NAME: server.dbName, DB_USER: server.username });
  setPool(createPool({ ...config, connectionLimit: 6 }));
  clearCache();
}, 120_000);
afterAll(async () => {
  setPool(undefined);
  await server?.stop();
});

describe("loja do quarto", () => {
  it("compra com AP, repetir o pedido não cobra de novo, vende pela metade sem contar como ganho", async () => {
    const eu = await conta("lojista", 500);
    const sofa = await movel("sofa-teste", 200);
    await movel("kit-teste", 0, true);
    expect((await vitrineDaLoja()).map((m) => m.id)).toContain(sofa);
    expect((await vitrineDaLoja()).some((m) => m.name === "Móvel kit-teste")).toBe(false);

    const p = pedido();
    const r = await comprarMovel(eu, sofa, p, 200);
    expect(r).toMatchObject({ ok: true, qtd: 1, saldo: 300 });
    expect(await comprarMovel(eu, sofa, p, 200)).toMatchObject({ ok: true, qtd: 1, saldo: 300 }); // mesmo pedido
    expect(await saldoAp(eu)).toBe(300);
    expect(await comprarMovel(eu, sofa, pedido(), 150)).toMatchObject({ ok: false, msg: expect.stringContaining("preço mudou") });

    const v = await venderMovel(eu, sofa, pedido());
    expect(v).toMatchObject({ ok: true, qtd: 0, saldo: 400, valor: 100 });
    expect(await query("SELECT * FROM world_inventory WHERE user_id = ?", [eu])).toHaveLength(0);
    const [w] = await query<{ total_coins_earned: number; weekly_coins: number }>("SELECT total_coins_earned, weekly_coins FROM wallets WHERE user_id = ?", [eu]);
    expect(Number(w.total_coins_earned)).toBe(0);
    expect(Number(w.weekly_coins)).toBe(0);
    expect(await venderMovel(eu, sofa, pedido())).toMatchObject({ ok: false, msg: "Você não tem este móvel." });
  });

  it("sem saldo, kit inicial e cópia que está no quarto salvo", async () => {
    const eu = await conta("pobre", 50);
    const mesa = await movel("mesa-teste", 120);
    const kit = await movel("kit-teste-2", 0, true);
    expect(await comprarMovel(eu, mesa, pedido(), 120)).toMatchObject({ ok: false, msg: expect.stringContaining("Faltam 70 AP Coins") });
    expect(await comprarMovel(eu, kit, pedido(), 0)).toMatchObject({ ok: false, msg: expect.stringContaining("kit inicial") });

    await exec("UPDATE wallets SET ap_coins = 500 WHERE user_id = ?", [eu]);
    expect(await comprarMovel(eu, mesa, pedido(), 120)).toMatchObject({ ok: true, qtd: 1 });
    const { insertId: lugar } = await exec("INSERT INTO places (user_id, kind, name, w, d) VALUES (?, 'quarto', 'Q', 8, 8)", [eu]);
    await exec("INSERT INTO place_pieces (place_id, item_id, x, y) VALUES (?, ?, 1, 1)", [lugar, mesa]);
    expect(await venderMovel(eu, mesa, pedido())).toMatchObject({ ok: false, msg: expect.stringContaining("no quarto salvo") });
    expect(await comprarMovel(eu, mesa, pedido(), 120)).toMatchObject({ ok: true, qtd: 2 });
    expect(await venderMovel(eu, mesa, pedido())).toMatchObject({ ok: true, qtd: 1, valor: 60 });
  });
});

describe("laços", () => {
  it("soma pontos, retribuir vale 2, trava dança até Colegas, sobe de nível e premia os dois", async () => {
    const ana = await conta("ana_l");
    const bia = await conta("bia_l");
    const r1 = await enviarInteracao(ana, "bia_l", "oi");
    expect(r1).toMatchObject({ ok: true, laco: { nivel: 0, pontos: 1 }, subiu: null });
    expect(await enviarInteracao(ana, "bia_l", "danca")).toMatchObject({ ok: false, erro: expect.stringContaining("Colegas") });
    const r2 = await enviarInteracao(bia, "ana_l", "abraco"); // retribui: 2 pontos e fecha o dia dos dois
    expect(r2).toMatchObject({ ok: true, laco: { pontos: 3, sequencia: 1, estado: "viva" } });
    await enviarInteracao(ana, "bia_l", "cutucar"); // retribui de novo: 5 → Colegas
    const visto = await lacoCom(bia, "ana_l");
    expect(visto).toMatchObject({ nivel: 1, nome: "Colegas", pontos: 5, proximo: "Parceiros", falta: 10 });
    // prêmio de Colegas (5 AP) para as duas, com aviso no sino
    for (const id of [ana, bia]) {
      expect(await saldoAp(id)).toBe(5);
      const avisos = await query<{ type: string }>("SELECT type FROM notifications WHERE user_id = ? AND type LIKE 'quarto_laco:%'", [id]);
      expect(avisos.map((a) => a.type)).toEqual(["quarto_laco:colegas"]);
    }
    // Colegas libera a dança (sem retribuir: +1); a quarta para a mesma pessoa no dia passa do limite de 3
    expect(await enviarInteracao(ana, "bia_l", "danca")).toMatchObject({ ok: true, laco: { pontos: 6 } });
    expect(await enviarInteracao(ana, "bia_l", "oi")).toMatchObject({ ok: false, erro: expect.stringContaining("outro quarto") });
    expect((await meusLacos(ana)).map((l) => [l.username, l.laco.nome])).toEqual([["bia_l", "Colegas"]]);
  });

  it("sequência em risco quando fechou ontem e alguém ainda não veio hoje", async () => {
    const cris = await conta("cris_l");
    const duda = await conta("duda_l");
    const [a, b] = cris < duda ? [cris, duda] : [duda, cris];
    const ontem = new Date(Date.now() - 86_400_000);
    const d = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(ontem);
    await exec("INSERT INTO room_bonds (user_a, user_b, points, level, streak, streak_day, best_streak, last_a, last_b) VALUES (?, ?, 6, 1, 3, ?, 3, ?, ?)", [a, b, d, d, d]);
    expect(await lacoCom(cris, "duda_l")).toMatchObject({ sequencia: 3, estado: "risco", faltaEu: true, faltaOutro: true });
    await enviarInteracao(cris, "duda_l", "oi");
    expect(await lacoCom(cris, "duda_l")).toMatchObject({ estado: "risco", faltaEu: false, faltaOutro: true });
    await enviarInteracao(duda, "cris_l", "oi");
    expect(await lacoCom(cris, "duda_l")).toMatchObject({ sequencia: 4, estado: "viva" });
  });
});

const diaHa = (n: number) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date(Date.now() - n * 86_400_000));

/** Dupla com sequência de `dias` que fechou ontem. */
async function dupla(x: string, y: string, dias: number) {
  const [a, b] = x < y ? [x, y] : [y, x];
  const d = diaHa(1);
  await exec("REPLACE INTO room_bonds (user_a, user_b, points, level, streak, streak_day, best_streak, last_a, last_b) VALUES (?, ?, 0, 0, ?, ?, ?, ?, ?)", [a, b, dias, d, dias, d, d]);
}
const marcos = (id: string) => query<{ type: string; message: string }>("SELECT type, message FROM notifications WHERE user_id = ? AND type LIKE 'quarto_marco:%'", [id]);

describe("marcos e aviso de risco", () => {
  it("3 dias pagam AP aos dois, uma vez só por dupla", async () => {
    const eva = await conta("eva_m");
    const gil = await conta("gil_m");
    await dupla(eva, gil, 2);
    expect(await enviarInteracao(eva, "gil_m", "oi")).toMatchObject({ ok: true, marco: null }); // falta a outra pessoa
    expect(await enviarInteracao(gil, "eva_m", "oi")).toMatchObject({ ok: true, marco: { dias: 3, ap: 5 } });
    for (const id of [eva, gil]) {
      expect(await saldoAp(id)).toBe(5);
      expect((await marcos(id)).map((m) => m.type)).toEqual(["quarto_marco:3"]);
    }
    await dupla(eva, gil, 2); // quebrou e chegou a 3 de novo
    await enviarInteracao(eva, "gil_m", "oi");
    expect(await enviarInteracao(gil, "eva_m", "oi")).toMatchObject({ ok: true, marco: { dias: 3, ap: 0 } });
    expect(await saldoAp(eva)).toBe(5);
    expect(await marcos(eva)).toHaveLength(1);
  });

  it("conta recém-criada não gera AP, mas a sequência anda", async () => {
    const hugo = await conta("hugo_m");
    const fake = await conta("fake_m", 0, true);
    await dupla(hugo, fake, 2);
    await enviarInteracao(hugo, "fake_m", "oi");
    expect(await enviarInteracao(fake, "hugo_m", "oi")).toMatchObject({ ok: true, laco: { sequencia: 3 }, marco: { dias: 3, ap: 0 } });
    expect(await saldoAp(hugo)).toBe(0);
    expect(await marcos(hugo)).toHaveLength(0);
  });

  it("avisa quem está para perder a sequência, uma vez no dia e só com o quarto aberto", async () => {
    const iara = await conta("iara_m");
    const joao = await conta("joao_m");
    await exec("DELETE FROM room_bonds"); // só esta dupla
    await dupla(iara, joao, 4);
    await exec("INSERT INTO system_config (name, value) VALUES ('sistema.quarto', ?) ON DUPLICATE KEY UPDATE value = VALUES(value)", [JSON.stringify({ admin: true, todos: false })]);
    clearCache();
    expect(await avisarSequenciasEmRisco()).toEqual({ avisos: 0 }); // sistema "quarto" fechado
    await exec("INSERT INTO system_config (name, value) VALUES ('sistema.quarto', ?) ON DUPLICATE KEY UPDATE value = VALUES(value)", [JSON.stringify({ admin: true, todos: true })]);
    clearCache();
    expect(await avisarSequenciasEmRisco()).toEqual({ avisos: 2 });
    expect(await avisarSequenciasEmRisco()).toEqual({ avisos: 0 });
    const [n] = await query<{ message: string }>("SELECT message FROM notifications WHERE user_id = ? AND type LIKE 'quarto_risco:%'", [iara]);
    expect(n.message).toBe("Sua sequência com JOAO_M (4 dias) acaba à meia-noite.");
  });
});
