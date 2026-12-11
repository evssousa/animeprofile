// Missões com banco de verdade: contar eventos, repetição, limites, cronômetro, resgate, tetos, bônus, legado, aviso e prévia do admin.
import { randomUUID } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import type { SistemaId } from "~/lib/sistemas";
import { clearCache } from "~/server/cache.server";
import { createPool, exec, query, setPool } from "~/server/db.server";
import { ErroEconomia } from "~/server/economia/carteira.server";
import { fazerCheckin } from "~/server/economia/checkin.server";
import { limparCacheConfig } from "~/server/economia/config.server";
import { economiaDoUsuario } from "~/server/economia-topo.server";
import { estadoMissoes } from "~/server/missoes/estado.server";
import { concluirCronometro, iniciarCronometro, registrarEvento } from "~/server/missoes/progresso.server";
import { resgatarBonus, resgatarMissao, resgatarTodas } from "~/server/missoes/resgate.server";

let server: Awaited<ReturnType<typeof createDB>>;
// 18h UTC = 15h em Brasília: depois da virada de meio-dia.
const dia = (d: number, hora = 18) => new Date(Date.UTC(2026, 11, d, hora));
const POST = randomUUID();

async function conta(w: Record<string, string | number> = {}, email?: string) {
  const id = randomUUID();
  await exec("INSERT INTO users (id, email, status, origin) VALUES (?, ?, 'ativo', 'novo')", [id, email ?? `${id}@example.com`]);
  const cols = ["user_id", ...Object.keys(w)];
  await exec(`INSERT INTO wallets (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`, [id, ...Object.values(w)]);
  return id;
}
const carteira = async (id: string) => (await query<Record<string, number | string | null>>("SELECT * FROM wallets WHERE user_id = ?", [id]))[0];
const progresso = async (u: string, code: string, chave?: string) =>
  (await query<{ progress: number; completed_at: string | null; claimed_at: string | null; coins_paid: number }>(
    "SELECT p.progress, p.completed_at, p.claimed_at, p.coins_paid FROM mission_progress p JOIN missions m ON m.id = p.mission_id WHERE p.user_id = ? AND m.code = ? AND (? IS NULL OR p.period_key = ?)",
    [u, code, chave ?? null, chave ?? null],
  ))[0];
const eventos = async (u: string, ev: string) => Number((await query<{ n: number }>("SELECT COUNT(*) n FROM mission_events WHERE user_id = ? AND event = ? AND counted_at IS NOT NULL", [u, ev]))[0].n);

/** Define o estado de cada sistema: os da lista ficam abertos para todos; os outros, fechados. */
async function sistemas(abertos: SistemaId[], admin: SistemaId[] = []) {
  const todos: SistemaId[] = ["missoes", "checkin", "quiz", "blog", "comentarios", "figurinhas", "loja", "perfil", "quarto", "salvos"];
  for (const id of todos) {
    const v = { admin: admin.includes(id) || abertos.includes(id), todos: abertos.includes(id) };
    await exec("INSERT INTO system_config (name, value) VALUES (?, ?) ON DUPLICATE KEY UPDATE value = VALUES(value)", [`sistema.${id}`, JSON.stringify(v)]);
  }
  clearCache();
}

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  Object.assign(process.env, { DB_NAME: server.dbName, DB_USER: server.username });
  setPool(createPool({ ...config, connectionLimit: 6 }));
  await exec("INSERT INTO posts (id, slug, title, post_type, status, published_at, content_html) VALUES (?, 'materia-teste', 'Matéria de teste', 'news', 'published', NOW(3) - INTERVAL 1 DAY, '<p>x</p>')", [POST]);
}, 120_000);
afterAll(async () => {
  setPool(undefined);
  await server?.stop();
});
beforeEach(async () => {
  await exec("UPDATE economy_config SET value_int = 150 WHERE `key` = 'missoes.teto_diario_ap'");
  limparCacheConfig();
  await sistemas(["missoes", "checkin"]);
});

