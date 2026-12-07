// Editar perfil com banco de verdade: campos novos, Sobre mim em HTML, aniversário sem ano e checagem do @.
import { randomUUID } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { createPool, exec, setPool } from "~/server/db.server";
import { gravarAbertura } from "~/server/auth/abertura.server";
import { conferirUsername, meuPerfil, perfilPublico, salvarPerfil } from "~/server/perfil/perfil.server";

let server: Awaited<ReturnType<typeof createDB>>;

async function conta(username: string) {
  const id = randomUUID();
  await exec("INSERT INTO users (id, email, status, origin, released_at) VALUES (?, ?, 'ativo', 'novo', ?)", [id, `${id}@example.com`, new Date()]);
  await exec("INSERT INTO profiles (id, username, display_name) VALUES (?, ?, ?)", [id, username, username]);
  return id;
}
const dados = { nome: "Bia Souza", username: "bia", bio: "oi", sobre: "**negrito** e [link](https://exemplo.com)\n\n- a\n- b", local: "Recife, PE", genero: "female", aniversario: "2000-03-12", mostrarAniversario: true };

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  Object.assign(process.env, { DB_NAME: server.dbName, DB_USER: server.username });
  setPool(createPool({ ...config, connectionLimit: 4 }));
  await gravarAbertura("todos");
}, 120_000);
afterAll(async () => {
  setPool(undefined);
  await server?.stop();
});

describe("editar perfil", () => {
  it("grava os campos novos e o perfil público mostra o Sobre mim em HTML, o dia e mês e o gênero", async () => {
    const id = await conta("bia");
    expect(await salvarPerfil(id, dados)).toEqual({ ok: true });
    const meu = await meuPerfil(id);
    expect(meu).toMatchObject({ sobre: dados.sobre, local: "Recife, PE", genero: "female", aniversario: "2000-03-12", mostrarAniversario: true });
    const pub = await perfilPublico("bia");
    expect(pub?.sobreHtml).toContain("<strong>negrito</strong>");
    expect(pub?.sobreHtml).toContain("<li>a</li>");
    expect(pub?.aniversario).toBe("12 de março");
    expect(pub?.genero).toBe("Feminino");
    expect(JSON.stringify(pub)).not.toContain("2000");
  });

  it("aniversário escondido e gênero não público não saem no perfil", async () => {
    const id = await conta("caio");
    expect(await salvarPerfil(id, { ...dados, nome: "Caio", username: "caio", mostrarAniversario: false, genero: "prefer_not_say" })).toEqual({ ok: true });
    const pub = await perfilPublico("caio");
    expect(pub?.aniversario).toBeNull();
    expect(pub?.genero).toBeNull();
  });

  it("recusa campo inválido sem gravar nada", async () => {
    const id = await conta("dani");
    expect(await salvarPerfil(id, { ...dados, nome: "Dani", username: "dani", aniversario: "2015-01-01" })).toMatchObject({ ok: false, campo: "aniversario" });
    expect(await salvarPerfil(id, { ...dados, nome: "Dani", username: "dani", sobre: "x".repeat(3001) })).toMatchObject({ ok: false, campo: "sobre" });
    expect((await meuPerfil(id))?.sobre).toBe("");
  });

  it("conferirUsername: livre, em uso, inválido e o próprio", async () => {
    const id = await conta("edu");
    await conta("fabi");
    expect(await conferirUsername(id, "edu")).toEqual({ ok: true });
    expect(await conferirUsername(id, "@fabi")).toEqual({ ok: false, motivo: "Esse @ já está em uso." });
    expect(await conferirUsername(id, "novo_nome")).toEqual({ ok: true });
    expect(await conferirUsername(id, "a")).toMatchObject({ ok: false });
  });
});

describe("redes e animes favoritos", () => {
  it("grava redes e a lista de animes; mantém o que já tinha e ignora id inexistente", async () => {
    const id = await conta("gabi");
    await exec("INSERT INTO anime_catalog (anilist_id, title, is_adult) VALUES (1, 'Cowboy Bebop', 0), (2, 'Frieren', 0)");
    await exec("INSERT INTO anime_favorites (user_id, anime_id, title, pinned_position) VALUES (?, 99, 'Importado antigo', 1)", [id]);
    const r = await salvarPerfil(id, { ...dados, nome: "Gabi", username: "gabi", redes: [{ rede: "instagram", usuario: "@gabi.ap" }], animes: [2, 99, 1, 777] });
    expect(r).toEqual({ ok: true });
    const meu = await meuPerfil(id);
    expect(meu?.animes.map((a) => [a.id, a.titulo])).toEqual([[2, "Frieren"], [99, "Importado antigo"], [1, "Cowboy Bebop"]]);
    expect(meu?.redes).toEqual([{ rede: "instagram", usuario: "gabi.ap" }]);
    const pub = await perfilPublico("gabi");
    expect(pub?.redes[0]).toMatchObject({ nome: "Instagram", url: "https://instagram.com/gabi.ap" });
    expect(pub?.animes.map((a) => a.id)).toEqual([2, 99, 1]);
  });
  it("rede inválida recusa sem mexer nos animes", async () => {
    const id = await conta("hugo");
    expect(await salvarPerfil(id, { ...dados, nome: "Hugo", username: "hugo", redes: [{ rede: "x", usuario: "https://x.com/a" }], animes: [] })).toMatchObject({ ok: false, campo: "redes" });
  });
});
