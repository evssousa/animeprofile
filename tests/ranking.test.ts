// Ranking (docs/plano-ranking.md): regras puras e as consultas com banco de verdade.
import { randomUUID } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { faltaParaPassar, inicioPeriodo, lerFiltros, linkFiltros, unidade } from "~/lib/ranking";
import { clearCache } from "~/server/cache.server";
import { createPool, exec, setPool } from "~/server/db.server";
import { comPosicoes, minhaPosicao, topRanking } from "~/server/ranking/ranking.server";

describe("regras", () => {
  it("lê filtros com padrão e corrige o inválido", () => {
    expect(lerFiltros(new URLSearchParams(""))).toEqual({ metrica: "xp", periodo: "semana", escopo: "todos" });
    expect(lerFiltros(new URLSearchParams("m=checkin&p=mes&q=seguindo"))).toEqual({ metrica: "checkin", periodo: "mes", escopo: "seguindo" });
    expect(lerFiltros(new URLSearchParams("m=colecao&p=semana")).periodo).toBe("geral");
    expect(lerFiltros(new URLSearchParams("m=zzz&p=ano")).metrica).toBe("xp");
  });
  it("link sai limpo nos padrões", () => {
    expect(linkFiltros({ metrica: "xp", periodo: "semana", escopo: "todos" })).toBe("/ranking");
    expect(linkFiltros({ metrica: "colecao", periodo: "geral", escopo: "seguindo" })).toBe("/ranking?m=colecao&q=seguindo");
    expect(linkFiltros({ metrica: "xp", periodo: "geral", escopo: "todos" })).toBe("/ranking?p=geral");
  });
  it("semana começa na segunda na virada (12h Brasília = 15h UTC)", () => {
    // quinta 17/12/2026 15h Brasília
    expect(inicioPeriodo("semana", new Date("2026-12-17T18:00:00Z"), 12)).toEqual({ dia: "2026-12-14", utc: "2026-12-14 15:00:00" });
    // segunda 14/12 às 11h Brasília ainda é a semana anterior
    expect(inicioPeriodo("semana", new Date("2026-12-14T14:00:00Z"), 12)?.dia).toBe("2026-12-07");
    expect(inicioPeriodo("mes", new Date("2026-12-17T18:00:00Z"), 12)).toEqual({ dia: "2026-12-01", utc: "2026-12-01 15:00:00" });
    expect(inicioPeriodo("geral", new Date(), 12)).toBeNull();
  });
  it("empate divide a posição e o falta pede 1 a mais", () => {
    expect(comPosicoes([{ valor: 9 }, { valor: 5 }, { valor: 5 }, { valor: 2 }])).toEqual([1, 2, 2, 4]);
    expect(faltaParaPassar(10, 10)).toBe(1);
    expect(faltaParaPassar(3, 10)).toBe(8);
    expect(unidade("checkin", "geral", 1)).toBe("dia seguido");
  });
});

