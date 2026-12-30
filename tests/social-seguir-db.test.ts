// Seguir, amigos, listas e bloqueio com banco de verdade (docs/plano-quarto-amizades-retorno.md, fatia 2).
import { randomUUID } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { clearCache } from "~/server/cache.server";
import { limparCacheConfig } from "~/server/economia/config.server";
import { createPool, exec, query, setPool } from "~/server/db.server";
import { enviarInteracao, interacoesRecebidas, lacoCom, meusLacos } from "~/server/mundo/interacoes.server";
import { anonimizarConta, definirPrivacidadeInteracao } from "~/server/perfil/privacidade.server";
import { bloqueados, bloquear, desbloquear } from "~/server/social/bloqueio.server";
import { contagens, deixarDeSeguir, estadoDaRelacao, listar, removerSeguidor, seguir } from "~/server/social/seguir.server";

let server: Awaited<ReturnType<typeof createDB>>;

async function conta(username: string) {
  const id = randomUUID();
  await exec("INSERT INTO users (id, email, status, origin, created_at) VALUES (?, ?, 'ativo', 'novo', UTC_TIMESTAMP(3) - INTERVAL 10 DAY)", [id, `${id}@example.com`]);
  await exec("INSERT INTO profiles (id, username, display_name) VALUES (?, ?, ?)", [id, username, username.toUpperCase()]);
  await exec("INSERT INTO wallets (user_id, xp) VALUES (?, 100000)", [id]);
  return id;
}

const avisos = async (userId: string, like: string) => (await query<{ type: string }>("SELECT type FROM notifications WHERE user_id = ? AND type LIKE ?", [userId, like])).length;

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  Object.assign(process.env, { DB_NAME: server.dbName, DB_USER: server.username });
  setPool(createPool({ ...config, connectionLimit: 6 }));
  await exec("UPDATE system_config SET value = ? WHERE name IN ('sistema.amigos', 'sistema.quarto', 'sistema.missoes', 'sistema.checkin')", [JSON.stringify({ admin: true, todos: true })]);
  clearCache();
}, 120_000);
afterAll(async () => {
  setPool(undefined);
  await server?.stop();
});

describe("seguir e amigos", () => {
  it("segue, avisa uma vez só, vira amigo ao seguir de volta e conta a missão", async () => {
    const [ana, beto] = [await conta("ana"), await conta("beto")];
    expect(await seguir(ana, "ana")).toMatchObject({ ok: false });
    expect(await seguir(ana, "beto")).toEqual({ ok: true, virouAmigo: false });
    await deixarDeSeguir(ana, beto);
    await seguir(ana, "beto");
    expect(await avisos(beto, "seguiu:%")).toBe(1);
    expect((await estadoDaRelacao(beto, { id: ana })).relacao).toBe("te_segue");

    expect(await seguir(beto, "ana")).toEqual({ ok: true, virouAmigo: true });
    expect((await estadoDaRelacao(ana, { id: beto })).relacao).toBe("amigos");
    expect([await avisos(ana, "amigos:%"), await avisos(beto, "amigos:%")]).toEqual([1, 1]);
    const [m] = await query<{ n: number }>("SELECT COUNT(*) AS n FROM mission_events WHERE event = 'fazer_amigo' AND user_id IN (?, ?)", [ana, beto]);
    expect(Number(m.n)).toBe(2);
    expect(await contagens(ana)).toEqual({ seguidores: 1, seguindo: 1 });

    await removerSeguidor(ana, beto);
    expect((await estadoDaRelacao(ana, { id: beto })).relacao).toBe("seguindo");
  });

  it("lista com a relação de quem vê, mostra quem tem em comum e respeita o limite do dia", async () => {
    const [eu, meio, alvo] = [await conta("carla"), await conta("duda"), await conta("eva")];
    await seguir(eu, "duda");
    await seguir(meio, "eva");
    expect((await estadoDaRelacao(eu, { id: alvo })).emComum).toMatchObject({ total: 1, nomes: [{ nome: "DUDA" }] });
    const r = await listar(eu, { id: alvo }, "seguidores", 0);
    expect(r).toMatchObject({ mais: false, pessoas: [{ username: "duda", relacao: "seguindo" }] });
    expect((await listar(eu, { id: alvo }, "amigos", 0)).pessoas).toEqual([]);

    // Foto de perfil na frente do boneco, com a cor do nome só quando o recurso está aberto.
    await exec("UPDATE profiles SET avatar_url = '/media/foto.webp' WHERE id = ?", [meio]);
    await exec("INSERT INTO avatars (user_id, look, face_url) VALUES (?, '{}', '/media/boneco.webp') ON DUPLICATE KEY UPDATE face_url = VALUES(face_url)", [meio]);
    const [cor] = await query<{ id: string }>("SELECT id FROM cosmetic_items WHERE kind = 'cor' LIMIT 1");
    await exec("INSERT INTO user_name_colors (user_id, color_id) VALUES (?, ?)", [meio, cor.id]);
    await exec("INSERT INTO user_equipped (user_id, equipped_name_color) VALUES (?, ?) ON DUPLICATE KEY UPDATE equipped_name_color = VALUES(equipped_name_color)", [meio, cor.id]);
    const fechado = (await listar(eu, { id: alvo }, "seguidores", 0)).pessoas[0];
    expect(fechado).toMatchObject({ retrato: "/media/foto.webp", visual: null });
    const aberto = (await listar(eu, { id: alvo }, "seguidores", 0, new Set(["cor"] as never[]))).pessoas[0];
    expect(aberto.visual?.cor?.cor).toBeTruthy();
    expect((await estadoDaRelacao(eu, { id: alvo })).emComum.nomes[0].retrato).toBe("/media/foto.webp");

    await exec("UPDATE economy_config SET value_int = 1 WHERE `key` = 'social.seguir_limite_dia'");
    limparCacheConfig();
    expect(await seguir(eu, "eva")).toMatchObject({ ok: false, erro: expect.stringContaining("amanhã") });
    await exec("UPDATE economy_config SET value_int = 60 WHERE `key` = 'social.seguir_limite_dia'");
    limparCacheConfig();
  });
});

