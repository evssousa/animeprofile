// Entrega automática das conquistas, com banco. docs/plano-conquistas.md.
import { randomUUID } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { clearCache } from "~/server/cache.server";
import { createPool, exec, query, setPool } from "~/server/db.server";
import { janelaDoEvento } from "~/lib/perfil/eventos";
import { ACOES_EVENTO, CONTADORES, entregarConquistas, limparEventosAntigos, textoDoAviso } from "~/server/perfil/entrega-conquistas.server";

let server: Awaited<ReturnType<typeof createDB>>;
const HOJE = new Date("2027-01-01T15:00:00Z");

async function conta(entrou = true) {
  const id = randomUUID();
  await exec("INSERT INTO users (id, email, status, origin, last_login_at) VALUES (?, ?, 'ativo', 'novo', ?)", [id, `${id}@example.com`, entrou ? HOJE : null]);
  await exec("INSERT INTO profiles (id, username, display_name) VALUES (?, ?, 'Pessoa')", [id, `p_${id.slice(0, 8)}`]);
  return id;
}
const conquista = (slug: string, tipo: string, meta: number, secreta = 0) =>
  exec("INSERT INTO achievements (id, slug, name, description, category, rarity, icon, xp_reward, coin_reward, requirement_type, requirement_value, is_secret) VALUES (?,?,?,'t','geral','comum','Star',50,50,?,?,?)", [randomUUID(), slug, slug, tipo, meta, secreta]);
const minhas = async (u: string) => (await query<{ s: string }>("SELECT a.slug s FROM user_achievements ua JOIN achievements a ON a.id = ua.achievement_id WHERE ua.user_id = ? ORDER BY 1", [u])).map((l) => l.s);
const sistema = async (id: string, todos: boolean) => {
  await exec("REPLACE INTO system_config (name, value) VALUES (?, ?)", [`sistema.${id}`, JSON.stringify({ admin: todos, todos })]);
  clearCache();
};
const ler = (u: string, dia: string, n: number) =>
  Promise.all(Array.from({ length: n }, (_, i) => exec("INSERT INTO mission_events (user_id, event, ref, dedupe_key, day_key, counted_at) VALUES (?, 'ler_materia', ?, ?, ?, ?)", [u, `m${i}`, `d:${dia}:m${i}`, dia, `${dia} 15:00:00.000`])));

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  setPool(createPool({ ...config, connectionLimit: 4 }));
  for (const s of ["missoes", "checkin", "comentarios"]) await sistema(s, true);
  await conquista("cadastro", "account_created", 1);
  await conquista("le-10", "posts_read", 10);
  await conquista("le-50", "posts_read", 50);
  await conquista("sequencia", "streak_days", 7);
  await conquista("segredo", "account_created", 1, 1);
  await conquista("saldo", "total_coins_earned", 1);
  await conquista("reveillon", "event:reveillon_otaku", 1);
  await conquista("ano-novo", "event:ano_novo_otaku", 1);
  for (const [slug, m, d] of [["reveillon_otaku", 12, 31], ["ano_novo_otaku", 1, 1]] as const)
    await exec("INSERT IGNORE INTO event_achievement_calendar (slug, start_month, start_day, end_month, end_day, activity, threshold) VALUES (?,?,?,?,?,'check_in',1)", [slug, m, d, m, d]);
}, 120_000);
afterAll(async () => {
  setPool(undefined);
  await server?.stop();
});

