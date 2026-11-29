// Importação do site antigo, entrega 2: etapas Contas e Perfis com ensaio, conflitos, conferência e reimportação.
// Só dados inventados (@example.com); o esquema em fixtures/ é só estrutura, copiado do esquema do dump.
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createDB } from "mysql-memory-server";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { createPool, exec, json, query, setPool } from "~/server/db.server";
import { aceitarSugestoes, listarConflitos, resolver } from "~/server/importacao/conflitos.server";
import { converter } from "~/server/importacao/copiar.server";
import { limparCachePacote } from "~/server/importacao/pacote.server";
import { executar, iniciar, motivoRecusa, type Modo } from "~/server/importacao/runner.server";
import type { EtapaId } from "~/server/importacao/etapas";

let server: Awaited<ReturnType<typeof createDB>>;
let dir: string;
let media: string;
const HASH = `$2a$10$${"a".repeat(53)}`;
const id = (n: number) => `${String(n).padStart(8, "0")}-0000-4000-8000-000000000000`;
const STORAGE = "https://exemplo.supabase.co/storage/v1/object/public/profile-media";

function jsonl(nome: string, linhas: Record<string, unknown>[]) {
  writeFileSync(join(dir, "tabelas", `${nome}.jsonl`), linhas.map((l) => JSON.stringify(l)).join("\n") + "\n");
}

async function rodar(etapa: EtapaId, modo: Modo) {
  const runId = await iniciar(etapa, modo, null);
  // iniciar() dispara executar() sem esperar; espera o fim pela tabela
  for (let i = 0; i < 200; i++) {
    const [r] = await query<{ status: string; erro: string | null; resumo: string | null }>("SELECT status, erro, resumo FROM import_runs WHERE id = ?", [runId]);
    if (r.status !== "rodando") return { ...r, resumo: r.resumo ? JSON.parse(r.resumo) : null };
    await new Promise((res) => setTimeout(res, 50));
  }
  throw new Error("não terminou");
}

