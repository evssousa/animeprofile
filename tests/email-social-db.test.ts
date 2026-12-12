// E-mail de retorno (docs/plano-quarto-amizades-retorno.md, fatia 4): só com consentimento, um por semana de cada tipo,
// resumo vazio não vai e o descadastro desliga só estes avisos.
import { randomUUID } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { diaAnterior, diaBR } from "~/lib/mundo/lacos";
import { clearCache } from "~/server/cache.server";
import { createPool, exec, query, setPool } from "~/server/db.server";
import type { MailPara } from "~/server/mail.server";

const enviados: MailPara[] = [];
vi.mock("~/server/mail.server", () => ({
  mailConfigured: () => true,
  sendMail: async (m: MailPara) => (enviados.push(m), { ok: true }),
  sendSiteMail: async () => true,
}));

const { definirEmailSocial, descadastrarSocial, enviarResumoSemanal, enviarRiscoPorEmail, lerEmailSocial, tokenDe } = await import("~/server/social/email-social.server");

let server: Awaited<ReturnType<typeof createDB>>;

async function conta(username: string) {
  const id = randomUUID();
  await exec("INSERT INTO users (id, email, status, origin) VALUES (?, ?, 'ativo', 'novo')", [id, `${username}@example.com`]);
  await exec("INSERT INTO profiles (id, username, display_name) VALUES (?, ?, ?)", [id, username, `<${username}>`]);
  return id;
}

const interagiu = (de: string, para: string) => exec("INSERT INTO room_interactions (from_user, to_user, kind) VALUES (?, ?, 'oi')", [de, para]);

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  Object.assign(process.env, { DB_NAME: server.dbName, DB_USER: server.username });
  setPool(createPool({ ...config, connectionLimit: 6 }));
  await exec("UPDATE system_config SET value = ? WHERE name = 'sistema.quarto'", [JSON.stringify({ admin: true, todos: true })]);
  clearCache();
}, 120_000);
afterAll(async () => {
  setPool(undefined);
  await server?.stop();
});
beforeEach(() => void (enviados.length = 0));

describe("resumo semanal", () => {
  it("só vai com consentimento e com novidade, uma vez por semana, com descadastro", async () => {
    const [ana, bia, caio] = [await conta("ana_e"), await conta("bia_e"), await conta("caio_e")];
    await interagiu(bia, ana);
    expect(await enviarResumoSemanal()).toMatchObject({ enviados: 0 });
    await definirEmailSocial(ana, true);
    await definirEmailSocial(caio, true); // sem novidade
    expect(await enviarResumoSemanal()).toEqual({ enviados: 1, falhas: 0 });
    expect(enviados[0]).toMatchObject({ to: "ana_e@example.com", subject: expect.stringContaining("1 interação") });
    expect(enviados[0].headers?.["List-Unsubscribe"]).toContain(`/unsubscribe?token=${await tokenDe(ana)}`);
    expect(enviados[0].html).toContain("&lt;ana_e&gt;");
    expect(await enviarResumoSemanal()).toMatchObject({ enviados: 0 });
    expect(await query("SELECT 1 FROM user_consents WHERE user_id = ? AND purpose = 'email_social'", [ana])).toHaveLength(1);
  });

  it("o descadastro desliga só o que o código diz", async () => {
    const [{ id }] = await query<{ id: string }>("SELECT id FROM users WHERE email = 'ana_e@example.com'");
    expect(await descadastrarSocial("nao-existe-123")).toBe(false);
    expect(await descadastrarSocial(await tokenDe(id))).toBe(true);
    expect(await lerEmailSocial(id)).toBe(false);
    const [p] = await query<{ m: number }>("SELECT marketing_opt_in AS m FROM profiles WHERE id = ?", [id]);
    expect(Number(p.m)).toBe(0);
  });
});

describe("sequência em risco", () => {
  it("avisa por e-mail só a partir de 7 dias, uma vez por semana", async () => {
    const [duda, edu] = [await conta("duda_e"), await conta("edu_e")];
    await definirEmailSocial(duda, true);
    const [a, b] = duda < edu ? [duda, edu] : [edu, duda];
    const ontem = diaAnterior(diaBR(new Date()));
    await exec("INSERT INTO room_bonds (user_a, user_b, streak, streak_day) VALUES (?, ?, 6, ?)", [a, b, ontem]);
    expect(await enviarRiscoPorEmail()).toMatchObject({ emails: 0 });
    await exec("UPDATE room_bonds SET streak = 12 WHERE user_a = ? AND user_b = ?", [a, b]);
    expect(await enviarRiscoPorEmail()).toEqual({ emails: 1, falhasEmail: 0 });
    expect(enviados[0]).toMatchObject({ to: "duda_e@example.com", subject: "Sua sequência de 12 dias com <edu_e> acaba hoje" });
    expect(await enviarRiscoPorEmail()).toMatchObject({ emails: 0 });
  });
});
