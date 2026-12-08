// Interruptores dos sistemas com banco de verdade: migration 031 = padrões do catálogo, leitura, gravação, histórico e o portão.
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { SISTEMAS, SISTEMA_IDS } from "~/lib/sistemas";
import { hashPassword, login, temCookieAdmin } from "~/server/admin/auth.server";
import { clearCache } from "~/server/cache.server";
import { createPool, exec, query, setPool } from "~/server/db.server";
import { exigirSistemaApi, gravarSistema, historicoSistemas, lerSistemas, mudancas, portaoSistema, proximoEstado, sistemasPublicos } from "~/server/sistemas/sistemas.server";

let server: Awaited<ReturnType<typeof createDB>>;
let cookieAdmin = "";
const req = (cookie = "") => new Request("https://animeprofile.com.br/feed", { headers: cookie ? { cookie } : {} });
const falha = async (p: Promise<unknown>) => p.then(() => null, (e) => e);

beforeAll(async () => {
  const senha = "uma senha bem comprida 123";
  Object.assign(process.env, { ADMIN_EMAIL: "dono@example.com", ADMIN_USERNAME: "dono", ADMIN_PASSWORD_HASH: await hashPassword(senha), SESSION_SECRET: "s".repeat(40) });
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  setPool(createPool({ ...config, connectionLimit: 4 }));
  const r = await login(req(), "dono@example.com", senha);
  if (!r.ok) throw new Error("login do admin falhou");
  cookieAdmin = r.cookies[0].split(";")[0];
}, 120_000);
afterAll(async () => {
  await server?.stop();
});

describe("migration 031 e leitura", () => {
  it("cria uma linha por sistema, iguais aos padrões do catálogo", async () => {
    const rows = await query<{ name: string; value: unknown }>("SELECT name, value FROM system_config WHERE name LIKE 'sistema.%'");
    expect(rows).toHaveLength(SISTEMAS.length);
    const estados = await lerSistemas();
    for (const s of SISTEMAS) expect([s.id, estados[s.id]]).toEqual([s.id, s.padrao]);
  });

  it("linha apagada ou JSON quebrado devolve o padrão", async () => {
    await exec("DELETE FROM system_config WHERE name = 'sistema.quiz'");
    await exec("UPDATE system_config SET value = JSON_QUOTE('lixo') WHERE name = 'sistema.blog'");
    clearCache();
    const e = await lerSistemas();
    expect(e.quiz).toEqual({ admin: true, todos: true });
    expect(e.blog).toEqual({ admin: true, todos: true });
    await exec("INSERT INTO system_config (name, value) VALUES ('sistema.quiz', '{\"admin\":true,\"todos\":true}') ON DUPLICATE KEY UPDATE value = VALUES(value)");
    clearCache();
  });

  it("sistemasPublicos lista só os abertos a todos", async () => {
    const p = await sistemasPublicos();
    expect(p).toContain("quiz");
    expect(p).not.toContain("feed");
  });
});

describe("gravação", () => {
  it("proximoEstado (pura)", () => {
    expect(proximoEstado({ admin: false, todos: false }, "todos", true)).toEqual({ admin: true, todos: true });
    expect(proximoEstado({ admin: true, todos: true }, "todos", false)).toEqual({ admin: true, todos: false });
    expect(proximoEstado({ admin: false, todos: false }, "admin", true)).toEqual({ admin: true, todos: false });
    expect(() => proximoEstado({ admin: true, todos: true }, "admin", false)).toThrow("Desligue para todos primeiro.");
  });

  it("ligar 'todos' liga o admin junto, grava no log e o cache já vê", async () => {
    expect(await gravarSistema("feed", "todos", true)).toEqual({ admin: true, todos: true });
    expect((await lerSistemas()).feed).toEqual({ admin: true, todos: true });
    const h = await historicoSistemas();
    expect(h[0]).toMatchObject({ id: "feed", campo: "todos", de: false, para: true });
    const [log] = await query<{ action: string; detail: string }>("SELECT action, detail FROM admin_log WHERE action = 'sistema' ORDER BY id DESC LIMIT 1");
    expect(JSON.parse(log.detail)).toMatchObject({ id: "feed", campo: "todos", de: false, para: true });
    expect((await mudancas()).feed).toBeTruthy();
  });

  it("desligar 'admin' com 'todos' ligado dá erro e nada muda", async () => {
    await expect(gravarSistema("feed", "admin", false)).rejects.toThrow("Desligue para todos primeiro.");
    expect((await lerSistemas()).feed).toEqual({ admin: true, todos: true });
    await gravarSistema("feed", "todos", false);
    expect(await gravarSistema("feed", "admin", false)).toEqual({ admin: false, todos: false });
  });

  it("grava mesmo sem linha anterior (usa o padrão como ponto de partida)", async () => {
    await exec("DELETE FROM system_config WHERE name = 'sistema.ranking'");
    expect(await gravarSistema("ranking", "admin", true)).toEqual({ admin: true, todos: false });
  });
});

