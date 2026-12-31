// Página /conquistas com banco. docs/plano-conquistas.md.
import { randomUUID } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { clearCache } from "~/server/cache.server";
import { createPool, exec, setPool } from "~/server/db.server";
import { ACOES_EVENTO, CONTADORES } from "~/server/perfil/entrega-conquistas.server";
import { paginaConquistas } from "~/server/perfil/pagina-conquistas.server";

let server: Awaited<ReturnType<typeof createDB>>;
const VESPERA = new Date("2026-12-30T15:00:00Z");
const ids: Record<string, string> = {};
const conquista = async (slug: string, tipo: string | null, meta: number, x: { secreta?: number; ate?: string; raridade?: string } = {}) => {
  ids[slug] = randomUUID();
  await exec("INSERT INTO achievements (id, slug, name, description, category, rarity, icon, xp_reward, coin_reward, requirement_type, requirement_value, is_secret, available_until, image_url) VALUES (?,?,?,'texto','geral',?,'Star',0,0,?,?,?,?,?)", [ids[slug], slug, slug, x.raridade ?? "comum", tipo, meta, x.secreta ?? 0, x.ate ?? null, tipo?.startsWith("event:") ? "/media/x.png" : null]);
};
const sistema = async (id: string, todos: boolean) => {
  await exec("REPLACE INTO system_config (name, value) VALUES (?, ?)", [`sistema.${id}`, JSON.stringify({ admin: todos, todos })]);
  clearCache();
};
const conta = async (dias = 0) => {
  const id = randomUUID();
  await exec("INSERT INTO users (id, email, status, origin, last_login_at) VALUES (?, ?, 'ativo', 'novo', ?)", [id, `${id}@example.com`, VESPERA]);
  await exec("INSERT INTO profiles (id, username, display_name) VALUES (?, ?, 'Pessoa')", [id, `p_${id.slice(0, 8)}`]);
  await exec("INSERT INTO wallets (user_id, ap_coins, xp, max_streak_days) VALUES (?, 0, 0, ?)", [id, dias]);
  return id;
};
const tem = (u: string, slug: string) => exec("INSERT INTO user_achievements (id, user_id, achievement_id, earned_at) VALUES (?, ?, ?, ?)", [randomUUID(), u, ids[slug], VESPERA]);

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  setPool(createPool({ ...config, connectionLimit: 4 }));
  for (const s of ["missoes", "checkin", "comentarios"]) await sistema(s, true);
  await sistema("blog", false);
  await conquista("cadastro", "account_created", 1);
  await conquista("s7", "streak_days", 7);
  await conquista("s30", "streak_days", 30, { raridade: "raro" });
  await conquista("s365", "streak_days", 365, { raridade: "lendario" });
  await conquista("segredo", "account_created", 1, { secreta: 1 });
  await conquista("saldo", "total_coins_earned", 1);
  await conquista("post", "blog_posts_published", 1);
  await conquista("fundador", "founder", 1, { raridade: "lendario" });
  await conquista("antiga", "account_created", 1, { ate: "2020-01-01 00:00:00" });
  await conquista("reveillon", "event:reveillon_otaku", 1);
  await conquista("ano-novo", "event:ano_novo_otaku", 1);
  for (const [slug, m, d] of [["reveillon_otaku", 12, 31], ["ano_novo_otaku", 1, 1]] as const) await exec("REPLACE INTO event_achievement_calendar (slug, start_month, start_day, end_month, end_day, activity, threshold) VALUES (?,?,?,?,?,'check_in',1)", [slug, m, d, m, d]);
}, 120_000);
afterAll(async () => {
  setPool(undefined);
  await server?.stop();
});

describe("página de conquistas", () => {
  it("as contagens de uma pessoa rodam e só trazem ela", async () => {
    const u = await conta(3);
    await conta(9);
    for (const [t, f] of Object.entries(CONTADORES)) expect([...(await f(u)).keys()].filter((k) => k !== u), t).toEqual([]);
    for (const [a, f] of Object.entries(ACOES_EVENTO)) expect(await f({ inicio: "2026-12-31", fim: "2026-12-31" }, u), a).toBeInstanceOf(Map);
    expect((await CONTADORES.streak_days(u)).get(u)).toBe(3);
  });
  it("sem conta: só o que dá para ganhar, sem secretas, saldo, sistema fechado nem relíquia", async () => {
    const p = await paginaConquistas(null, VESPERA);
    const nomes = p.trilhas.flatMap((t) => t.medalhas.map((m) => m.nome));
    expect(nomes.filter((n) => ids[n]).sort()).toEqual(["cadastro", "s30", "s365", "s7"]);
    expect(p.escolha).toEqual([]);
    expect(p.emblemas.map((e) => e.nome)).toEqual(["reveillon", "ano-novo"]);
    expect(p.destaque).toMatchObject({ nome: "reveillon", em: 1, tem: false });
  });
  it("com conta: progresso, próxima, a que a rotina ainda vai entregar e a relíquia fora do total", async () => {
    const u = await conta(12);
    await tem(u, "cadastro");
    await tem(u, "fundador");
    await tem(u, "reveillon");
    const p = await paginaConquistas(u, VESPERA);
    expect(p.trilhas.find((t) => t.id === "checkin")).toMatchObject({ resumo: "12 dias na maior sequência", medalhas: [{ estado: "pronta" }, { estado: "proxima", valor: 12 }, { estado: "longe" }] });
    expect(p.trilhas.find((t) => t.id === "avulsas")!.medalhas.find((m) => m.nome === "fundador")).toMatchObject({ estado: "tem", reliquia: true, acao: null });
    expect(p.total.reduce((s, r) => s + r.tem, 0)).toBe(1);
    expect(p.destaque?.nome).toBe("ano-novo");
    expect(p.escolha.map((c) => c.nome).sort()).toEqual(["cadastro", "fundador"]);
  });
  it("no dia, mostra o que já foi feito para o emblema", async () => {
    const u = await conta(1);
    await exec("INSERT INTO check_ins (id, user_id, check_in_date, streak_day, created_at) VALUES (?, ?, '2026-12-31', 1, '2026-12-31 16:00:00')", [randomUUID(), u]);
    const p = await paginaConquistas(u, new Date("2026-12-31T17:00:00Z"));
    expect(p.destaque).toMatchObject({ nome: "reveillon", em: 0, valor: 1, meta: 1 });
  });
});
