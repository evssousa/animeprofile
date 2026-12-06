import { randomUUID } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { createPool, exec, query, setPool } from "~/server/db.server";
import { contarNaoLidas, limparAntigas, linkDe, listarAvisos, marcarLidas } from "~/server/notificacoes/notificacoes.server";

let server: Awaited<ReturnType<typeof createDB>>;
const A = randomUUID();
const B = randomUUID();
const POST = randomUUID();
const aviso = (u: string, type: string, extra: { message?: string; link?: string; post?: string; lida?: boolean; dias?: number } = {}) =>
  exec("INSERT INTO notifications (id, user_id, type, message, link, post_id, read_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP(3) - INTERVAL ? DAY)", [randomUUID(), u, type, extra.message ?? null, extra.link ?? null, extra.post ?? null, extra.lida ? new Date().toISOString().replace("T", " ").replace("Z", "") : null, extra.dias ?? 0]);

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  setPool(createPool({ ...config, connectionLimit: 4 }));
  for (const [id, em] of [[A, "a@example.com"], [B, "b@example.com"]]) await exec("INSERT INTO users (id, email, status, origin) VALUES (?, ?, 'ativo', 'novo')", [id, em]);
  await exec("INSERT INTO posts (id, post_type, slug, status, title, content_html) VALUES (?, 'news', 'uma-noticia', 'published', 'T', '<p>x</p>')", [POST]);
}, 120_000);
afterAll(async () => {
  await server?.stop();
});

describe("notificações", () => {
  it("lista só as da própria conta, com o endereço certo e texto padrão quando falta mensagem", async () => {
    await aviso(A, "level_reward", { message: "Nível 3 alcançado!", link: "/check-in" });
    await aviso(A, "album_near_complete:one-piece", { message: "Falta só 1 figurinha" });
    await aviso(A, "post_publicado", { post: POST });
    await aviso(B, "level_reward", { message: "da outra conta" });
    const { avisos } = await listarAvisos(A);
    expect(avisos).toHaveLength(3);
    expect(avisos.map((a) => a.link).sort()).toEqual(["/check-in", "/figurinhas/one-piece", "/noticias/uma-noticia"]);
    expect(avisos.find((a) => a.tipo === "post_publicado")?.mensagem).toBe("Você tem um aviso novo.");
    expect(await contarNaoLidas(A)).toBe(3);
    expect(await contarNaoLidas(B)).toBe(1);
  });

  it("marcar uma, marcar todas, e nunca mexe em aviso de outra conta", async () => {
    const { avisos } = await listarAvisos(A);
    expect(await marcarLidas(B, [avisos[0].id])).toBe(0); // id de A usado por B: nada muda
    expect(await marcarLidas(A, [avisos[0].id])).toBe(1);
    expect(await contarNaoLidas(A)).toBe(2);
    expect(await listarAvisos(A, { naoLidas: true })).toMatchObject({ avisos: expect.any(Array) });
    await marcarLidas(A, "todas");
    expect(await contarNaoLidas(A)).toBe(0);
    expect(await contarNaoLidas(B)).toBe(1);
  });

  it("paginação: 'mais' e corte por data", async () => {
    for (let i = 0; i < 5; i++) await aviso(B, "x", { message: `n${i}`, dias: i + 1 });
    const p1 = await listarAvisos(B, { limite: 3 });
    expect(p1.avisos).toHaveLength(3);
    expect(p1.mais).toBe(true);
    const p2 = await listarAvisos(B, { limite: 3, antesDe: p1.avisos.at(-1)!.quando });
    expect(p2.avisos.every((a) => a.quando < p1.avisos.at(-1)!.quando)).toBe(true);
  });

  it("limpeza apaga só os lidos com mais de 90 dias", async () => {
    await aviso(A, "velho_lido", { lida: true, dias: 100 });
    await aviso(A, "velho_nao_lido", { dias: 100 });
    await limparAntigas();
    const tipos = (await query<{ type: string }>("SELECT type FROM notifications WHERE user_id = ?", [A])).map((r) => r.type);
    expect(tipos).toContain("velho_nao_lido");
    expect(tipos).not.toContain("velho_lido");
  });

  it("linkDe recusa endereço externo", () => {
    expect(linkDe({ type: "x", link: "https://mau.com" })).toBeNull();
    expect(linkDe({ type: "x", link: "//mau.com" })).toBeNull();
  });
});
