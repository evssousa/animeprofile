// Ciclo das figurinhas: o pacote do dia (um por dia, depois do presente) e a venda de repetidas (última cópia, fragmentos, simultâneo, saldo).
import { randomUUID } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { createPool, exec, query, setPool } from "~/server/db.server";
import { abrirPacote, ofertaPacotes, pacotesGratis, repetidasLivres, venderFigurinhas } from "~/server/stickers/pacotes.server";

let server: Awaited<ReturnType<typeof createDB>>;
const ALB = randomUUID();
const p = () => randomUUID();
async function conta(figs: [id: string, copias: number, fragmentos: number][] = []) {
  const id = randomUUID();
  await exec("INSERT INTO users (id, email, status, origin) VALUES (?, ?, 'ativo', 'novo')", [id, `${id}@example.com`]);
  await exec("INSERT INTO wallets (user_id, ap_coins, rubis) VALUES (?, 100, 0)", [id]);
  for (const [s, c, f] of figs) await exec("INSERT INTO user_stickers (user_id, sticker_id, count, stars, fragments) VALUES (?, ?, ?, 0, ?)", [id, s, c, f]);
  return id;
}
const carteira = async (id: string) => (await query<Record<string, number>>("SELECT ap_coins, weekly_coins, total_coins_earned FROM wallets WHERE user_id = ?", [id]))[0];
const fig = async (u: string, s: string) => (await query<{ count: number; fragments: number }>("SELECT count, fragments FROM user_stickers WHERE user_id = ? AND sticker_id = ?", [u, s]))[0];

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  Object.assign(process.env, { DB_NAME: server.dbName, DB_USER: server.username });
  setPool(createPool({ ...config, connectionLimit: 6 }));
  await exec("INSERT INTO sticker_albums (id, slug, name, created_at, updated_at) VALUES (?, 'alb', 'Álbum', NOW(3), NOW(3))", [ALB]);
  for (const [id, r] of [["c1", "comum"], ["c2", "comum"], ["r1", "raro"], ["l1", "lendario"]]) await exec("INSERT INTO sticker_catalog (id, album_id, rarity, xp, active, created_at, updated_at) VALUES (?, ?, ?, 5, 1, NOW(3), NOW(3))", [id, ALB, r]);
}, 120_000);
afterAll(async () => {
  setPool(undefined);
  await server?.stop();
});

describe("pacote do dia", () => {
  it("vem depois do presente, traz 3, não cobra, vale uma vez e volta ao meio-dia", async () => {
    const u = await conta();
    const manha = new Date("2027-01-05T14:00:00Z"); // 11h em Brasília: ainda é o dia anterior do check-in
    expect(await pacotesGratis(u, manha)).toEqual({ gratis: true, diario: false });
    await expect(abrirPacote(u, { tipo: "diario", pedido: p() }, undefined, manha)).rejects.toMatchObject({ codigo: "presente_antes" });
    await abrirPacote(u, { tipo: "gratis", pedido: p() }, undefined, manha);
    expect(await pacotesGratis(u, manha)).toEqual({ gratis: false, diario: true });
    const saldo = (await carteira(u)).ap_coins;
    const [a, b] = await Promise.all([abrirPacote(u, { tipo: "diario", pedido: p() }, undefined, manha), abrirPacote(u, { tipo: "diario", pedido: p() }, undefined, manha)]);
    expect([a.repetido, b.repetido].sort()).toEqual([false, true]);
    expect(a.resultado.figurinhas).toHaveLength(3);
    expect(Number((await query<{ n: number }>("SELECT COUNT(*) n FROM sticker_pulls WHERE user_id = ? AND kind = 'diario'", [u]))[0].n)).toBe(1);
    expect((await carteira(u)).ap_coins).toBeGreaterThanOrEqual(saldo); // prêmio de nível ou de álbum pode somar; nunca desconta
    expect((await ofertaPacotes(u, null, manha))).toMatchObject({ diario: false, proximoDiario: "2027-01-05T15:00:00.000Z" });
    expect((await pacotesGratis(u, new Date("2027-01-05T15:00:00Z"))).diario).toBe(true);
  });
});

describe("venda de repetidas", () => {
  it("por raridade: guarda a última cópia, gasta fragmentos, paga certo e não conta como ganho", async () => {
    const u = await conta([["c1", 5, 4], ["c2", 6, 2], ["r1", 1, 0], ["l1", 3, 2]]);
    expect(await repetidasLivres(u)).toEqual({ comum: 6, raro: 0, epico: 0, lendario: 2 });
    const r = await venderFigurinhas(u, { pedido: p(), apVisto: 120, raridades: ["comum", "raro"] });
    expect(r.resultado).toEqual({ qtd: 6, ap: 120, saldo: 220 });
    expect(await fig(u, "c1")).toMatchObject({ count: 1, fragments: 0 });
    expect(await fig(u, "c2")).toMatchObject({ count: 4, fragments: 0 });
    expect(await fig(u, "l1")).toMatchObject({ count: 3, fragments: 2 });
    expect(await carteira(u)).toMatchObject({ ap_coins: 220, weekly_coins: 0, total_coins_earned: 0 });
    await expect(venderFigurinhas(u, { pedido: p(), apVisto: 0, raridades: ["comum"] })).rejects.toMatchObject({ codigo: "nada" });
  });
  it("por figurinha: mais do que há livre, valor diferente ou figurinha de outra pessoa não vendem nada", async () => {
    const u = await conta([["r1", 3, 2]]);
    for (const pedido of [{ apVisto: 180, itens: [{ id: "r1", qtd: 3 }] }, { apVisto: 999, itens: [{ id: "r1", qtd: 1 }] }, { apVisto: 60, itens: [{ id: "r1", qtd: 1 }, { id: "c1", qtd: 1 }] }])
      await expect(venderFigurinhas(u, { pedido: p(), ...pedido })).rejects.toMatchObject({ codigo: "mudou" });
    expect(await fig(u, "r1")).toMatchObject({ count: 3, fragments: 2 });
    expect((await carteira(u)).ap_coins).toBe(100);
  });
  it("clique duplo e duas abas: paga uma vez", async () => {
    const u = await conta([["l1", 2, 1]]);
    const venda = { pedido: p(), apVisto: 800, itens: [{ id: "l1", qtd: 1 }] };
    const r = await Promise.allSettled([venderFigurinhas(u, venda), venderFigurinhas(u, venda), venderFigurinhas(u, { ...venda, pedido: p() })]);
    expect(r.filter((x) => x.status === "fulfilled").length).toBe(2); // a repetida devolve o mesmo resultado
    expect((await carteira(u)).ap_coins).toBe(900);
    expect(await fig(u, "l1")).toMatchObject({ count: 1, fragments: 0 });
  });
});
