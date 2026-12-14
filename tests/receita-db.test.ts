// Receita: totais por origem, série com dias vazios, circulação e mais vendidos.
import { randomUUID } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { createPool, exec, setPool } from "~/server/db.server";
import { csvCompras, historicoReais, lerFiltros } from "~/server/admin/receita-historico.server";
import { circulacao, fluxo, lerPeriodo, maisVendidos, serie } from "~/server/admin/receita.server";

let server: Awaited<ReturnType<typeof createDB>>;
const USER = randomUUID();

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  Object.assign(process.env, { DB_NAME: server.dbName, DB_USER: server.username });
  setPool(createPool({ ...config, connectionLimit: 4 }));
  await exec("INSERT INTO users (id, email, status, origin) VALUES (?, 'a@example.com', 'ativo', 'novo')", [USER]);
  await exec("INSERT INTO wallets (user_id, ap_coins, rubis, premium_plan, premium_until) VALUES (?, 500, 3, 'ouro', UTC_TIMESTAMP(3) + INTERVAL 5 DAY)", [USER]);
  for (const [i, [moeda, delta, origem]] of ([["ap", 100, "checkin"], ["ap", -50, "loja"], ["rubi", -2, "pacote"], ["ap", 7, "coisa_nova"], ["xp", 10, "checkin"]] as const).entries()) {
    await exec("INSERT INTO wallet_ledger (op_id, user_id, currency, delta, balance_after, source) VALUES (?, ?, ?, ?, 0, ?)", [i + 1, USER, moeda, delta, origem]);
  }
  await exec("INSERT INTO profile_frames (id, label, anime, description, category, tier, price, currency, image_url) VALUES ('f1', 'Sakura', '', '', 'comum', 'raro', 50, 'coins', '/m.png')");
  await exec("INSERT INTO user_profile_frames (user_id, frame_id, price_paid) VALUES (?, 'f1', 50)", [USER]);
  await exec("INSERT INTO profiles (id, username) VALUES (?, 'naruto')", [USER]);
  for (const [status, valor, reembolso, ambiente] of [["paid", 1000, 0, "live"], ["partially_refunded", 2000, 500, "live"], ["pending", 9000, 0, "live"], ["paid", 7000, 0, "sandbox"]] as const) {
    await exec(
      `INSERT INTO rubi_purchases (id, user_id, kind, price_id, description, amount_cents, currency, rubis_credited, status, refunded_amount_cents, environment, created_at, imported_at)
       VALUES (?, ?, 'pix_pack', 'p1', '=Pacote', ?, 'brl', 10, ?, ?, ?, '2026-11-10 12:00:00', UTC_TIMESTAMP(3))`,
      [randomUUID(), USER, valor, status, reembolso, ambiente],
    );
  }
}, 120_000);
afterAll(async () => {
  await server?.stop();
});

describe("receita", () => {
  it("soma por origem, sem XP, e mostra origem desconhecida pelo nome", async () => {
    const f = await fluxo("7");
    expect(f.ap.entrou).toEqual([{ origem: "Check-in", valor: 100 }, { origem: "coisa_nova", valor: 7 }]);
    expect(f.ap.saiu).toEqual([{ origem: "Loja de perfil", valor: 50 }]);
    expect(f.rubi.saiu).toEqual([{ origem: "Pacotes de figurinha", valor: 2 }]);
  });

  it("série tem um ponto por dia; no tudo, por mês", async () => {
    const s = await serie("7");
    expect(s).toHaveLength(7);
    expect(s[6]).toMatchObject({ entrou: 107, saiu: 50 });
    expect((await serie("tudo"))[0].dia).toMatch(/^\d{4}-\d{2}$/);
    expect(lerPeriodo("999")).toBe("30");
  });

  it("histórico em reais: líquido sem pendentes nem testes, filtros e CSV", async () => {
    const h = await historicoReais(lerFiltros(new URLSearchParams()));
    expect(h).toMatchObject({ existe: true, liquido: 2500, vendas: 2, compradores: 1, recorrentes: 1, ticket: 1250, reembolsoValor: 500, reembolsos: 1, testes: 1, total: 4 });
    expect(h.meses).toEqual([{ dia: "2026-11", entrou: 2500, saiu: 0 }]);
    // 7 dias antes do corte de 15/11 pega o dia 10; a busca aceita @
    expect((await historicoReais(lerFiltros(new URLSearchParams("h=7&q=@naru&s=outras")))).total).toBe(2);
    const csv = await csvCompras(lerFiltros(new URLSearchParams("s=reembolsadas")));
    expect(csv.startsWith("\uFEFFData;Pessoa;")).toBe(true);
    expect(csv).toContain(`10/11/2026;"naruto";"'=Pacote";"Reembolso parcial";20,00;5,00;15,00;10`);
  });

  it("circulação e mais vendidos", async () => {
    expect(await circulacao()).toEqual({ ap: 500, rubis: 3, contas: 1, premium: [{ plano: "ouro", n: 1 }] });
    expect(await maisVendidos("30")).toEqual([{ tipo: "Moldura", nome: "Sakura", vendas: 1, ap: 50 }]);
  });
});