describe("contar eventos", () => {
  it("com `missoes` fechado, nada é gravado", async () => {
    await sistemas([]);
    const u = await conta();
    expect(await registrarEvento(u, "check_in", { agora: dia(10) })).toEqual({ completas: [] });
    expect(await eventos(u, "check_in")).toBe(0);
    expect(await progresso(u, "d_checkin")).toBeUndefined();
  });

  it("sistema do evento só \"Para mim\": nem o dono vê a missão, nem o evento conta", async () => {
    const email = `dono2-${randomUUID()}@example.com`;
    process.env.ADMIN_EMAIL = email;
    await sistemas(["missoes", "checkin"], ["quiz"]);
    const dono = await conta({}, email);
    expect((await estadoMissoes(dono, dia(10))).diarias.map((d) => d.code)).not.toContain("d_quiz_1");
    expect(await registrarEvento(dono, "fazer_quiz", { ref: "q1", agora: dia(10) })).toEqual({ completas: [] });
    expect(await eventos(dono, "fazer_quiz")).toBe(0);
    delete process.env.ADMIN_EMAIL;
  });

  it("com o sistema do evento fechado, também não grava (quiz fechado)", async () => {
    const u = await conta();
    await registrarEvento(u, "fazer_quiz", { ref: "quiz-a", agora: dia(10) });
    expect(await eventos(u, "fazer_quiz")).toBe(0);
  });

  it("ligado, o check-in completa a diária e conta na semanal", async () => {
    const u = await conta();
    const r = await registrarEvento(u, "check_in", { agora: dia(10) });
    expect(r.completas).toEqual(["Faça o check-in do dia"]);
    expect(await progresso(u, "d_checkin", "2026-12-10")).toMatchObject({ progress: 1 });
    expect((await progresso(u, "d_checkin", "2026-12-10")).completed_at).not.toBeNull();
    expect(await progresso(u, "s_checkin_5", "S-2026-12-07")).toMatchObject({ progress: 1, completed_at: null });
  });

  it("o userId `admin` e a conta inexistente não gravam nem lançam", async () => {
    expect(await registrarEvento("admin", "check_in", { agora: dia(10) })).toEqual({ completas: [] });
    expect(await registrarEvento(randomUUID(), "check_in", { agora: dia(10) })).toEqual({ completas: [] });
  });

  it("ref_dia: a mesma matéria 2 vezes no dia conta 1; no dia seguinte conta de novo", async () => {
    const u = await conta();
    await registrarEvento(u, "ler_materia", { ref: "post-1", agora: dia(10) });
    await registrarEvento(u, "ler_materia", { ref: "post-1", agora: dia(10, 19) });
    expect(await progresso(u, "d_ler_2", "2026-12-10")).toMatchObject({ progress: 1 });
    await registrarEvento(u, "ler_materia", { ref: "post-1", agora: dia(11) });
    expect(await progresso(u, "d_ler_2", "2026-12-11")).toMatchObject({ progress: 1 });
    expect(await progresso(u, "s_ler_10", "S-2026-12-07")).toMatchObject({ progress: 2 });
  });

  it("ref_sempre: curtir o mesmo post 2 vezes (em dias diferentes) conta 1", async () => {
    await sistemas(["missoes", "checkin", "blog"]);
    const u = await conta();
    await registrarEvento(u, "curtir_blog", { ref: "blog-1", agora: dia(10) });
    await registrarEvento(u, "curtir_blog", { ref: "blog-1", agora: dia(11) });
    await registrarEvento(u, "curtir_blog", { ref: "blog-2", agora: dia(11) });
    expect(await progresso(u, "s_curtir_3", "S-2026-12-07")).toMatchObject({ progress: 2 });
  });

  it("ref ausente ou inválida não conta e não lança", async () => {
    const u = await conta();
    expect(await registrarEvento(u, "ler_materia", { agora: dia(10) })).toEqual({ completas: [] });
    expect(await registrarEvento(u, "ler_materia", { ref: "a b; DROP", agora: dia(10) })).toEqual({ completas: [] });
    expect(await eventos(u, "ler_materia")).toBe(0);
  });

  it("limite diário: a 21ª leitura do dia não conta", async () => {
    const u = await conta();
    for (let i = 1; i <= 22; i++) await registrarEvento(u, "ler_materia", { ref: `p${i}`, agora: dia(10) });
    expect(await eventos(u, "ler_materia")).toBe(20);
    expect(await progresso(u, "s_ler_10", "S-2026-12-07")).toMatchObject({ progress: 10 });
  });

  it("tipo `valor`: o progresso sobe para o valor e nunca desce", async () => {
    const u = await conta();
    await registrarEvento(u, "nivel", { valor: 3, agora: dia(10) });
    expect(await progresso(u, "u_nivel_5", "unica")).toMatchObject({ progress: 3, completed_at: null });
    await registrarEvento(u, "nivel", { valor: 2, agora: dia(10) });
    expect(await progresso(u, "u_nivel_5", "unica")).toMatchObject({ progress: 3 });
    await registrarEvento(u, "nivel", { valor: 7, agora: dia(10) });
    expect(await progresso(u, "u_nivel_5", "unica")).toMatchObject({ progress: 5 });
    expect((await progresso(u, "u_nivel_5", "unica")).completed_at).not.toBeNull();
    expect(await progresso(u, "u_nivel_10", "unica")).toMatchObject({ progress: 7 });
  });
});

