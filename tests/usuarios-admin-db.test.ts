// Tela Usuários do painel (entrega 3 da importação): lista, filtros, busca e ficha. Só dados inventados.
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { contagens, ficha, listar } from "~/server/admin/usuarios.server";
import { createPool, exec, setPool } from "~/server/db.server";

let server: Awaited<ReturnType<typeof createDB>>;
const id = (n: number) => `${String(n).padStart(8, "0")}-0000-4000-8000-000000000000`;

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  setPool(createPool({ ...config, connectionLimit: 4 }));
  // 1: senha + admin; 2: só Google; 3: senha e Google, não confirmado; 4: suspenso, sem forma de entrar
  await exec(
    `INSERT INTO users (id, email, password_hash, email_confirmed_at, status, origin, created_at, old_last_sign_in_at) VALUES
     (?, 'ana@example.com', 'h', '2026-01-01', 'ativo', 'supabase', '2026-01-01', '2026-11-10'),
     (?, 'bruno@example.com', NULL, '2026-01-01', 'ativo', 'supabase', '2026-02-01', NULL),
     (?, 'carla@example.com', 'h', NULL, 'ativo', 'supabase', '2026-03-01', '2026-11-12'),
     (?, 'davi_100%@example.com', NULL, '2026-01-01', 'suspenso', 'supabase', '2026-04-01', '2026-05-01')`,
    [id(1), id(2), id(3), id(4)],
  );
  await exec("INSERT INTO user_identities (id, user_id, provider, provider_id) VALUES (?, ?, 'google', 'g2'), (?, ?, 'google', 'g3')", [id(20), id(2), id(21), id(3)]);
  await exec("INSERT INTO user_roles (user_id, role) VALUES (?, 'admin')", [id(1)]);
  await exec(
    "INSERT INTO profiles (id, username, display_name, avatar_url, bio, legado) VALUES (?, 'ana', 'Ana Souza', '/media/perfil/x.webp', 'oi', '{\"forum_karma\":3}'), (?, 'bruno', NULL, NULL, NULL, NULL), (?, 'carla', 'Carla', NULL, NULL, NULL)",
    [id(1), id(2), id(3)],
  );
  await exec("INSERT INTO user_follows (follower_id, following_id) VALUES (?, ?), (?, ?)", [id(2), id(1), id(3), id(1)]);
  await exec("INSERT INTO wallets (user_id, ap_coins, rubis, xp, level, streak_days, max_streak_days, premium_until, premium_plan) VALUES (?, 50, 2, 300, 4, 3, 9, '2099-01-01', 'mensal'), (?, 500, 0, 10, 1, 0, 0, NULL, NULL)", [id(1), id(3)]);
  await exec("INSERT INTO xp_ledger (id, user_id, delta, xp_after, source, created_at) VALUES (1, ?, 300, 300, 'checkin', '2026-11-01')", [id(1)]);
  await exec("INSERT INTO rubi_ledger (id, user_id, delta, balance_after, source, created_at) VALUES (1, ?, -3, 2, 'loja', '2026-11-02')", [id(1)]);
  await exec("INSERT INTO rubi_purchases (id, user_id, kind, price_id, amount_cents, currency, status, environment) VALUES (?, ?, 'pack', 'p', 990, 'brl', 'paid', 'live')", [id(50), id(1)]);
  await exec("INSERT INTO admin_grant_log (id, admin_id, target_user_id, kind, amount, reason) VALUES (?, ?, ?, 'coins', 100, 'evento')", [id(40), id(1), id(2)]);
});

afterAll(async () => {
  await server?.stop();
});

describe("lista de usuários", () => {
  it("contagens por filtro", async () => {
    expect(await contagens()).toEqual({ todos: 4, contas_novas: 0, com_senha: 1, so_google: 1, senha_e_google: 1, nao_confirmados: 1, suspensos_no_antigo: 1, equipe: 1, premium: 1, liberados: 0, nunca_entrou: 1, nivel_1: 3 });
  });

  it("filtros, ordem e marcações", async () => {
    const todos = await listar({});
    expect(todos.linhas.map((u) => u.email)).toEqual(["davi_100%@example.com", "carla@example.com", "bruno@example.com", "ana@example.com"]);
    expect(todos.linhas[3]).toMatchObject({ username: "ana", senha: true, google: false, papeis: ["admin"], confirmado: true });
    expect((await listar({ filtro: "so_google" })).linhas.map((u) => u.username)).toEqual(["bruno"]);
    expect((await listar({ ordem: "acesso" })).linhas.map((u) => u.username)).toEqual(["carla", "ana", null, "bruno"]);
    expect((await listar({ ordem: "nome" })).linhas.map((u) => u.email)[0]).toBe("ana@example.com");
    expect((await listar({ ordem: "coins" })).linhas.map((u) => u.username).slice(0, 2)).toEqual(["carla", "ana"]);
    expect((await listar({ filtro: "premium" })).linhas).toMatchObject([{ username: "ana", premium: true, level: 4, ap_coins: 50 }]);
    expect((await listar({ filtro: "so_google" })).linhas[0]).toMatchObject({ level: null, ap_coins: null, premium: false });
  });

  it("busca por @, nome, e-mail e id; % e _ são literais", async () => {
    expect((await listar({ q: "@carla" })).linhas.map((u) => u.username)).toEqual(["carla"]);
    expect((await listar({ q: "souza" })).total).toBe(1);
    expect((await listar({ q: "bruno@" })).total).toBe(1);
    expect((await listar({ q: "00000003" })).linhas[0].email).toBe("carla@example.com");
    expect((await listar({ q: "100%" })).total).toBe(1);
    expect((await listar({ q: "%" })).total).toBe(1);
  });

  it("paginação não passa do fim", async () => {
    const r = await listar({ pagina: 99 });
    expect(r).toMatchObject({ pagina: 1, paginas: 1, total: 4 });
  });
});

describe("ficha", () => {
  it("conta, perfil, social, legado e bonificações", async () => {
    const a = (await ficha(id(1)))!;
    expect(a.conta).toMatchObject({ email: "ana@example.com", senha: true, google: false, papeis: ["admin"] });
    expect(a.perfil).toMatchObject({ username: "ana", legado: { forum_karma: 3 } });
    expect(a.social).toEqual({ seguidores: 2, seguindo: 0 });
    expect(a.atividade).toMatchObject({ comentarios: 0, posts_blog: 0, comentarios_blog: 0, salvos: 0, mensagens: 0 });
    const b = (await ficha(id(2)))!;
    expect(b.bonificacoes).toMatchObject([{ kind: "coins", amount: 100, reason: "evento" }]);
    expect((await ficha(id(4)))!.perfil).toBeNull();
    expect(b.economia).toBeNull();
    expect(a.economia).toMatchObject({ ap_coins: 50, rubis: 2, xp: 300, level: 4, streak_days: 3, max_streak_days: 9, premium_plan: "mensal", compras: { n: 1, centavos: 990 } });
    expect(a.economia!.extrato.map((e) => [e.tipo, e.delta])).toEqual([["rubis", -3], ["xp", 300]]);
    expect(await ficha(id(9))).toBeNull();
  });
});