describe("com banco", () => {
  let server: Awaited<ReturnType<typeof createDB>>;
  const agora = new Date("2026-12-17T18:00:00Z");

  async function conta(username: string | null, w: { xp?: number; streak_days?: number; last_check_in?: string } = {}, extra: { status?: string; banido?: boolean } = {}) {
    const id = randomUUID();
    await exec("INSERT INTO users (id, email, status, origin) VALUES (?, ?, ?, 'novo')", [id, `${id}@example.com`, extra.status ?? "ativo"]);
    await exec("INSERT INTO profiles (id, username, display_name, banned_until) VALUES (?, ?, ?, ?)", [id, username, username ? username.toUpperCase() : null, extra.banido ? "2099-01-01 00:00:00" : null]);
    await exec("INSERT INTO wallets (user_id, xp, streak_days, last_check_in) VALUES (?, ?, ?, ?)", [id, w.xp ?? 0, w.streak_days ?? 0, w.last_check_in ?? null]);
    return id;
  }
  const xp = (id: string, delta: number, quando: string, source = "checkin") =>
    exec("INSERT INTO wallet_ledger (op_id, user_id, currency, delta, balance_after, source, created_at) VALUES (1, ?, 'xp', ?, 0, ?, ?)", [id, delta, source, quando]);
  const checkin = (id: string, dia: string) => exec("INSERT INTO check_ins (id, user_id, check_in_date) VALUES (?, ?, ?)", [randomUUID(), id, dia]);

  beforeAll(async () => {
    server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
    const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
    await migrate(config, () => {});
    setPool(createPool({ ...config, connectionLimit: 4 }));
  }, 120_000);
  afterAll(async () => {
    setPool(undefined);
    await server?.stop();
  });
  beforeEach(async () => {
    await exec("DELETE FROM users");
    clearCache();
  });

  it("XP da semana soma só o período, sem admin, e respeita quem pode aparecer", async () => {
    const ana = await conta("ana", { xp: 5000 });
    const bia = await conta("bia", { xp: 100 });
    const caio = await conta("caio");
    const banido = await conta("dudu", {}, { banido: true });
    const semArroba = await conta(null);
    const inativo = await conta("eva", {}, { status: "suspenso" });
    await xp(ana, 30, "2026-12-15 12:00:00");
    await xp(ana, 999, "2026-12-14 14:59:00"); // antes da virada de segunda: semana passada
    await xp(bia, 80, "2026-12-16 10:00:00");
    await xp(caio, 500, "2026-12-16 10:00:00", "admin");
    for (const u of [banido, semArroba, inativo]) await xp(u, 900, "2026-12-16 10:00:00");

    const top = await topRanking({ metrica: "xp", periodo: "semana", escopo: "todos" }, null, agora);
    expect(top.map((l) => [l.username, l.valor, l.posicao])).toEqual([["bia", 80, 1], ["ana", 30, 2]]);

    const geral = await topRanking({ metrica: "xp", periodo: "geral", escopo: "todos" }, null, agora);
    expect(geral[0]).toMatchObject({ username: "ana", valor: 5000, nome: "ANA" });

    const eu = await minhaPosicao({ metrica: "xp", periodo: "semana", escopo: "todos" }, ana, agora);
    expect(eu).toMatchObject({ posicao: 2, valor: 30, total: 2, acima: { username: "bia", valor: 80 } });
    const fora = await minhaPosicao({ metrica: "xp", periodo: "semana", escopo: "todos" }, caio, agora);
    expect(fora).toMatchObject({ posicao: null, valor: null, total: 2 });
  });

  it("check-in: contagem no mês e sequência viva no geral", async () => {
    const ana = await conta("ana", { streak_days: 12, last_check_in: "2026-12-16" });
    const bia = await conta("bia", { streak_days: 40, last_check_in: "2026-12-10" }); // perdeu a sequência
    await checkin(ana, "2026-12-02");
    await checkin(ana, "2026-12-03");
    await checkin(bia, "2026-11-30");
    await checkin(bia, "2026-12-16");

    const mes = await topRanking({ metrica: "checkin", periodo: "mes", escopo: "todos" }, null, agora);
    expect(mes.map((l) => [l.username, l.valor])).toEqual([["ana", 2], ["bia", 1]]);
    const geral = await topRanking({ metrica: "checkin", periodo: "geral", escopo: "todos" }, null, agora);
    expect(geral.map((l) => [l.username, l.valor])).toEqual([["ana", 12]]);
  });

  it("Quem eu sigo: só eu e quem eu sigo", async () => {
    const ana = await conta("ana", { xp: 10 });
    const bia = await conta("bia", { xp: 20 });
    await conta("caio", { xp: 30 });
    await exec("INSERT INTO user_follows (follower_id, following_id) VALUES (?, ?)", [ana, bia]);
    const top = await topRanking({ metrica: "xp", periodo: "geral", escopo: "seguindo" }, ana, agora);
    expect(top.map((l) => l.username)).toEqual(["bia", "ana"]);
    const eu = await minhaPosicao({ metrica: "xp", periodo: "geral", escopo: "seguindo" }, ana, agora);
    expect(eu).toMatchObject({ posicao: 2, total: 2, acima: { username: "bia" } });
  });
});