describe("cronômetro de leitura", () => {
  it("`fim` antes do mínimo não conta; depois conta 1 vez; um segundo `fim` não conta", async () => {
    const u = await conta();
    expect(await iniciarCronometro(u, "ler_materia", POST, dia(10))).toBe(true);
    expect((await concluirCronometro(u, "ler_materia", POST, dia(10))).completas).toEqual([]);
    expect(await eventos(u, "ler_materia")).toBe(0);
    await exec("UPDATE mission_events SET started_at = UTC_TIMESTAMP(3) - INTERVAL 60 SECOND WHERE user_id = ?", [u]); // passou o tempo mínimo (40 s)
    await concluirCronometro(u, "ler_materia", POST, dia(10));
    expect(await eventos(u, "ler_materia")).toBe(1);
    expect(await progresso(u, "d_ler_2", "2026-12-10")).toMatchObject({ progress: 1 });
    await concluirCronometro(u, "ler_materia", POST, dia(10));
    expect(await progresso(u, "d_ler_2", "2026-12-10")).toMatchObject({ progress: 1 });
  });

  it("matéria que não existe ou tipo sem cronômetro não começa", async () => {
    const u = await conta();
    expect(await iniciarCronometro(u, "ler_materia", randomUUID(), dia(10))).toBe(false);
    expect(await iniciarCronometro(u, "check_in", "x", dia(10))).toBe(false);
  });
});