const n = async (sql: string, p: unknown[] = []) => Number((await query<{ n: number }>(sql, p))[0].n);

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), "imp-"));
  media = mkdtempSync(join(tmpdir(), "media-"));
  mkdirSync(join(dir, "tabelas"));
  mkdirSync(join(dir, "arquivos", "profile-media", id(1)), { recursive: true });
  const png = await sharp({ create: { width: 40, height: 30, channels: 3, background: "#c2352b" } }).png().toBuffer();
  writeFileSync(join(dir, "arquivos", "profile-media", id(1), "avatar.png"), png);
  writeFileSync(join(dir, "manifest.json"), JSON.stringify({ versao: 1, dump: "t.backup", dump_sha256: "0123456789abcdef00", dump_data: "2026-11-15", gerado_em: "2026-11-29T00:00:00Z" }));
  copyFileSync(join(__dirname, "fixtures", "importacao-esquema.jsonl"), join(dir, "esquema.jsonl"));
  writeFileSync(
    join(dir, "tabelas.txt"),
    ["auth.users\tcontas\timportar", "auth.identities\tcontas\timportar", "public.user_roles\tcontas\timportar", "public.admin_grant_log\tcontas\timportar",
      "public.profiles\tperfis\timportar", "public.user_follows\tperfis\timportar", "public.user_consents\tperfis\timportar",
      "public.email_unsubscribe_tokens\tperfis\timportar", "public.user_taste_prefs\tperfis\timportar", "public.blocked_email_domains\tperfis\timportar"].join("\n"),
  );
  const u = (i: number, extra: Record<string, unknown> = {}) => ({
    id: id(i), email: `pessoa${i}@example.com`, encrypted_password: null, email_confirmed_at: "2026-01-01T10:00:00.123456+00:00",
    created_at: "2026-01-01T10:00:00+00:00", last_sign_in_at: "2026-11-10T08:00:00+00:00", banned_until: null, deleted_at: null,
    is_anonymous: false, meta_nome: `Pessoa ${i}`, meta_avatar: null, ...extra,
  });
  jsonl("auth.users", [
    u(1, { encrypted_password: HASH }),
    u(2, { email: "PESSOA2@Example.com " }), // só Google; e-mail normalizado
    u(3, { encrypted_password: HASH, email: "dup@example.com" }),
    u(4, { encrypted_password: HASH, email: "Dup@example.com" }), // e-mail repetido
    u(5, { is_anonymous: true }),
    u(6, { encrypted_password: "texto-que-nao-e-bcrypt", banned_until: "2099-01-01T00:00:00+00:00" }), // sem forma de entrar e banido
  ]);
  jsonl("auth.identities", [
    { id: id(20), user_id: id(2), provider: "google", provider_id: "g-2", email: "pessoa2@example.com", created_at: "2026-01-01T10:00:00+00:00", last_sign_in_at: null },
    { id: id(21), user_id: id(1), provider: "email", provider_id: id(1), email: "pessoa1@example.com", created_at: "2026-01-01T10:00:00+00:00", last_sign_in_at: null },
  ]);
  jsonl("public.user_roles", [
    { id: id(30), user_id: id(1), role: "user", created_at: "2026-01-01T10:00:00+00:00" },
    { id: id(31), user_id: id(1), role: "admin", created_at: "2026-01-01T10:00:00+00:00" },
    { id: id(32), user_id: id(2), role: "author", created_at: "2026-01-01T10:00:00+00:00" },
  ]);
  jsonl("public.admin_grant_log", [{ id: id(40), admin_id: id(1), target_user_id: id(2), kind: "coins", amount: 50, detail: null, reason: "teste", affected: 1, created_at: "2026-02-01T10:00:00+00:00" }]);
  const p = (i: number, extra: Record<string, unknown> = {}) => ({
    id: id(i), username: `pessoa${i}`, display_name: null, avatar_url: null, cover_url: null, background_url: null, bio: "oi", ap_coins: 10,
    created_at: "2026-01-01T10:00:00+00:00", updated_at: null, hide_profile_visits: false, marketing_opt_in: true, cookie_consent: { ads: true },
    forum_karma: 7, cla: null, office_look: { x: 1 }, ...extra,
  });
  jsonl("public.profiles", [
    p(1, { username: "Animeprofile", avatar_url: `${STORAGE}/${id(1)}/avatar.png` }), // reservado, mas é admin
    p(2, { username: "João Silva", avatar_url: "https://lh3.googleusercontent.com/a/foto=s96-c" }), // inválido
    p(3, { username: "dupla" }),
    p(4, { username: "dupla" }),
    p(6, { username: "Dupla", cover_url: `${STORAGE}/nao-existe.png` }), // igual ao da conta 4 sem distinguir maiúsculas (o da 3 não conta: conta pulada)
    p(7, { username: "Pessoa7" }),
    p(8, { username: "pessoa7" }), // os dois sem conta: não geram conflito
    p(99, { username: "orfao" }), // sem conta
  ]);
  jsonl("public.user_follows", [
    { follower_id: id(1), following_id: id(2), created_at: "2026-03-01T10:00:00+00:00" },
    { follower_id: id(99), following_id: id(1), created_at: "2026-03-01T10:00:00+00:00" },
  ]);
  jsonl("public.user_consents", [{ id: id(50), user_id: id(1), purpose: "marketing", granted: true, version: "1", created_at: "2026-03-01T10:00:00+00:00" }]);
  jsonl("public.email_unsubscribe_tokens", [{ id: id(60), token: "tok", email: "Pessoa1@example.com", created_at: "2026-03-01T10:00:00+00:00", used_at: null }]);
  jsonl("public.user_taste_prefs", [{ user_id: id(1), animes: [1, 2], genres: ["Action"], skipped: false, completed_at: null, created_at: "2026-03-01T10:00:00+00:00", updated_at: "2026-03-01T10:00:00+00:00" }]);
  jsonl("public.blocked_email_domains", [{ domain: "spam.example", reason: null, created_at: "2026-03-01T10:00:00+00:00" }]);

  Object.assign(process.env, { IMPORT_DIR: dir, MEDIA_DIR: media });
  delete process.env.ADMIN_EMAIL;
  limparCachePacote();
  vi.stubGlobal("fetch", vi.fn(async () => new Response(new Uint8Array(png))));

  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  setPool(createPool({ ...config, connectionLimit: 6 }));
});

afterAll(async () => {
  vi.unstubAllGlobals();
  await server?.stop();
  rmSync(dir, { recursive: true, force: true });
  rmSync(media, { recursive: true, force: true });
});

describe("conversão de tipos", () => {
  it("data com fuso vira UTC; boolean, json e array", () => {
    expect(converter("2026-11-15T12:00:00.123456-03:00", "timestamptz")).toBe("2026-11-15 15:00:00.123");
    expect(converter("2026-11-15T12:00:00", "timestamp")).toBe("2026-11-15 12:00:00.000");
    expect(converter("2026-11-15", "date")).toBe("2026-11-15");
    expect(converter(true, "bool")).toBe(1);
    expect(converter({ a: 1 }, "jsonb")).toBe('{"a":1}');
    expect(converter(["x"], "_text")).toBe('["x"]');
    expect(converter("9007199254740993", "int8")).toBe("9007199254740993");
    expect(converter(null, "text")).toBeNull();
  });
});

