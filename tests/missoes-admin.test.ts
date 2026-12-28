// Painel de missões (admin.server) com banco de verdade: ligar/desligar, editar, criar e a regra do orçamento.
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { createPool, exec, query, setPool } from "~/server/db.server";
import { lerConfig, limparCacheConfig, salvarConfig } from "~/server/economia/config.server";
import { alternarMissao, criarMissao, listarMissoesAdmin, salvarMissao } from "~/server/missoes/admin.server";
import { limparCacheMissoes } from "~/server/missoes/catalogo.server";

let server: Awaited<ReturnType<typeof createDB>>;
beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  Object.assign(process.env, { DB_NAME: server.dbName, DB_USER: server.username });
  setPool(createPool({ ...config, connectionLimit: 4 }));
}, 120_000);
afterAll(async () => {
  setPool(undefined);
  await server?.stop();
});

const base = { description: "d", route: "/noticias" };

describe("admin de missões", () => {
  it("lista as 62 missões (migrations 050 a 082) e o orçamento cabe nos tetos", async () => {
    const p = await listarMissoesAdmin();
    expect(p.missoes).toHaveLength(19 + 25 + 3 + 3 + 1 + 2 + 3 + 2 + 4);
    expect(p.erros).toEqual([]);
    expect(p.orcamento.diariaAp + p.orcamento.bonusAp).toBeLessThanOrEqual(p.orcamento.tetoApDia);
  });

  it("desliga e liga de novo, registrando no log", async () => {
    expect((await alternarMissao("d_comentar_1", false)).ok).toBe(true);
    limparCacheMissoes();
    expect((await listarMissoesAdmin()).missoes.find((m) => m.code === "d_comentar_1")?.is_active).toBe(false);
    expect((await alternarMissao("d_comentar_1", true)).ok).toBe(true);
    const n = await query<{ n: number }>("SELECT COUNT(*) n FROM admin_log WHERE action = 'missao'");
    expect(Number(n[0].n)).toBeGreaterThanOrEqual(2);
  });

  it("recusa salvar prêmio que estoura o teto diário", async () => {
    const r = await salvarMissao({ code: "d_checkin", target: 1, coins: 9999, xp: 1, title: "t", ...base });
    expect(r.ok).toBe(false);
  });

  it("edita uma missão dentro do orçamento", async () => {
    const r = await salvarMissao({ code: "u_perfil", target: 1, coins: 50, xp: 10, title: "Perfil completo", ...base });
    expect(r.ok).toBe(true);
  });

  it("cria missão única nova e recusa rota inválida e período errado de evento de valor", async () => {
    const r = await criarMissao({ event: "ler_materia", period: "unica", target: 50, coins: 20, xp: 5, title: "Leitor veterano", ...base });
    expect(r.ok).toBe(true);
    expect((await criarMissao({ event: "ler_materia", period: "unica", target: 50, coins: 20, xp: 5, title: "Leitor veterano", ...base })).ok).toBe(true); // código com sufixo
    expect((await criarMissao({ event: "ler_materia", period: "unica", target: 5, coins: 1, xp: 1, title: "x", description: "", route: "http://x" })).ok).toBe(false);
    expect((await criarMissao({ event: "nivel", period: "diaria", target: 5, coins: 1, xp: 1, title: "Nível", ...base })).ok).toBe(false);
  });

  it("salvarConfig recusa baixar o teto abaixo do que o catálogo paga", async () => {
    limparCacheConfig();
    const r = await salvarConfig("admin", { ...(await lerConfig()), "missoes.teto_diario_ap": 10 });
    expect(r.ok).toBe(false);
  });
});