describe("portão", () => {
  it("'todos' passa sem cookie nem sessão", async () => {
    expect(await portaoSistema(req(), "quiz")).toBe("todos");
    expect(await exigirSistemaApi(req(), "quiz")).toBe("todos");
  });

  it("fechado para todos e sem prévia: 404 comum (sem pista do sistema), noindex", async () => {
    const e = await falha(portaoSistema(req(), "missoes"));
    expect(e).toBeTruthy();
    expect(e.init.status).toBe(404);
    expect(e.data).toBeNull();
    expect(e.init.headers["X-Robots-Tag"]).toContain("noindex");
    // mesmo o admin: fechado é fechado
    expect((await falha(portaoSistema(req(cookieAdmin), "missoes"))).init.status).toBe(404);
  });

  it("'só admin': sem cookie 404; com a sessão do admin passa; cookie falso 404", async () => {
    await gravarSistema("mensagens", "admin", true);
    expect((await falha(portaoSistema(req(), "mensagens"))).init.status).toBe(404);
    expect(await portaoSistema(req(cookieAdmin), "mensagens")).toBe("admin");
    expect(await exigirSistemaApi(req(cookieAdmin), "mensagens")).toBe("admin");
    expect((await falha(portaoSistema(req("__ap_admin=lixo"), "mensagens"))).init.status).toBe(404);
    expect(temCookieAdmin(req("a=1; __ap_admin=x"))).toBe(true);
    expect(temCookieAdmin(req("x__ap_admin=1"))).toBe(false);
  });

  it("a API fechada responde Response 404 em JSON", async () => {
    const r = await falha(exigirSistemaApi(req(), "loja"));
    expect(r).toBeInstanceOf(Response);
    expect(r.status).toBe(404);
    expect(await r.json()).toEqual({ erro: "indisponivel" });
  });

  it("ids do catálogo e do banco coincidem", () => {
    expect(SISTEMAS.map((s) => s.id)).toEqual([...SISTEMA_IDS]);
  });
});

describe("sitemaps seguem o estado", () => {
  it("sistema desligado para todos sai do índice, do static e responde 404", async () => {
    const { sitemapAberto, sitemapIndex, sitemapStatic } = await import("~/server/seo/feeds.server");
    const todos = await sistemasPublicos();
    expect(sitemapIndex(new Date(), todos)).toContain("/sitemap-quiz.xml");
    expect(sitemapStatic(todos)).toContain("/quiz</loc>");
    await gravarSistema("quiz", "todos", false);
    const sem = await sistemasPublicos();
    expect(sem).not.toContain("quiz");
    expect(sitemapIndex(new Date(), sem)).not.toContain("/sitemap-quiz.xml");
    expect(sitemapIndex(new Date(), sem)).toContain("/sitemap-blog.xml");
    expect(sitemapStatic(sem)).not.toContain("/quiz</loc>");
    expect(sitemapStatic(sem)).toContain("/blog</loc>");
    expect(sitemapAberto("/sitemap-quiz.xml", sem)).toBe(false);
    expect(sitemapAberto("/sitemap-news.xml", sem)).toBe(true);
    await gravarSistema("quiz", "todos", true);
    expect(sitemapAberto("/sitemap-quiz.xml", await sistemasPublicos())).toBe(true);
  });
});

describe("recursos de personalização (recursosAbertos)", () => {
  it("Loja fechada = nada; só para mim = só com o cookie do admin; p-* desligado some; religar volta", async () => {
    const { recursosAbertos } = await import("~/server/loja/recursos.server");
    const lista = async (cookie = "") => [...(await recursosAbertos(req(cookie)))].sort();
    expect(await lista(cookieAdmin)).toEqual([]); // Loja desligada
    await gravarSistema("loja", "admin", true);
    expect(await lista()).toEqual([]); // visitante: Loja só para o admin
    expect(await lista(cookieAdmin)).toEqual(["cor", "emblema", "moldura"]); // os novos nascem desligados
    await gravarSistema("p-destaque", "admin", true);
    expect(await lista(cookieAdmin)).toEqual(["cor", "destaque", "emblema", "moldura"]);
    expect(await lista()).toEqual([]);
    await gravarSistema("p-cor", "todos", false);
    await gravarSistema("p-cor", "admin", false);
    expect(await lista(cookieAdmin)).toEqual(["destaque", "emblema", "moldura"]);
    await gravarSistema("p-cor", "admin", true);
    await gravarSistema("p-cor", "todos", true);
    expect(await lista(cookieAdmin)).toContain("cor");
    await gravarSistema("loja", "todos", true); // aberta a todos: o visitante vê os recursos ligados para todos
    expect(await lista()).toEqual(["cor", "emblema", "moldura"]);
    await gravarSistema("loja", "todos", false);
    await gravarSistema("loja", "admin", false);
    await gravarSistema("p-destaque", "admin", false);
  });
});