describe("entrega das conquistas", () => {
  it("todas as contagens e ações de evento rodam no banco de verdade", async () => {
    for (const [tipo, f] of Object.entries(CONTADORES)) expect(await f(), tipo).toBeInstanceOf(Map);
    for (const [a, f] of Object.entries(ACOES_EVENTO)) expect(await f({ inicio: "2026-12-31", fim: "2026-12-31" }), a).toBeInstanceOf(Map);
  });
  it("dá o que a pessoa cumpriu, uma vez só, com um aviso e sem pagar AP", async () => {
    const u = await conta();
    const sumida = await conta(false);
    await exec("INSERT INTO wallets (user_id, ap_coins, xp, max_streak_days) VALUES (?, 5, 0, 7)", [u]);
    await ler(u, "2026-12-20", 10);
    await entregarConquistas(HOJE);
    expect(await minhas(u)).toEqual(["cadastro", "le-10", "sequencia"]);
    expect(await minhas(sumida)).toEqual([]);
    expect(await entregarConquistas(HOJE)).toEqual({ entregues: 0, pessoas: 0 });
    expect(await query("SELECT type, message FROM notifications WHERE user_id = ?", [u])).toEqual([{ type: "conquista", message: "Você ganhou 3 conquistas: “cadastro”, “le-10” e mais 1. Elas já estão no seu perfil." }]);
    expect(await query("SELECT ap_coins, xp FROM wallets WHERE user_id = ?", [u])).toEqual([{ ap_coins: 5, xp: 0 }]);
  });
  it("a limpeza dos eventos não perde leituras, e o que veio do site antigo conta", async () => {
    const u = await conta();
    await ler(u, "2026-11-01", 6);
    await limparEventosAntigos("2026-11-20");
    await ler(u, "2026-11-10", 2);
    await limparEventosAntigos("2026-11-20");
    await ler(u, "2026-12-20", 1);
    expect((await CONTADORES.posts_read()).get(u)).toBe(9);
    await exec("INSERT INTO user_achievements (id, user_id, achievement_id, earned_at, imported_at) SELECT ?, ?, id, NOW(3), NOW(3) FROM achievements WHERE slug = 'le-10'", [randomUUID(), u]);
    expect((await CONTADORES.posts_read()).get(u)).toBe(19);
  });
  it("Réveillon e Ano Novo: o check-in da manhã do dia 1º, ainda com carimbo do dia 31, vale para os dois", async () => {
    const [u, antes] = [await conta(), await conta()];
    const checkin = (quem: string, dia: string, quando: string) => exec("INSERT INTO check_ins (id, user_id, check_in_date, created_at) VALUES (?,?,?,?)", [randomUUID(), quem, dia, quando]);
    await checkin(u, "2026-12-31", "2027-01-01 12:00:00.000");
    await checkin(antes, "2026-12-29", "2026-12-29 20:00:00.000");
    await entregarConquistas(HOJE);
    expect(await minhas(u)).toEqual(["ano-novo", "cadastro", "reveillon"]);
    expect(await minhas(antes)).toEqual(["cadastro"]);
  });
  it("sistema fechado não entrega; Missões fechado para tudo", async () => {
    const u = await conta();
    await exec("INSERT INTO wallets (user_id, max_streak_days) VALUES (?, 7)", [u]);
    await sistema("missoes", false);
    expect(await entregarConquistas(HOJE)).toEqual({ entregues: 0, pessoas: 0 });
    await sistema("missoes", true);
    await sistema("checkin", false);
    await entregarConquistas(HOJE);
    expect(await minhas(u)).toEqual(["cadastro"]);
    await sistema("checkin", true);
    await entregarConquistas(HOJE);
    expect(await minhas(u)).toEqual(["cadastro", "sequencia"]);
  });
});

describe("datas e texto", () => {
  const e = (slug: string, sm: number, sd: number, em = sm, ed = sd) => ({ slug, start_month: sm, start_day: sd, end_month: em, end_day: ed, activity: "x", threshold: 1 });
  it("vale no dia e nos 2 seguintes, também na virada do ano", () => {
    const r = e("reveillon_otaku", 12, 31);
    expect(janelaDoEvento(r, "2026-12-30")).toBeNull();
    expect(janelaDoEvento(r, "2026-12-31")).toEqual({ inicio: "2026-12-31", fim: "2026-12-31" });
    expect(janelaDoEvento(r, "2027-01-02")).toEqual({ inicio: "2026-12-31", fim: "2026-12-31" });
    expect(janelaDoEvento(r, "2027-01-03")).toBeNull();
    expect(janelaDoEvento(e("golden_week", 4, 29, 5, 5), "2027-05-02")).toEqual({ inicio: "2027-04-29", fim: "2027-05-05" });
  });
  it("Dia das Mães e Black Friday mudam a cada ano", () => {
    expect(janelaDoEvento(e("dia_maes_otaku", 5, 10), "2027-05-09")?.inicio).toBe("2027-05-09");
    expect(janelaDoEvento(e("black_friday_otaku", 11, 27), "2027-11-26")?.inicio).toBe("2027-11-26");
  });
  it("aviso com 1 e com 2", () => {
    expect(textoDoAviso(["A"])).toBe("Conquista nova: “A”. Ela já está no seu perfil.");
    expect(textoDoAviso(["A", "B"])).toBe("Você ganhou 2 conquistas: “A” e “B”. Elas já estão no seu perfil.");
  });
});