describe("bloqueio e privacidade", () => {
  it("bloquear desfaz os follows, corta interação, laço, recebidas e listas; desbloquear não volta a seguir", async () => {
    const [ana, rui] = [await conta("fabi"), await conta("rui")];
    await seguir(ana, "rui");
    await seguir(rui, "fabi");
    expect((await enviarInteracao(rui, "fabi", "oi")).ok).toBe(true);
    expect(await meusLacos(ana)).toHaveLength(1);

    await bloquear(ana, rui);
    expect(await contagens(ana)).toEqual({ seguidores: 0, seguindo: 0 });
    expect(await seguir(rui, "fabi")).toMatchObject({ ok: false });
    expect(await enviarInteracao(rui, "fabi", "oi")).toEqual({ ok: false, erro: "Essa pessoa não pode receber interações agora." });
    expect(await meusLacos(ana)).toEqual([]);
    expect(await lacoCom(rui, "fabi")).toBeNull();
    expect(await interacoesRecebidas(ana)).toEqual([]);
    expect((await estadoDaRelacao(rui, { id: ana })).bloqueio).toBe("outro");
    expect(await bloqueados(ana)).toEqual([{ nome: "RUI", username: "rui" }]);

    await desbloquear(ana, rui);
    expect((await estadoDaRelacao(ana, { id: rui })).relacao).toBe("nenhuma");
    expect(await meusLacos(ana)).toHaveLength(1);
  });

  it("\"Só amigos\" recusa quem não é amigo e a anonimização apaga os bloqueios", async () => {
    const [gil, hugo] = [await conta("gil"), await conta("hugo")];
    expect(await definirPrivacidadeInteracao(gil, "qualquer")).toBe(false);
    await definirPrivacidadeInteracao(gil, "amigos");
    expect(await enviarInteracao(hugo, "gil", "oi")).toEqual({ ok: false, erro: "Essa pessoa só recebe interações de amigos." });
    await seguir(hugo, "gil");
    await seguir(gil, "hugo");
    expect((await enviarInteracao(hugo, "gil", "oi")).ok).toBe(true);

    await bloquear(gil, hugo);
    await anonimizarConta(hugo, { forcar: true });
    expect(await query("SELECT 1 FROM user_blocks WHERE blocked_id = ?", [hugo])).toHaveLength(0);
  });
});
