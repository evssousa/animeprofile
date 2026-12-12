// Amigo × não amigo nos laços (docs/plano-quarto-amizades-retorno.md, fatia 3): para em Colegas, salta ao virar amigos,
// deixar de seguir não tira nível e, com o sistema "amigos" fechado, nada é exigido.
import { randomUUID } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { nivelVisto, podeUsar, progressoNoNivel } from "~/lib/mundo/lacos";
import { clearCache } from "~/server/cache.server";
import { createPool, exec, query, setPool } from "~/server/db.server";
import { enviarInteracao, lacoCom, meusLacos } from "~/server/mundo/interacoes.server";
import { saldoAp } from "~/server/mundo/loja-quarto.server";
import { deixarDeSeguir, seguir } from "~/server/social/seguir.server";

let server: Awaited<ReturnType<typeof createDB>>;

async function conta(username: string) {
  const id = randomUUID();
  await exec("INSERT INTO users (id, email, status, origin, created_at) VALUES (?, ?, 'ativo', 'novo', UTC_TIMESTAMP(3) - INTERVAL 10 DAY)", [id, `${id}@example.com`]);
  await exec("INSERT INTO profiles (id, username, display_name) VALUES (?, ?, ?)", [id, username, username.toUpperCase()]);
  await exec("INSERT INTO wallets (user_id, xp) VALUES (?, 100000)", [id]);
  return id;
}

/** Laço já com `pontos` (gravado em Colegas, como fica quem não é amigo). */
async function laco(x: string, y: string, pontos: number) {
  await exec("INSERT INTO room_bonds (user_a, user_b, points, level) VALUES (?, ?, ?, 1)", [...(x < y ? [x, y] : [y, x]), pontos]);
}

const sistema = async (ligado: boolean) => {
  await exec("UPDATE system_config SET value = ? WHERE name = 'sistema.amigos'", [JSON.stringify({ admin: ligado, todos: ligado })]);
  clearCache();
};

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  Object.assign(process.env, { DB_NAME: server.dbName, DB_USER: server.username });
  setPool(createPool({ ...config, connectionLimit: 6 }));
  await sistema(true);
}, 120_000);
afterAll(async () => {
  setPool(undefined);
  await server?.stop();
});

describe("regras puras", () => {
  it("para em Colegas sem amizade, mas não tira nível já ganho", () => {
    expect(nivelVisto(40, 1, false)).toBe(1);
    expect(nivelVisto(40, 1, true)).toBe(3);
    expect(nivelVisto(40, 3, false)).toBe(3);
    expect([podeUsar("danca", 1, false), podeUsar("batalha", 3, false), podeUsar("batalha", 3, true)]).toEqual([true, false, true]);
    expect(progressoNoNivel(40, 1)).toMatchObject({ falta: 0, fracao: 1 });
  });
});

describe("laços e amizade", () => {
  it("não amigo para em Colegas; ao virar amigos salta de nível e paga os dois; deixar de seguir não reduz", async () => {
    const [ana, bia] = [await conta("ana_a"), await conta("bia_a")];
    await laco(ana, bia, 40);
    expect(await enviarInteracao(ana, "bia_a", "batalha")).toEqual({ ok: false, erro: "Essa interação é só entre amigos: sigam um ao outro." });
    expect(await enviarInteracao(ana, "bia_a", "oi")).toMatchObject({ ok: true, laco: { nome: "Colegas", amigos: false, pontos: 41 } });

    await seguir(ana, "bia_a");
    expect((await lacoCom(ana, "bia_a"))?.nome).toBe("Colegas");
    await seguir(bia, "ana_a");
    expect(await lacoCom(ana, "bia_a")).toMatchObject({ nome: "Melhores amigos", amigos: true });
    for (const id of [ana, bia]) expect(await saldoAp(id)).toBe(15 + 30);

    await deixarDeSeguir(ana, bia);
    expect((await meusLacos(ana))[0]).toMatchObject({ relacao: "te_segue", laco: { nome: "Melhores amigos", amigos: false } });
    expect(await enviarInteracao(ana, "bia_a", "batalha")).toMatchObject({ ok: false, erro: expect.stringContaining("só entre amigos") });
  });

  it("com o sistema \"amigos\" fechado, o laço sobe como antes", async () => {
    await sistema(false);
    const [cris, duda] = [await conta("cris_a"), await conta("duda_a")];
    await laco(cris, duda, 14);
    expect(await enviarInteracao(cris, "duda_a", "oi")).toMatchObject({ ok: true, laco: { nome: "Parceiros", amigos: true } });
    const [{ level }] = await query<{ level: number }>("SELECT level FROM room_bonds WHERE points = 15");
    expect(Number(level)).toBe(2);
    await sistema(true);
  });
});