describe("resgate", () => {
  it("paga AP e XP, grava o extrato `missao`, e repetir não paga de novo", async () => {
    const u = await conta();
    await registrarEvento(u, "check_in", { agora: dia(10) });
    const r = await resgatarMissao(u, "d_checkin", dia(10));
    expect(r).toMatchObject({ repetido: false, resultado: { code: "d_checkin", coins: 10, xp: 10, cortado: false } });
    expect(await carteira(u)).toMatchObject({ ap_coins: 10, xp: 10 });
    expect(Number((await query<{ n: number }>("SELECT COUNT(*) n FROM wallet_ledger WHERE user_id = ? AND source = 'missao'", [u]))[0].n)).toBe(2);
    expect(await progresso(u, "d_checkin", "2026-12-10")).toMatchObject({ coins_paid: 10 });
    const de_novo = await resgatarMissao(u, "d_checkin", dia(10, 20));
    expect(de_novo.repetido).toBe(true);
    expect(await carteira(u)).toMatchObject({ ap_coins: 10, xp: 10 });
  });

  it("dois resgates ao mesmo tempo pagam uma vez só", async () => {
    const u = await conta();
    await registrarEvento(u, "check_in", { agora: dia(10) });
    const rs = await Promise.all([resgatarMissao(u, "d_checkin", dia(10)), resgatarMissao(u, "d_checkin", dia(10))]);
    expect(rs.filter((r) => !r.repetido).length).toBe(1);
    expect(Number((await carteira(u)).ap_coins)).toBe(10);
  });

  it("missão incompleta dá `nao_pronta`; a de ontem não vale hoje", async () => {
    const u = await conta();
    await registrarEvento(u, "ler_materia", { ref: "p1", agora: dia(10) });
    await expect(resgatarMissao(u, "d_ler_2", dia(10))).rejects.toMatchObject({ codigo: "nao_pronta" });
    await registrarEvento(u, "check_in", { agora: dia(10) });
    await expect(resgatarMissao(u, "d_checkin", dia(11))).rejects.toMatchObject({ codigo: "nao_pronta" });
    expect(Number((await carteira(u)).ap_coins)).toBe(0);
  });

  it("missão inexistente ou de sistema fechado dá `indisponivel` (404)", async () => {
    const u = await conta();
    await expect(resgatarMissao(u, "nao_existe", dia(10))).rejects.toMatchObject({ codigo: "indisponivel", status: 404 });
    await expect(resgatarMissao(u, "d_quiz_1", dia(10))).rejects.toBeInstanceOf(ErroEconomia);
  });

  it("teto diário: com teto de 20, duas diárias de 25 pagam 20 + 0 (o XP segue) e a 1ª vem cortada", async () => {
    await sistemas(["missoes", "checkin", "quiz"]);
    await exec("UPDATE economy_config SET value_int = 20 WHERE `key` = 'missoes.teto_diario_ap'");
    limparCacheConfig();
    const u = await conta();
    await registrarEvento(u, "ler_materia", { ref: "p1", agora: dia(10) });
    await registrarEvento(u, "ler_materia", { ref: "p2", agora: dia(10) });
    await registrarEvento(u, "fazer_quiz", { ref: "q1", agora: dia(10) });
    const a = await resgatarMissao(u, "d_ler_2", dia(10));
    const b = await resgatarMissao(u, "d_quiz_1", dia(10));
    expect(a.resultado).toMatchObject({ coins: 20, xp: 20, cortado: true });
    expect(b.resultado).toMatchObject({ coins: 0, xp: 20, cortado: true });
    expect(Number((await carteira(u)).ap_coins)).toBe(20);
  });

  it("bônus: recusado com diária faltando, pago com todas, e repetir não paga", async () => {
    const u = await conta();
    // visíveis hoje: d_checkin e d_ler_2 (quiz e comentários fechados)
    await registrarEvento(u, "check_in", { agora: dia(10) });
    await resgatarMissao(u, "d_checkin", dia(10));
    await expect(resgatarBonus(u, dia(10))).rejects.toMatchObject({ codigo: "nao_pronta" });
    await registrarEvento(u, "ler_materia", { ref: "p1", agora: dia(10) });
    await registrarEvento(u, "ler_materia", { ref: "p2", agora: dia(10) });
    await resgatarMissao(u, "d_ler_2", dia(10));
    const b = await resgatarBonus(u, dia(10));
    expect(b).toMatchObject({ repetido: false, resultado: { coins: 35, xp: 20, cortado: false } });
    expect(Number((await carteira(u)).ap_coins)).toBe(10 + 25 + 35);
    expect((await resgatarBonus(u, dia(10))).repetido).toBe(true);
    expect(Number((await carteira(u)).ap_coins)).toBe(70);
    expect((await estadoMissoes(u, dia(10))).bonus).toMatchObject({ resgatado: true, disponivel: false, feitas: 2, total: 2 });
  });

  it("resgatarTodas paga as prontas e o aviso do sino some", async () => {
    const u = await conta();
    await registrarEvento(u, "check_in", { agora: dia(10) });
    await registrarEvento(u, "ler_materia", { ref: "p1", agora: dia(10) });
    await registrarEvento(u, "ler_materia", { ref: "p2", agora: dia(10) });
    const avisos = () => query<{ message: string; read_at: string | null }>("SELECT message, read_at FROM notifications WHERE user_id = ? AND type = 'missao_pronta'", [u]);
    const antes = await avisos();
    expect(antes.length).toBe(1);
    expect(antes[0]).toMatchObject({ message: "Você tem 2 missões prontas para resgatar.", read_at: null });
    const r = await resgatarTodas(u, dia(10));
    expect(r).toMatchObject({ coins: 35, xp: 30, erros: [] });
    expect(r.feitas.length).toBe(2);
    const depois = await avisos();
    expect(depois.length).toBe(1);
    expect(depois[0].read_at).not.toBeNull();
  });
});

