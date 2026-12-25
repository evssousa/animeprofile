// Pacotes e evolução com banco de verdade: débito exato, raridade mínima, simultâneo, repetição, só ativas, álbum, grátis, desconto, preço visto.
import { randomUUID } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { createPool, exec, query, setPool } from "~/server/db.server";
import { ErroEconomia } from "~/server/economia/carteira.server";
import { alternarSorteio, editarFigurinha, figurinhasDoAlbum } from "~/server/stickers/admin-figurinhas.server";
import { abrirPacote, evoluirFigurinha, ofertaPacotes } from "~/server/stickers/pacotes.server";

let server: Awaited<ReturnType<typeof createDB>>;
const ALB = randomUUID();
const ALB2 = randomUUID();
const first = (_max: number) => 0; // sempre o primeiro da lista (e raridade comum)

async function conta(ap = 10_000) {
  const id = randomUUID();
  await exec("INSERT INTO users (id, email, status, origin) VALUES (?, ?, 'ativo', 'novo')", [id, `${id}@example.com`]);
  await exec("INSERT INTO wallets (user_id, ap_coins, rubis) VALUES (?, ?, 0)", [id, ap]);
  return id;
}
const w = async (id: string) => (await query<Record<string, number>>("SELECT * FROM wallets WHERE user_id = ?", [id]))[0];
const pedido = () => randomUUID();

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  Object.assign(process.env, { DB_NAME: server.dbName, DB_USER: server.username });
  setPool(createPool({ ...config, connectionLimit: 6 }));
  await exec("INSERT INTO sticker_albums (id, slug, name, created_at, updated_at) VALUES (?, 'alb-um', 'Álbum Um', NOW(3), NOW(3)), (?, 'alb-dois', 'Álbum Dois', NOW(3), NOW(3))", [ALB, ALB2]);
  // Álbum Um: 3 comuns (xp 10) + 1 lendária inativa. Álbum Dois: 5 comuns.
  for (const [id, alb, rar, xp, ativo] of [["a1", ALB, "comum", 10, 1], ["a2", ALB, "comum", 10, 1], ["a3", ALB, "comum", 10, 1], ["a4", ALB, "lendario", 99, 0],
    ["b1", ALB2, "comum", 10, 1], ["b2", ALB2, "comum", 10, 1], ["b3", ALB2, "comum", 10, 1], ["b4", ALB2, "comum", 10, 1], ["b5", ALB2, "comum", 10, 1]] as const) {
    await exec("INSERT INTO sticker_catalog (id, album_id, rarity, xp, active, created_at, updated_at) VALUES (?, ?, ?, ?, ?, NOW(3), NOW(3))", [id, alb, rar, xp, ativo]);
  }
}, 120_000);
afterAll(async () => {
  await server?.stop();
});

