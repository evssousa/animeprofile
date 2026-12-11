// Interações entre bonecos com banco de verdade (docs/plano-quarto-otaku-social.md): enviar, limites, aviso no sino,
// recebidas, vistas, amigos do quarto, boneco público e o quarto no perfil.
import { randomUUID } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { LIMITE_PAR_DIA } from "~/lib/mundo/interacoes";
import { clearCache } from "~/server/cache.server";
import { createPool, exec, query, setPool } from "~/server/db.server";
import { amigosDoQuarto, bonecoPublico, contarNovas, enviarInteracao, interacoesRecebidas, marcarVistas } from "~/server/mundo/interacoes.server";
import { quartoNoPerfil } from "~/server/mundo/social.server";

let server: Awaited<ReturnType<typeof createDB>>;

async function conta(username: string | null, nome = username ?? "Sem arroba", status = "ativo") {
  const id = randomUUID();
  await exec("INSERT INTO users (id, email, status, origin) VALUES (?, ?, ?, 'novo')", [id, `${id}@example.com`, status]);
  await exec("INSERT INTO profiles (id, username, display_name) VALUES (?, ?, ?)", [id, username, nome]);
  return id;
}

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  Object.assign(process.env, { DB_NAME: server.dbName, DB_USER: server.username });
  setPool(createPool({ ...config, connectionLimit: 6 }));
  clearCache();
}, 120_000);
afterAll(async () => {
  setPool(undefined);
  await server?.stop();
});

describe("interações entre bonecos", () => {
  it("envia, avisa no sino, aparece nas recebidas e marca como vista", async () => {
    const ana = await conta("ana_i", "Ana");
    const bia = await conta("bia_i", "Bia");
    const r = await enviarInteracao(ana, "BIA_I", "abraco");
    expect(r).toMatchObject({ ok: true, tipo: "abraco", para: "Bia", laco: { nivel: 0, pontos: 1 }, subiu: null });
    const [aviso] = await query<{ type: string; message: string; link: string }>("SELECT type, message, link FROM notifications WHERE user_id = ?", [bia]);
    expect(aviso).toEqual({ type: "quarto_interacao:abraco", message: "Ana te deu um abraço", link: "/quarto#interacoes" });
    expect(await contarNovas(bia)).toBe(1);
    const rec = await interacoesRecebidas(bia);
    expect(rec).toHaveLength(1);
    expect(rec[0]).toMatchObject({ tipo: "abraco", nova: true, de: { nome: "Ana", username: "ana_i" } });
    await marcarVistas(bia);
    expect(await contarNovas(bia)).toBe(0);
    expect((await interacoesRecebidas(bia))[0].nova).toBe(false);
    // amigos nos dois sentidos
    expect((await amigosDoQuarto(bia)).map((a) => a.username)).toEqual(["ana_i"]);
    expect((await amigosDoQuarto(ana)).map((a) => a.username)).toEqual(["bia_i"]);
  });

  it("recusa: tipo desconhecido, a si mesmo, sem @, @ inexistente, conta suspensa e o limite por pessoa", async () => {
    const eu = await conta("cris_i", "Cris");
    const outra = await conta("duda_i", "Duda");
    const semArroba = await conta(null);
    await conta("susp_i", "Susp", "suspenso");
    expect(await enviarInteracao(eu, "duda_i", "beijo")).toEqual({ ok: false, erro: "Interação desconhecida." });
    expect((await enviarInteracao(eu, "cris_i", "oi")).ok).toBe(false);
    expect(await enviarInteracao(semArroba, "duda_i", "oi")).toEqual({ ok: false, erro: "Escolha seu @ em Editar perfil para interagir." });
    expect((await enviarInteracao(eu, "ninguem_i", "oi")).ok).toBe(false);
    expect((await enviarInteracao(eu, "susp_i", "oi")).ok).toBe(false);
    for (let i = 0; i < LIMITE_PAR_DIA; i++) expect((await enviarInteracao(eu, "duda_i", "cutucar")).ok).toBe(true);
    const r = await enviarInteracao(eu, "duda_i", "oi");
    expect(r.ok).toBe(false);
    expect(await contarNovas(outra)).toBe(LIMITE_PAR_DIA);
  });

  it("boneco público e o quarto no perfil (sem quarto: não visitável, com boneco padrão)", async () => {
    await conta("eva_i", "Eva");
    const b = await bonecoPublico("eva_i");
    expect(b?.nome).toBe("Eva");
    expect(b?.look).toBeTruthy();
    expect(await bonecoPublico("nao_existe_i")).toBeNull();
    const q = await quartoNoPerfil("eva_i");
    expect(q).toMatchObject({ visitavel: false, foto: null, curtidas: 0, pecas: 0 });
    expect(q?.boneco.look).toBeTruthy();
  });
});