describe("estado, legado e prévia do admin", () => {
  it("única já resgatada no site antigo fica `resgatada`/legado e o resgate é recusado", async () => {
    const u = await conta({ xp: 900 }); // nível 5
    await exec("INSERT INTO quest_progress (id, user_id, quest_id, progress, target, completed_at, claimed_at) VALUES (?, ?, 'epic_level_5:lifetime', 1, 1, NOW(3), NOW(3))", [randomUUID(), u]);
    const e = await estadoMissoes(u, dia(10));
    const m = e.unicas.find((x) => x.code === "u_nivel_5")!;
    expect(m).toMatchObject({ estado: "resgatada", legado: true });
    await expect(resgatarMissao(u, "u_nivel_5", dia(10))).rejects.toMatchObject({ codigo: "ja_resgatada" });
    expect(Number((await carteira(u)).ap_coins)).toBe(0);
  });

  it("`valor`: o nível é reconciliado ao montar o estado (e o perfil também)", async () => {
    const u = await conta({ xp: 900, max_streak_days: 12 });
    await exec("INSERT INTO profiles (id, username, avatar_url, cover_url, bio) VALUES (?, ?, '/media/a.png', '/media/c.png', 'oi')", [u, `u${u.slice(0, 8)}`]);
    await sistemas(["missoes", "checkin", "perfil"]);
    const e = await estadoMissoes(u, dia(10));
    expect(e.unicas.find((x) => x.code === "u_nivel_5")).toMatchObject({ estado: "pronta", progresso: 5 });
    expect(e.unicas.find((x) => x.code === "u_nivel_10")).toMatchObject({ estado: "andamento", progresso: 5 });
    expect(e.unicas.find((x) => x.code === "u_seq_30")).toMatchObject({ estado: "andamento", progresso: 12 });
    expect(e.unicas.find((x) => x.code === "u_perfil")).toMatchObject({ estado: "pronta", progresso: 3 });
    expect(e.prontas).toBeGreaterThanOrEqual(2);
    // as prontas vêm antes das em andamento
    expect(e.unicas[0].estado).toBe("pronta");
  });

  it("o estado só mostra missões de sistemas abertos; os tetos e a virada vêm do servidor", async () => {
    const u = await conta();
    const e = await estadoMissoes(u, dia(10));
    expect(e.diarias.map((d) => d.code).sort()).toEqual(["d_checkin", "d_ler_2"]);
    expect(e.semanais.map((d) => d.code).sort()).toEqual(["s_checkin_5", "s_ler_10"]);
    expect(e.hoje).toMatchObject({ ap: 0, tetoAp: 150, tetoXp: 120 });
    expect(e.viradaDia).toBe("2026-12-11T15:00:00.000Z");
    expect(e.viradaSemana).toBe("2026-12-14T15:00:00.000Z");
    expect(e.bonus).toMatchObject({ coins: 35, xp: 20, feitas: 0, total: 2, disponivel: false });
  });

  it("prévia do admin: {admin:true, todos:false} conta só para a conta do ADMIN_EMAIL", async () => {
    await sistemas(["checkin"], ["missoes"]);
    const email = `dono-${randomUUID()}@example.com`;
    const dono = await conta({}, email);
    const outra = await conta();
    process.env.ADMIN_EMAIL = email;
    try {
      await registrarEvento(outra, "check_in", { agora: dia(10) });
      expect(await eventos(outra, "check_in")).toBe(0);
      await registrarEvento(dono, "check_in", { agora: dia(10) });
      expect(await eventos(dono, "check_in")).toBe(1);
    } finally {
      delete process.env.ADMIN_EMAIL;
    }
  });
});

describe("ligado ao check-in", () => {
  it("o check-in conta nas missões (dia e sequência) e repetir não conta de novo", async () => {
    const u = await conta();
    await fazerCheckin(u, dia(10), () => 6000);
    expect(await progresso(u, "d_checkin", "2026-12-10")).toMatchObject({ progress: 1 });
    expect(await progresso(u, "u_seq_30", "unica")).toMatchObject({ progress: 1 });
    await fazerCheckin(u, dia(10, 20), () => 6000);
    expect(await progresso(u, "s_checkin_5", "S-2026-12-07")).toMatchObject({ progress: 1 });
  });

  it("se as missões quebrarem, o check-in passa do mesmo jeito (e paga)", async () => {
    const u = await conta();
    await exec("RENAME TABLE mission_progress TO mission_progress_x");
    try {
      const r = await fazerCheckin(u, dia(10), () => 6000);
      expect(r.repetido).toBe(false);
      expect(Number((await carteira(u)).ap_coins)).toBe(60);
    } finally {
      await exec("RENAME TABLE mission_progress_x TO mission_progress");
    }
  });
});

describe("atalhos", () => {
  it("o topo conta as missões prontas (e zera com o sistema fechado)", async () => {
    const u = await conta();
    const viewer = { id: u } as Parameters<typeof economiaDoUsuario>[0];
    expect((await economiaDoUsuario(viewer)).missoesProntas).toBe(0);
    await registrarEvento(u, "check_in", { agora: new Date() });
    expect((await economiaDoUsuario(viewer)).missoesProntas).toBe(1);
    await resgatarMissao(u, "d_checkin", new Date());
    expect((await economiaDoUsuario(viewer)).missoesProntas).toBe(0);
    await sistemas([]);
    await registrarEvento(u, "check_in", { agora: new Date() });
    expect((await economiaDoUsuario(viewer)).missoesProntas).toBe(0);
  });
});
