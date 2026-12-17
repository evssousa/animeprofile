// Aviso de reabertura: quem recebe, os lotes, as travas (botão e login "Todos"), a pausa nas falhas e o descadastro.
import { randomUUID } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { createPool, exec, query, setPool } from "~/server/db.server";
import { gravarAbertura } from "~/server/auth/abertura.server";
import { contarAviso, enviarLoteAviso, gravarAviso, lerAviso, textoAviso } from "~/server/auth/aviso-contas.server";
import { descadastrarPorToken } from "~/server/perfil/privacidade.server";

const envio = vi.hoisted(() => ({ ok: true, para: [] as string[], saidas: [] as string[] }));
vi.mock("~/server/mail.server", () => ({
  mailConfigured: () => true,
  sendMail: async (m: { to: string; headers?: Record<string, string> }) => {
    if (!envio.ok) return { ok: false, erro: "limite diário" };
    envio.para.push(m.to);
    envio.saidas.push(m.headers?.["List-Unsubscribe"] ?? "");
    return { ok: true };
  },
}));

let server: Awaited<ReturnType<typeof createDB>>;

async function conta(nome: string, { status = "ativo", confirmado = true, google = false } = {}) {
  const id = randomUUID();
  await exec("INSERT INTO users (id, email, status, origin, email_confirmed_at) VALUES (?, ?, ?, 'supabase', ?)", [id, `${nome}@example.com`, status, confirmado ? new Date() : null]);
  if (google) await exec("INSERT INTO user_identities (id, user_id, provider, provider_id) VALUES (?, ?, 'google', ?)", [randomUUID(), id, id]);
  return id;
}

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  Object.assign(process.env, { DB_NAME: server.dbName, DB_USER: server.username });
  setPool(createPool({ ...config, connectionLimit: 4 }));
}, 120_000);
afterAll(async () => {
  await server?.stop();
});
beforeEach(async () => {
  for (const t of ["user_identities", "email_log", "email_unsubscribe_tokens", "users"]) await exec(`DELETE FROM ${t}`);
  Object.assign(envio, { ok: true, para: [], saidas: [] });
  await gravarAbertura("todos");
  await gravarAviso(true);
});

describe("aviso de reabertura", () => {
  it("não sai desligado nem sem o login em Todos", async () => {
    await conta("ana");
    await gravarAviso(false);
    expect(await enviarLoteAviso()).toMatchObject({ enviados: 0, motivo: "desligado" });
    await gravarAviso(true);
    await gravarAbertura("lista");
    expect((await enviarLoteAviso()).enviados).toBe(0);
    expect(envio.para).toHaveLength(0);
  });

  it("só confirmados ou do Google, em lotes de 20, sem repetir, e desliga no fim", async () => {
    for (let i = 0; i < 22; i++) await conta(`p${i}`);
    await conta("google", { confirmado: false, google: true });
    await conta("sem-confirmar", { confirmado: false });
    await conta("suspensa", { status: "suspenso" });
    expect(await contarAviso()).toEqual({ faltam: 23, enviados: 0, desistidos: 0 });
    expect((await enviarLoteAviso()).enviados).toBe(20);
    expect((await enviarLoteAviso()).enviados).toBe(3);
    expect(new Set(envio.para).size).toBe(23);
    expect(envio.para).not.toContain("sem-confirmar@example.com");
    expect((await enviarLoteAviso()).motivo).toBe("todos já receberam");
    expect((await lerAviso()).ligado).toBe(false);
  });

  it("conta criada no site novo não recebe o aviso de volta", async () => {
    const id = await conta("nova");
    await exec("UPDATE users SET origin = 'novo' WHERE id = ?", [id]);
    expect((await contarAviso()).faltam).toBe(0);
  });

  it("descadastro pelo link do e-mail tira a pessoa da fila", async () => {
    const id = await conta("ana");
    await enviarLoteAviso();
    const token = /token=([^>]+)>/.exec(envio.saidas[0])![1];
    expect(await descadastrarPorToken(token)).toBe(true);
    await exec("DELETE FROM email_log WHERE user_id = ?", [id]);
    expect((await contarAviso()).faltam).toBe(0);
  });

  it("pausa após 3 falhas seguidas", async () => {
    for (let i = 0; i < 6; i++) await conta(`p${i}`);
    envio.ok = false;
    expect(await enviarLoteAviso()).toEqual({ enviados: 0, falhas: 3 });
    expect(await lerAviso()).toMatchObject({ ligado: false, motivoPausa: expect.stringContaining("limite diário") });
    const [n] = await query<{ n: number }>("SELECT COUNT(*) n FROM email_log WHERE status = 'falhou'");
    expect(Number(n.n)).toBe(3);
  });

  it("layout em tabela, com logo, pequeno e com o texto puro intacto", () => {
    const { html, text } = textoAviso("Ana", "https://exemplo/sair");
    expect(html).toContain("/logo-192.png");
    expect(html).toContain('role="presentation"');
    expect(html.length).toBeLessThan(100_000);
    expect(text).toContain("- Quarto Otaku (novo): decore");
  });

  it("o nome vai escapado no HTML", () => {
    expect(textoAviso("<b>x</b>", "https://exemplo/sair").html).toContain("Olá, &lt;b&gt;x&lt;/b&gt;!");
  });
});