describe("pacotes", () => {
  it("debita o preço exato, grava a figurinha, o XP, o histórico e a oferta reflete o saldo", async () => {
    const u = await conta();
    const r = await abrirPacote(u, { tipo: "geral5_comum", pedido: pedido() }, first);
    expect(r.resultado.figurinhas).toHaveLength(6);
    expect(r.resultado.figurinhas[0]).toMatchObject({ id: "a1", novo: true, numero: 1, anime: expect.any(String) });
    expect((await w(u)).ap_coins).toBe(10_000 - 1_000);
    expect((await w(u)).xp).toBe(60);
    expect(Number((await query<{ n: number }>("SELECT COUNT(*) n FROM sticker_pulls WHERE user_id = ?", [u]))[0].n)).toBe(1);
    expect((await ofertaPacotes(u)).saldo.ap).toBe(9_000);
  });

  it("sem saldo: nada muda; repetir o mesmo pedido cobra uma vez só", async () => {
    const pobre = await conta(100);
    await expect(abrirPacote(pobre, { tipo: "geral5_comum", pedido: pedido() }, first)).rejects.toBeInstanceOf(ErroEconomia);
    expect((await w(pobre)).ap_coins).toBe(100);
    expect(Number((await query<{ n: number }>("SELECT COUNT(*) n FROM user_stickers WHERE user_id = ?", [pobre]))[0].n)).toBe(0);
    const u = await conta();
    const ped = pedido();
    await abrirPacote(u, { tipo: "geral5_comum", pedido: ped }, first);
    const outra = await abrirPacote(u, { tipo: "geral5_comum", pedido: ped }, first);
    expect(outra.repetido).toBe(true);
    expect((await w(u)).ap_coins).toBe(9_000);
  });

  it("dois pacotes simultâneos com saldo para um: um passa, o outro falha", async () => {
    const u = await conta(1_050);
    const r = await Promise.allSettled([abrirPacote(u, { tipo: "geral5_comum", pedido: pedido() }, first), abrirPacote(u, { tipo: "geral5_comum", pedido: pedido() }, first)]);
    expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(1);
    expect((await w(u)).ap_coins).toBe(50);
  });

  it("só sai figurinha ativa; repetida soma count e fragmento", async () => {
    const u = await conta();
    const r = await abrirPacote(u, { tipo: "geral5_comum", pedido: pedido() }, (max) => max - 1); // raridade alta pedida, mas só há comuns ativos no fallback
    expect(r.resultado.figurinhas.every((f) => f.id !== "a4")).toBe(true);
    const total = Number((await query<{ n: number }>("SELECT SUM(count) n FROM user_stickers WHERE user_id = ?", [u]))[0].n);
    expect(total).toBe(6);
    expect(r.resultado.novas + r.resultado.fragmentos).toBe(6);
    const frag = Number((await query<{ n: number }>("SELECT SUM(fragments) n FROM user_stickers WHERE user_id = ?", [u]))[0].n);
    expect(frag).toBe(r.resultado.fragmentos);
  });

  it("pacote de álbum só traz figurinhas daquele álbum", async () => {
    const u = await conta();
    const r = await abrirPacote(u, { tipo: "album5", albumId: ALB2, pedido: pedido() }, first);
    expect(r.resultado.figurinhas).toHaveLength(6);
    expect(r.resultado.figurinhas.every((f) => f.id.startsWith("b"))).toBe(true);
    expect(r.resultado.custo.ap).toBe(2300);
    await expect(abrirPacote(u, { tipo: "album5", pedido: pedido() }, first)).rejects.toThrow("Escolha um álbum");
  });

  it("completar o álbum paga uma vez (150 + 3×10 + 100 AP, 200 + 3×15 XP)", async () => {
    const u = await conta(100_000);
    let i = 0;
    const ciclo = (max: number) => i++ % max; // percorre a lista do álbum
    await abrirPacote(u, { tipo: "album5", albumId: ALB, pedido: pedido() }, ciclo);
    await abrirPacote(u, { tipo: "album5", albumId: ALB, pedido: pedido() }, (max) => i++ % max);
    const ap = (await w(u)).ap_coins;
    expect(Number((await query<{ n: number }>("SELECT COUNT(*) n FROM user_album_completions WHERE user_id = ? AND album_id = ?", [u, ALB]))[0].n)).toBe(1);
    expect(ap).toBe(100_000 - 2 * 2300 + 280);
    await abrirPacote(u, { tipo: "album5", albumId: ALB, pedido: pedido() }, ciclo); // completo de novo: não paga outra vez
    expect((await w(u)).ap_coins).toBe(ap - 2300);
  });

  it("primeiro pacote grátis: uma vez, e não para quem já tem figurinha", async () => {
    const novo = await conta(0);
    expect((await ofertaPacotes(novo)).gratis).toBe(true);
    const r = await abrirPacote(novo, { tipo: "gratis", pedido: pedido() }, first);
    expect(r.resultado.figurinhas).toHaveLength(9);
    expect((await w(novo)).ap_coins).toBe(0);
    await expect(abrirPacote(novo, { tipo: "gratis", pedido: pedido() }, first)).resolves.toMatchObject({ repetido: true });
    const velho = await conta();
    await abrirPacote(velho, { tipo: "geral5_comum", pedido: pedido() }, first);
    expect((await ofertaPacotes(velho)).gratis).toBe(false);
    await expect(abrirPacote(velho, { tipo: "gratis", pedido: pedido() }, first)).rejects.toThrow("grátis");
  });

  it("desconto só no álbum da semana e preço visto diferente recusa sem cobrar", async () => {
    const u = await conta();
    await exec("INSERT INTO weekly_featured_album (week_key, album_id, discount_pct) VALUES (?, ?, 40) ON DUPLICATE KEY UPDATE album_id = VALUES(album_id), discount_pct = 40", [semana(), ALB2]);
    const r = await abrirPacote(u, { tipo: "album5", albumId: ALB2, pedido: pedido(), precoVisto: { ap: 1380 } }, first);
    expect(r.resultado.custo).toMatchObject({ ap: 1380, desconto: 40 });
    const sem = await abrirPacote(u, { tipo: "album5", albumId: ALB, pedido: pedido() }, first);
    expect(sem.resultado.custo.desconto).toBe(0);
    const antes = (await w(u)).ap_coins;
    await expect(abrirPacote(u, { tipo: "album5", albumId: ALB2, pedido: pedido(), precoVisto: { ap: 2300 } }, first)).rejects.toThrow("preço mudou");
    expect((await w(u)).ap_coins).toBe(antes);
  });

  it("pacotes por raridade: as 6 respeitam a mínima, e sem figurinha que sirva não cobra", async () => {
    const u = await conta(100_000);
    await expect(abrirPacote(u, { tipo: "geral5_lendario", pedido: pedido() }, first)).rejects.toThrow("Não há figurinhas");
    expect((await w(u)).ap_coins).toBe(100_000);
    for (const [id, rar] of [["r1", "raro"], ["e1", "epico"], ["l1", "lendario"]]) await exec("INSERT INTO sticker_catalog (id, album_id, rarity, xp, active, created_at, updated_at) VALUES (?, ?, ?, 5, 1, NOW(3), NOW(3))", [id, ALB2, rar]);
    try {
      let i = 0;
      const varia = (max: number) => (i += 7) % max;
      const casos = [["geral5_raro", 3000, ["raro", "epico", "lendario"]], ["geral5_epico", 9000, ["epico", "lendario"]], ["geral5_lendario", 30000, ["lendario"]]] as const;
      for (const [tipo, preco, aceitas] of casos) {
        const antes = (await w(u)).ap_coins;
        for (const rng of [first, varia, (max: number) => max - 1]) {
          if ((await w(u)).ap_coins < preco) await exec("UPDATE wallets SET ap_coins = 100000 WHERE user_id = ?", [u]);
          const r = await abrirPacote(u, { tipo, pedido: pedido(), precoVisto: { ap: preco } }, rng);
          expect(r.resultado.figurinhas).toHaveLength(6);
          expect(r.resultado.figurinhas.every((f) => (aceitas as readonly string[]).includes(f.rarity))).toBe(true);
          expect(r.resultado.dourado).toBe(false);
          expect(r.resultado.custo.ap).toBe(preco);
        }
        expect(antes).toBeGreaterThan(0);
      }
    } finally {
      await exec("DELETE FROM sticker_catalog WHERE id IN ('r1','e1','l1')");
    }
  });

  it("evoluir gasta os fragmentos certos e para em 5 estrelas", async () => {
    const u = await conta();
    await exec("INSERT INTO user_stickers (user_id, sticker_id, count, stars, fragments) VALUES (?, 'a1', 3, 0, 4)", [u]);
    await expect(evoluirFigurinha(u, "a2", pedido())).rejects.toThrow("ainda não tem");
    expect((await evoluirFigurinha(u, "a1", pedido())).resultado).toEqual({ estrelas: 1, fragmentos: 1 });
    await expect(evoluirFigurinha(u, "a1", pedido())).rejects.toThrow("Faltam 9 fragmentos");
    await exec("UPDATE user_stickers SET stars = 5, fragments = 500 WHERE user_id = ?", [u]);
    await expect(evoluirFigurinha(u, "a1", pedido())).rejects.toThrow("5 estrelas");
  });

  it("painel: tirar do sorteio faz parar de sair e a figurinha continua com quem tem; raridade só aceita as válidas", async () => {
    const u = await conta();
    await exec("INSERT INTO user_stickers (user_id, sticker_id, count) VALUES (?, 'b1', 1)", [u]);
    await alternarSorteio("b1", false);
    for (let k = 0; k < 4; k++) {
      const r = await abrirPacote(u, { tipo: "album5", albumId: ALB2, pedido: pedido() }, (max) => k % max);
      expect(r.resultado.figurinhas.every((f) => f.id !== "b1")).toBe(true);
    }
    expect(Number((await query<{ n: number }>("SELECT count n FROM user_stickers WHERE user_id = ? AND sticker_id = 'b1'", [u]))[0].n)).toBe(1);
    await alternarSorteio("b1", true);
    expect(await editarFigurinha("b1", { rarity: "mitico" })).toBe(0);
    expect(await editarFigurinha("b1", { name: "Nome novo" })).toBe(1);
    expect((await figurinhasDoAlbum(ALB2))!.figurinhas.find((f) => f.id === "b1")).toMatchObject({ name: "Nome novo", active: true });
    expect((await figurinhasDoAlbum(ALB2))!.figurinhas.find((f) => f.id === "b1")!.donos).toBeGreaterThanOrEqual(1);
  });
});

function semana() {
  // mesma conta de isoWeekKey (importar do módulo evita divergência)
  return isoWeekKeyAgora();
}
import { isoWeekKey } from "~/server/stickers/stickers.server";
const isoWeekKeyAgora = () => isoWeekKey(new Date());
