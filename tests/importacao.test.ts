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
    expect(await motivoRecusa("economia", "ensaio", "x")).toMatch(/próxima entrega/);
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