describe("etapa Contas", () => {
  it("perfis não roda antes das contas; importar não roda sem ensaio", async () => {
    expect(await motivoRecusa("perfis", "ensaio", "0123456789abcdef@2026-11-29T00:00:00Z")).toMatch(/Importe antes a etapa Contas/);
    expect(await motivoRecusa("contas", "aplicar", "0123456789abcdef@2026-11-29T00:00:00Z")).toMatch(/ensaio antes/);
    expect(await motivoRecusa("social", "ensaio", "x")).toMatch(/Importe antes a etapa Perfis/);
  });

  it("ensaio não grava nada, mas registra conflitos e o resumo", async () => {
    const r = await rodar("contas", "ensaio");
    expect(r.erro).toBeNull();
    expect(r.status).toBe("ok");
    expect(await n("SELECT COUNT(*) n FROM users")).toBe(0);
    expect(r.resumo.tabelas.users).toMatchObject({ origem: 6, pular: 3 }); // anônima + 2 do e-mail repetido
    expect(r.resumo.extras).toMatchObject({ com_senha: 1, so_google: 1, sem_forma_de_entrar: 1, suspensos: 1 });
    const tipos = (await listarConflitos("pendentes")).map((c) => c.tipo).sort();
    expect(tipos).toEqual(["banido", "email_duplicado", "email_duplicado", "sem_forma_de_entrar"]);
    expect(await motivoRecusa("contas", "aplicar", "0123456789abcdef@2026-11-29T00:00:00Z")).toMatch(/2 conflito/);
  });

  it("resolver: só uma conta por e-mail pode ser mantida", async () => {
    const dups = (await listarConflitos("pendentes")).filter((c) => c.tipo === "email_duplicado");
    const manter = dups.find((c) => c.origem_id === id(4))!;
    const pular = dups.find((c) => c.origem_id === id(3))!;
    await resolver(manter.id, "manter");
    await expect(resolver(pular.id, "manter")).rejects.toThrow(/já foi mantida/);
    await resolver(pular.id, "pular");
    expect(JSON.stringify(dups.map((d) => d.detalhe))).not.toContain("dup@example.com"); // e-mail mascarado
  });

  it("aplicar grava, confere e repetir não duplica", async () => {
    const r = await rodar("contas", "aplicar");
    expect(r.erro).toBeNull();
    const users = await query<{ id: string; email: string; password_hash: string | null; status: string; origin: string; email_confirmed_at: string }>("SELECT id, email, password_hash, status, origin, email_confirmed_at FROM users ORDER BY id");
    expect(users.map((u) => u.id)).toEqual([id(1), id(2), id(4), id(6)]);
    expect(users[1].email).toBe("pessoa2@example.com");
    expect(users[0].password_hash).toBe(HASH);
    expect(users[3]).toMatchObject({ password_hash: null, status: "suspenso", origin: "supabase" });
    expect(users[0].email_confirmed_at).toBe("2026-01-01 10:00:00.123");
    expect(await n("SELECT COUNT(*) n FROM user_identities")).toBe(1);
    expect(await query("SELECT user_id, role FROM user_roles ORDER BY role")).toEqual([{ user_id: id(1), role: "admin" }, { user_id: id(2), role: "author" }]);
    expect(await n("SELECT COUNT(*) n FROM admin_grant_log")).toBe(1);
    expect(await n("SELECT COUNT(*) n FROM admin_log WHERE action = 'importar'")).toBe(1);

    await rodar("contas", "ensaio");
    const r2 = await rodar("contas", "aplicar");
    expect(r2.erro).toBeNull();
    expect(r2.resumo.tabelas.users).toMatchObject({ criar: 0, atualizar: 4 });
    expect(await n("SELECT COUNT(*) n FROM users")).toBe(4);
  });

  it("senha não é trocada depois que a pessoa entrou no site novo; edited_at protege", async () => {
    await exec("UPDATE users SET password_hash = 'nova', last_login_at = UTC_TIMESTAMP(3) WHERE id = ?", [id(1)]);
    await exec("UPDATE users SET status = 'desativado', edited_at = UTC_TIMESTAMP(3) WHERE id = ?", [id(2)]);
    await rodar("contas", "ensaio");
    expect((await rodar("contas", "aplicar")).erro).toBeNull();
    expect((await query<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = ?", [id(1)]))[0].password_hash).toBe("nova");
    expect((await query<{ status: string }>("SELECT status FROM users WHERE id = ?", [id(2)]))[0].status).toBe("desativado");
  });
});

describe("etapa Perfis", () => {
  it("ensaio: conflitos de @, sem gravar fotos", async () => {
    const r = await rodar("perfis", "ensaio");
    expect(r.erro).toBeNull();
    expect(await n("SELECT COUNT(*) n FROM profiles")).toBe(0);
    expect(readdirSync(media)).toEqual([]);
    expect(r.resumo.tabelas.profiles).toMatchObject({ origem: 8, orfaos: 4 }); // a conta 3 ficou de fora (e-mail repetido) e a 99 não existe
    expect(r.resumo.tabelas.user_follows).toMatchObject({ origem: 2, orfaos: 1 });
    const c = (await listarConflitos("pendentes")).filter((x) => x.etapa === "perfis");
    expect(c.map((x) => [x.tipo, x.origem_id, x.valor]).sort()).toEqual([
      ["username_duplicado", id(6), "dupla2"],
      ["username_invalido", id(2), "joaosilva"],
    ]);
  });

  it("@ inválido na resolução é recusado; aceitar sugestões resolve", async () => {
    const [c] = (await listarConflitos("pendentes")).filter((x) => x.tipo === "username_invalido");
    await expect(resolver(c.id, "renomear", "a b")).rejects.toThrow(/inválido/);
    await expect(resolver(c.id, "renomear", "pessoa1")).resolves.toBeUndefined();
    await resolver(c.id, "pendente");
    expect(await aceitarSugestoes()).toBe(2);
  });

  it("aplicar: perfis, @ resolvidos, fotos em /media/perfil, legado e o resto", async () => {
    await rodar("perfis", "ensaio");
    const r = await rodar("perfis", "aplicar");
    expect(r.erro).toBeNull();
    const ps = await query<{ id: string; username: string; display_name: string; avatar_url: string | null; cover_url: string | null; legado: unknown; onboarding_done_at: string }>(
      "SELECT id, username, display_name, avatar_url, cover_url, legado, onboarding_done_at FROM profiles ORDER BY id",
    );
    expect(ps.map((p) => p.username)).toEqual(["animeprofile", "joaosilva", "dupla", "dupla2"]);
    expect(ps[0].display_name).toBe("Pessoa 1");
    expect(ps[0].avatar_url).toMatch(/^\/media\/perfil\/[a-f0-9]{24}\.webp$/);
    expect(ps[1].avatar_url).toMatch(/^\/media\/perfil\//); // Google baixado
    expect(ps[3].cover_url).toBeNull(); // arquivo não está no pacote
    expect(json(ps[0].legado, null)).toEqual({ forum_karma: 7 });
    expect(ps[0].onboarding_done_at).toBe("2026-01-01 10:00:00.000");
    expect(readdirSync(join(media, "perfil")).length).toBe(1); // mesma imagem (arquivo e Google) = mesmo arquivo
    expect(await n("SELECT COUNT(*) n FROM user_follows")).toBe(1);
    expect((await query<{ email: string }>("SELECT email FROM email_unsubscribe_tokens"))[0].email).toBe("pessoa1@example.com");
    expect(await n("SELECT COUNT(*) n FROM user_taste_prefs")).toBe(1);
    expect(await n("SELECT COUNT(*) n FROM blocked_email_domains")).toBe(1);
    // sem as colunas que saíram
    expect(JSON.stringify(ps)).not.toContain("office_look");
  });

  it("execução interrompida é marcada como erro e libera a próxima", async () => {
    await exec("INSERT INTO import_runs (etapa, modo, pacote, started_at) VALUES ('perfis', 'ensaio', 'x', UTC_TIMESTAMP(3) - INTERVAL 1 HOUR)");
    expect(await motivoRecusa("perfis", "ensaio", "0123456789abcdef@2026-11-29T00:00:00Z")).toBeNull();
    expect(await n("SELECT COUNT(*) n FROM import_runs WHERE status = 'rodando'")).toBe(0);
  });

  it("erro no meio desfaz tudo e fica registrado", async () => {
    const { insertId } = await exec("INSERT INTO import_runs (etapa, modo, pacote) VALUES ('perfis', 'aplicar', 'x')");
    process.env.IMPORT_DIR = join(dir, "sumiu");
    limparCachePacote();
    await executar(Number(insertId), "perfis", "aplicar");
    process.env.IMPORT_DIR = dir;
    limparCachePacote();
    const [r] = await query<{ status: string; erro: string }>("SELECT status, erro FROM import_runs WHERE id = ?", [insertId]);
    expect(r.status).toBe("erro");
    expect(await n("SELECT COUNT(*) n FROM profiles")).toBe(4);
  });
});

describe("etapa Economia", () => {
  beforeAll(() => {
    const vazias = ["user_streaks", "streak_rewards_log", "streak_milestones_config", "premium_rubi_activations", "level_rewards", "level_reward_claims",
      "user_welcome_chests", "user_lucky_spins", "comeback_state", "comeback_rewards", "referral_codes", "referrer_progress", "creator_earnings"];
    for (const t of vazias) jsonl(`public.${t}`, []);
    jsonl("public.check_ins", [
      { id: id(70), user_id: id(1), check_in_date: "2026-11-14", streak_day: 3, coins_earned: 10, xp_earned: 5, created_at: "2026-11-14T10:00:00+00:00", chest_tier: null, chest_coins: 0, chest_xp: 0, chest_rubis: 0 },
      { id: id(71), user_id: id(99), check_in_date: "2026-11-14", streak_day: 1, coins_earned: 10, xp_earned: 5, created_at: "2026-11-14T10:00:00+00:00", chest_tier: null, chest_coins: 0, chest_xp: 0, chest_rubis: 0 },
    ]);
    jsonl("public.xp_ledger", [
      { id: 1, user_id: id(1), delta: 50, xp_after: 50, source: "checkin", created_at: "2026-11-01T10:00:00+00:00" },
      { id: 2, user_id: id(1), delta: -5, xp_after: 45, source: "ajuste", created_at: "2026-11-02T10:00:00+00:00" },
      { id: 3, user_id: id(99), delta: 9, xp_after: 9, source: "checkin", created_at: "2026-11-02T10:00:00+00:00" },
    ]);
    jsonl("public.rubi_ledger", [{ id: 1, user_id: id(2), delta: 30, balance_after: 30, source: "compra", created_at: "2026-11-03T10:00:00+00:00" }]);
    jsonl("public.rubi_purchases", [
      { id: id(80), user_id: id(2), kind: "pack", price_id: "p1", description: null, amount_cents: 990, currency: "brl", rubis_credited: 30, rubis_remaining: 0, status: "paid", environment: "live",
        refunded_amount_cents: 0, created_at: "2026-11-03T10:00:00+00:00", updated_at: "2026-11-03T10:00:00+00:00", mp_payment_id: "mp1", mp_qr_code_base64: "AAAA" },
      { id: id(81), user_id: id(2), kind: "pack", price_id: "p1", description: null, amount_cents: 990, currency: "brl", rubis_credited: 0, rubis_remaining: 0, status: "pending", environment: "live",
        refunded_amount_cents: 0, created_at: "2026-11-04T10:00:00+00:00", updated_at: "2026-11-04T10:00:00+00:00" },
    ]);
    jsonl("public.referrals", [
      { referred_user_id: id(2), referrer_user_id: id(1), code_used: "ANA", status: "rewarded", created_at: "2026-10-01T10:00:00+00:00" },
      { referred_user_id: id(99), referrer_user_id: id(1), code_used: "ANA", status: "pending", created_at: "2026-10-01T10:00:00+00:00" },
    ]);
    // saldos no profiles do antigo (as linhas de perfis já existem; reescreve com saldos)
    jsonl("public.profiles", [
      { id: id(1), username: "Animeprofile", ap_coins: 120, rubis: 0, xp: 45, level: 3, streak_days: 3, max_streak_days: 9, premium_until: "2099-01-01T00:00:00+00:00", premium_plan: "mensal", created_at: "2026-01-01T10:00:00+00:00" },
      { id: id(2), username: "João Silva", ap_coins: -5, rubis: 30, xp: 0, level: null, created_at: "2026-01-01T10:00:00+00:00" },
      { id: id(4), username: "dupla", ap_coins: 0, rubis: 0, xp: 0, level: 1, premium_until: "2020-01-01T00:00:00+00:00", created_at: "2026-01-01T10:00:00+00:00" },
      { id: id(6), username: "Dupla", ap_coins: 7, rubis: 1, xp: 2, level: 1, created_at: "2026-01-01T10:00:00+00:00" },
      { id: id(99), username: "orfao", ap_coins: 1000, rubis: 1000, xp: 1000, level: 50, created_at: "2026-01-01T10:00:00+00:00" },
    ]);
  });

  it("ensaio e importação: carteiras, somas conferidas, espelhos e órfãos", async () => {
    const e = await rodar("economia", "ensaio");
    expect(e.erro).toBeNull();
    expect(await n("SELECT COUNT(*) n FROM wallets")).toBe(0);
    expect(e.resumo.extras).toMatchObject({ soma_ap_coins: 122, soma_rubis: 31, soma_xp: 47, saldo_negativo: 1, premium_ativo: 1, premium_vencido: 1 });
    expect((await listarConflitos("pendentes")).filter((c) => c.etapa === "economia").map((c) => c.tipo)).toEqual(["saldo_negativo"]);

    const r = await rodar("economia", "aplicar");
    expect(r.erro).toBeNull();
    const w = await query<{ user_id: string; ap_coins: number; level: number; premium_plan: string | null; streak_days: number }>("SELECT user_id, ap_coins, level, premium_plan, streak_days FROM wallets ORDER BY user_id");
    expect(w.map((x) => [x.user_id, Number(x.ap_coins), Number(x.level)])).toEqual([[id(1), 120, 3], [id(2), -5, 1], [id(4), 0, 1], [id(6), 7, 1]]);
    expect(w[0]).toMatchObject({ premium_plan: "mensal" });
    expect(r.resumo.tabelas.check_ins).toMatchObject({ origem: 2, criar: 1, orfaos: 1 });
    expect(r.resumo.tabelas.xp_ledger).toMatchObject({ origem: 3, criar: 2, orfaos: 1 });
    expect(r.resumo.tabelas.referrals).toMatchObject({ origem: 2, criar: 1, orfaos: 1 });
    expect(r.resumo.extras.compras_nao_concluidas).toBe(1);
    expect(await n("SELECT SUM(delta) n FROM xp_ledger")).toBe(45);

    await rodar("economia", "ensaio");
    const r2 = await rodar("economia", "aplicar");
    expect(r2.erro).toBeNull();
    expect(r2.resumo.tabelas.wallets).toMatchObject({ criar: 0, atualizar: 4 });
    expect(await n("SELECT COUNT(*) n FROM xp_ledger")).toBe(2);
  });

  it("saldo editado no site novo não é sobrescrito e a soma ainda passa", async () => {
    await exec("UPDATE wallets SET ap_coins = 999, edited_at = UTC_TIMESTAMP(3) WHERE user_id = ?", [id(1)]);
    await rodar("economia", "ensaio");
    expect((await rodar("economia", "aplicar")).erro).toBeNull();
    expect(await n("SELECT ap_coins n FROM wallets WHERE user_id = ?", [id(1)])).toBe(999);
  });
});

describe("etapa Coleção", () => {
  const ALBUM = "aaaaaaaa-0000-4000-8000-00000000000a";
  beforeAll(async () => {
    await exec("INSERT INTO sticker_albums (id, slug, name, created_at, updated_at) VALUES (?, 'a', 'Álbum A', NOW(3), NOW(3))", [ALBUM]);
    await exec("INSERT INTO sticker_catalog (id, album_id, name, rarity, created_at, updated_at) VALUES ('s1', ?, 'S1', 'comum', NOW(3), NOW(3)), ('s2', ?, 'S2', 'raro', NOW(3), NOW(3))", [ALBUM, ALBUM]);
    const png = await sharp({ create: { width: 8, height: 8, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).png().toBuffer();
    mkdirSync(join(dir, "arquivos", "cosmeticos", "frames", "opt"), { recursive: true });
    mkdirSync(join(dir, "arquivos", "cosmeticos", "post-images", "emblems"), { recursive: true });
    writeFileSync(join(dir, "arquivos", "cosmeticos", "frames", "opt", "f1.png"), png);
    writeFileSync(join(dir, "arquivos", "cosmeticos", "post-images", "emblems", "e1.png"), png);
    const t = "2026-05-01T10:00:00+00:00";
    jsonl("public.profile_frames", [
      { id: "f1", label: "Moldura 1", anime: "", description: "", category: "c", tier: "t", price: 10, currency: "ap", image_url: "/frames/opt/f1.png", created_at: t, updated_at: t },
      { id: "f2", label: "Moldura 2", anime: "", description: "", category: "c", tier: "t", price: 10, currency: "ap", image_url: "/frames/opt/sumiu.png", created_at: t, updated_at: t },
    ]);
    jsonl("public.custom_emblem_templates", [{ id: id(90), name: "Fundador", image_url: `https://x.supabase.co/storage/v1/object/public/post-images/emblems/e1.png`, created_by: id(1) }]);
    jsonl("public.achievements", [{ id: id(91), slug: "a1", name: "A1", description: "d", category: "c", rarity: "r", icon: "Star", requirement_type: "x", requirement_value: 1, image_url: "/__l5e/assets-v1/abc" }]);
    jsonl("public.event_achievement_calendar", []);
    jsonl("public.quest_catalog", []);
    jsonl("public.user_stickers", [
      { user_id: id(1), sticker_id: "s1", count: 3, first_obtained_at: t, updated_at: t, stars: 0, fragments: 0, favorite: false },
      { user_id: id(1), sticker_id: "s9", count: 2, first_obtained_at: t, updated_at: t, stars: 0, fragments: 0, favorite: false }, // fora do catálogo
      { user_id: id(2), sticker_id: "s2", count: 1, first_obtained_at: t, updated_at: t, stars: 1, fragments: 0, favorite: true },
      { user_id: id(99), sticker_id: "s1", count: 5, first_obtained_at: t, updated_at: t, stars: 0, fragments: 0, favorite: false }, // sem conta
    ]);
    jsonl("public.user_album_completions", []);
    jsonl("public.wishlist", [{ id: id(92), user_id: id(2), sticker_id: "s1", created_at: t }]);
    jsonl("public.user_profile_frames", [{ user_id: id(1), frame_id: "f1", price_paid: 10, unlocked_at: t }]);
    jsonl("public.user_name_colors", [{ user_id: id(1), color_id: "dourado", unlocked_at: t, price_paid: 0 }]);
    jsonl("public.user_nick_emblems", []);
    jsonl("public.user_custom_emblems", [{ id: id(93), user_id: id(1), template_id: id(90), granted_at: t, is_equipped: true }]);
    jsonl("public.user_achievements", [{ id: id(94), user_id: id(2), achievement_id: id(91), earned_at: t }]);
    jsonl("public.user_quest_slots", []);
    jsonl("public.quest_progress", []);
    jsonl("public.ranking_week_winners", [{ week_start: "2026-11-02", rank: 1, user_id: id(1), xp: 500, coins: 100, created_at: t }]);
    jsonl("public.profiles", [
      { id: id(1), username: "Animeprofile", equipped_frame_id: "f1", equipped_name_color: "dourado", equipped_nick_emblem: null, equipped_custom_emblem_id: id(90), equipped_custom_emblem_ids: [id(90)], created_at: t },
      { id: id(2), username: "João Silva", equipped_frame_id: "f2", equipped_custom_emblem_ids: [], created_at: t }, // usa sem ter
      { id: id(4), username: "dupla", equipped_custom_emblem_ids: [], created_at: t }, // nada equipado
      { id: id(6), username: "Dupla", created_at: t },
    ]);
  });

  it("ensaio aponta a figurinha fora do catálogo; importar exige resolver", async () => {
    const e = await rodar("colecao", "ensaio");
    expect(e.erro).toBeNull();
    expect(await n("SELECT COUNT(*) n FROM user_stickers")).toBe(0);
    const c = (await listarConflitos("pendentes")).filter((x) => x.etapa === "colecao");
    expect(c.map((x) => [x.tipo, x.origem_id]).sort()).toEqual([["equipado_sem_ter", id(2)], ["sticker_inexistente", "s9"]]);
    expect(await motivoRecusa("colecao", "aplicar", "0123456789abcdef@2026-11-29T00:00:00Z")).toMatch(/1 conflito/);
    await resolver(c.find((x) => x.tipo === "sticker_inexistente")!.id, "pular");
  });

  it("importar: catálogos com imagens, coleção conferida e equipados", async () => {
    await rodar("colecao", "ensaio");
    const r = await rodar("colecao", "aplicar");
    expect(r.erro).toBeNull();
    expect(await query("SELECT user_id, sticker_id, `count` FROM user_stickers ORDER BY user_id, sticker_id")).toEqual([
      { user_id: id(1), sticker_id: "s1", count: 3 },
      { user_id: id(2), sticker_id: "s2", count: 1 },
    ]);
    expect(r.resumo.extras).toMatchObject({ figurinhas_total: 4, imagens_ok: 2, imagens_sem_arquivo: 2 });
    const f = await query<{ id: string; image_url: string }>("SELECT id, image_url FROM profile_frames ORDER BY id");
    expect(f).toEqual([{ id: "f1", image_url: "/media/cosmeticos/frames/opt/f1.png" }, { id: "f2", image_url: "/frames/opt/sumiu.png" }]);
    expect(readdirSync(join(media, "cosmeticos", "frames", "opt"))).toEqual(["f1.png"]);
    expect((await query<{ image_url: string }>("SELECT image_url FROM custom_emblem_templates"))[0].image_url).toBe("/media/cosmeticos/post-images/emblems/e1.png");
    expect((await query<{ image_url: string | null }>("SELECT image_url FROM achievements"))[0].image_url).toBeNull();
    const eq = await query<{ user_id: string; equipped_frame_id: string | null; equipped_custom_emblem_ids: unknown }>("SELECT user_id, equipped_frame_id, equipped_custom_emblem_ids FROM user_equipped ORDER BY user_id");
    expect(eq.map((x) => [x.user_id, x.equipped_frame_id])).toEqual([[id(1), "f1"], [id(2), "f2"]]);
    expect(json(eq[0].equipped_custom_emblem_ids, [])).toEqual([id(90)]);
    expect(await n("SELECT COUNT(*) n FROM wishlist")).toBe(1);
    expect(await n("SELECT COUNT(*) n FROM ranking_week_winners")).toBe(1);

    await rodar("colecao", "ensaio");
    expect((await rodar("colecao", "aplicar")).erro).toBeNull();
    expect(await n("SELECT COUNT(*) n FROM user_stickers")).toBe(2);
  });

  it("ficha mostra coleção, cosméticos e conquistas", async () => {
    const { ficha } = await import("~/server/admin/usuarios.server");
    const a = (await ficha(id(1)))!;
    expect(a.colecao).toMatchObject({ distintas: 1, total: 3, conquistas: 0, vitorias_ranking: 1 });
    expect(a.colecao!.albuns).toEqual([{ nome: "Álbum A", tem: 1, total: 2, completo: false }]);
    expect(a.colecao!.molduras).toEqual([{ id: "f1", nome: "Moldura 1", emUso: true }]);
    expect(a.colecao!.emblemas[0]).toMatchObject({ nome: "Fundador", emUso: true });
    expect((await ficha(id(2)))!.colecao).toMatchObject({ conquistas: 1, desejos: 1 });
  });
});

describe("etapa Social", () => {
  beforeAll(() => {
    const t = "2026-06-01T10:00:00+00:00";
    for (const v of ["post_comment_likes", "tag_follows", "blog_post_reactions", "blog_post_bookmarks", "blog_author_followers", "anime_follows", "anime_votes", "anime_reviews", "anime_user_status", "chat_polls", "chat_poll_votes", "chat_pins"]) jsonl(`public.${v}`, []);
    jsonl("public.post_bookmarks", [
      { user_id: id(1), post_id: id(200), created_at: t },
      { user_id: id(99), post_id: id(200), created_at: t },
    ]);
    jsonl("public.anime_favorites", [{ user_id: id(2), anime_id: 21, title: "One Piece", cover_image: null, format: "TV", created_at: t, pinned_position: 1 }]);
    jsonl("public.chat_threads", [{ id: id(300), is_group: true, title: "Grupo", description: null, group_type: null, avatar_url: null, invite_code: "abc", created_by: id(1), last_message_at: t, created_at: t }]);
    jsonl("public.chat_participants", [
      { thread_id: id(300), user_id: id(1), role: "admin", muted_until: null, last_read_at: t, joined_at: t },
      { thread_id: id(300), user_id: id(99), role: "member", muted_until: null, last_read_at: t, joined_at: t },
    ]);
    jsonl("public.chat_messages", [
      { id: id(301), thread_id: id(300), sender_id: id(1), kind: "text", content: "oi", gif_url: null, gif_preview_url: null, poll_id: null, created_at: t, reply_to_id: null },
      { id: id(302), thread_id: id(300), sender_id: id(99), kind: "text", content: "olá", gif_url: null, gif_preview_url: null, poll_id: null, created_at: t, reply_to_id: id(301) },
    ]);
    jsonl("public.notifications", [{ id: id(310), user_id: id(1), actor_id: id(99), type: "comment_reply", post_id: id(200), read_at: null, created_at: t, message: "respondeu" }]);
  });

  it("importa, mantém mensagens de remetente ausente e confere", async () => {
    expect((await rodar("social", "ensaio")).erro).toBeNull();
    expect(await n("SELECT COUNT(*) n FROM chat_messages")).toBe(0);
    const r = await rodar("social", "aplicar");
    expect(r.erro).toBeNull();
    expect(r.resumo.tabelas.post_bookmarks).toMatchObject({ origem: 2, criar: 1, orfaos: 1 });
    expect(r.resumo.tabelas.chat_participants).toMatchObject({ criar: 1, orfaos: 1 });
    expect(r.resumo.tabelas.chat_messages).toMatchObject({ criar: 2, orfaos: 0 });
    expect(r.resumo.extras).toMatchObject({ mensagens_remetente_ausente: 1, comentarios_autor_ausente: 0 });
    expect(await n("SELECT COUNT(*) n FROM notifications WHERE read_at IS NULL")).toBe(1);
    const { ficha } = await import("~/server/admin/usuarios.server");
    expect((await ficha(id(1)))!.atividade).toMatchObject({ salvos: 1, mensagens: 1, grupos: 1, notificacoes_nao_lidas: 1 });
    expect((await ficha(id(2)))!.atividade).toMatchObject({ animes_favoritos: 1 });

    await rodar("social", "ensaio");
    expect((await rodar("social", "aplicar")).erro).toBeNull();
    expect(await n("SELECT COUNT(*) n FROM chat_messages")).toBe(2);
  });
});

describe("relatório final", () => {
  it("todas as etapas conferidas, mesmo sem o pacote", async () => {
    process.env.IMPORT_DIR = join(dir, "apagado");
    limparCachePacote();
    const { relatorioFinal } = await import("~/server/importacao/relatorio.server");
    const r = await relatorioFinal();
    expect(r.map((e) => e.etapa)).toEqual(["contas", "perfis", "economia", "colecao", "social"]);
    expect(r.every((e) => e.importadaEm)).toBe(true);
    const ruins = r.flatMap((e) => e.tabelas.filter((t) => !t.ok).map((t) => `${e.etapa}/${t.tabela}`));
    expect(ruins).toEqual([]);
    const papeis = r[0].tabelas.find((t) => t.tabela === "user_roles")!;
    expect(papeis).toMatchObject({ origem: 3, gravado: 2, pular: 1, orfaos: 0 });
    process.env.IMPORT_DIR = dir;
    limparCachePacote();
  });
});
