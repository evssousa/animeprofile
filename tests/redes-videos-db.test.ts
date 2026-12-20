// Módulo de redes e vídeos (docs/redes-e-videos.md) contra um MySQL de verdade: migration 067, fila do Instagram e as consultas
// próprias do site (catálogo de animes no lugar da Steam). Nada aqui fala com a Meta, o Gemini ou a ElevenLabs.
import { mkdtemp, mkdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createDB } from "mysql-memory-server";
import sharp from "sharp";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { createPool, exec, query, setPool } from "~/server/db.server";

vi.mock("~/video/gemini.server", () => ({
  GeminiError: class extends Error {},
  generateJson: async () => {
    throw new Error("sem Gemini no teste");
  },
}));

import { htmlParaBlocos } from "~/social/blocos.server";
import { montarLegenda } from "~/social/core/legenda";
import { extrairPontos } from "~/social/core/pontos";
import { enfileirarNovas, rodarInstagram } from "~/social/rotina.server";
import { getConta } from "~/social/server/conta.server";
import { enfileirarRecentes, listarFila } from "~/social/server/fila.server";
import { escolherModelo, lerEntrada, numeroDoPost, urlDaMateria } from "~/social/site.server";
import { appidDoPost, steamGame } from "~/video/fontes/steam.server";
import { juntarArtes } from "~/video/longo/fila-longo.server";
import { artigosParaLista, noticiasDaSemana, previaDaLista } from "~/video/longo/site.server";
import { listarJobs, listarPublicados } from "~/video/fila.server";
import { temTrailer } from "~/video/longo/selecao";

let server: Awaited<ReturnType<typeof createDB>>;
let media: string;
const env = { ...process.env };
const id = (n: number) => `cccccccc-0000-4000-8000-${String(n).padStart(12, "0")}`;
const ARTIGO = `<p>Abertura.</p>${["Frieren", "Dandadan", "Outro Anime"].map((t, i) => `<h2>${i + 1}. ${t}</h2><p>Um motivo para assistir ${t} ainda hoje.</p>`).join("")}`;

async function post(n: number, o: { tipo?: string; status?: string; titulo?: string; html?: string; anilist?: number | null; horas?: number } = {}) {
  await exec(
    `INSERT INTO posts (id, post_type, title, slug, excerpt, content_html, status, published_at, featured_image, anilist_id)
     VALUES (?, ?, ?, ?, 'Um resumo curto da matéria.', ?, ?, UTC_TIMESTAMP() - INTERVAL ? HOUR, '/media/robo/capa.webp', ?)`,
    [id(n), o.tipo ?? "news", o.titulo ?? `Notícia ${n}`, `materia-${n}`, o.html ?? "<p>Texto da notícia.</p>", o.status ?? "published", o.horas ?? 1, o.anilist ?? null],
  );
  return (await numeroDoPost(id(n)))!;
}

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  setPool(createPool({ ...config, connectionLimit: 4 }));
  media = await mkdtemp(join(tmpdir(), "redes-"));
  Object.assign(process.env, { DB_NAME: server.dbName, DB_USER: server.username, MEDIA_DIR: media });
  await mkdir(join(media, "robo"), { recursive: true });
  await sharp({ create: { width: 1200, height: 675, channels: 3, background: "#356" } }).webp().toFile(join(media, "robo/capa.webp"));
  await exec("INSERT INTO anime_catalog (anilist_id, title, title_english, trailer_youtube, popularity) VALUES (1, 'Sousou no Frieren', 'Frieren', 'abcdefghijk', 9), (2, 'Dandadan', NULL, 'lmnopqrstuv', 5), (3, 'Sem Trailer', NULL, NULL, 1)");
});

beforeEach(async () => {
  await exec("DELETE FROM posts");
  await exec("DELETE FROM social_vistas");
});

afterAll(async () => {
  process.env = env;
  setPool(undefined);
  await server?.stop();
  if (media) await rm(media, { recursive: true, force: true });
});

describe("HTML da matéria em blocos", () => {
  it("lê títulos, parágrafos, imagem e vídeo, e não leva spoiler nem 'Leia também'", () => {
    const b = htmlParaBlocos(
      '<h2>Título</h2><p>Um <strong>texto</strong> &amp; pronto.</p><img src="/media/a.webp" alt="x"><details class="spoiler"><summary>Spoiler</summary><p>Fulano morre</p></details><p>Leia também: outra</p><iframe src="https://www.youtube.com/embed/abcdefghijk"></iframe>',
    );
    expect(b.some((x) => x.type === "h2" && x.text === "Título")).toBe(true);
    expect(b.some((x) => x.type === "p" && x.text.includes("& pronto"))).toBe(true);
    expect(b.some((x) => x.type === "img" && x.src === "/media/a.webp")).toBe(true);
    expect(b.some((x) => x.type === "video" && x.youtubeId === "abcdefghijk")).toBe(true);
    expect(JSON.stringify(b)).not.toMatch(/Fulano|Leia também/);
  });

  it("ponto que termina em dois-pontos mostra os nomes da lista", () => {
    const corpo = htmlParaBlocos(["A", "B", "C"].map((t) => `<h2>${t}</h2><p>Veja as opções:</p><ul><li>Frieren: fantasia</li><li>Dandadan: ação</li></ul>`).join(""));
    expect(extrairPontos(corpo)[0].texto).toBe("Frieren, Dandadan.");
  });
});

describe("matéria do site no módulo", () => {
  it("posts ganha um número próprio e a matéria é lida por ele", async () => {
    const n = await post(1, { titulo: "Frieren ganha trailer", anilist: 1 });
    const e = (await lerEntrada(n))!;
    expect(e).toMatchObject({ publicada: true, section: "noticias", jogoNome: "Sousou no Frieren", titulo: "Frieren ganha trailer" });
    expect(urlDaMateria(e)).toBe("https://animeprofile.com.br/noticias/materia-1");
    expect(escolherModelo(e)).toBe("N");
    const legenda = montarLegenda(e, "N");
    expect(legenda).toContain("@animeprofilebr");
    expect(legenda).toMatch(/#sousounofrieren/);
    expect(legenda.length).toBeLessThanOrEqual(700);
    expect(await lerEntrada(999_999)).toBeNull();
  });

  it("artigo com três pontos vira carrossel", async () => {
    const e = (await lerEntrada(await post(2, { tipo: "article", html: ARTIGO })))!;
    expect(e.section).toBe("artigos");
    expect(escolherModelo(e)).toBe("C-artigo");
  });
});

describe("fila do Instagram", () => {
  it("cada matéria entra sozinha uma vez só; rascunho e patrocinada não entram", async () => {
    await post(1);
    await post(2, { tipo: "article", html: ARTIGO });
    await post(3, { status: "draft" });
    expect(await enfileirarNovas()).toBe(2);
    expect(await enfileirarNovas()).toBe(0);
    await exec("DELETE FROM social_posts");
    expect(await enfileirarNovas()).toBe(0);
  });

  it("nasce desligada e em teste: gera a arte e a legenda, e não envia nada", async () => {
    const fetchEspiao = vi.spyOn(globalThis, "fetch");
    const conta = await getConta();
    expect(conta).toMatchObject({ enabled: false, test_mode: true, hasToken: false });
    await post(1);
    const r = await rodarInstagram();
    expect(r.entraramNaFila).toBe(1);
    const [l] = await listarFila(30, "feed");
    expect(l.status).toBe("preview");
    expect(l.caption).toContain("Notícia 1");
    expect(JSON.stringify(l.images)).toContain("/media/");
    expect(fetchEspiao).not.toHaveBeenCalled();
    fetchEspiao.mockRestore();
  }, 60_000);

  it("notícia velha não entra sozinha, mas entra pelo botão das últimas", async () => {
    await post(1, { horas: 100 });
    expect(await enfileirarNovas()).toBe(0);
    expect(await enfileirarRecentes(30)).toBeGreaterThan(0);
  });

  it("apagar a matéria tira da fila", async () => {
    await post(1);
    await enfileirarNovas();
    await exec("DELETE FROM posts WHERE id = ?", [id(1)]);
    expect(await query("SELECT id FROM social_posts")).toHaveLength(0);
  });
});

describe("vídeos: trailers do catálogo de animes", () => {
  it("acha o anime pelo nome e só serve se tiver trailer", async () => {
    expect(await steamGame("Frieren")).toEqual({ appId: 1 });
    expect(await steamGame("Dandadan (2024)")).toEqual({ appId: 2 });
    expect(await steamGame("Sem Trailer")).toBeNull();
    expect(await appidDoPost(await post(1, { anilist: 1 }))).toBe(1);
    expect(await appidDoPost(await post(2, { anilist: 3 }))).toBeNull();
  });

  it("o Resumo pega as notícias da semana, e o vídeo da matéria conta como trailer", async () => {
    const comTrailer = await post(1, { anilist: 1 });
    const comVideo = await post(2, { html: '<p>x</p><iframe src="https://www.youtube.com/embed/abcdefghijk"></iframe>' });
    await post(3, { tipo: "article" });
    const dia = (d: number) => new Date(Date.now() - 3 * 3600_000 + d * 86400_000).toISOString().slice(0, 10);
    const l = await noticiasDaSemana(dia(-2), dia(0));
    expect(l.map((x) => x.postId).sort()).toEqual([comTrailer, comVideo].sort());
    expect(l.every(temTrailer)).toBe(true);
  });

  it("a Lista acha o trailer de cada item do artigo", async () => {
    const n = await post(1, { tipo: "article", titulo: "3 animes para ver", html: ARTIGO });
    const p = (await previaDaLista(n))!;
    expect(p.itens.map((i) => i.appid)).toEqual([1, 2, null]);
    const [a] = await artigosParaLista({});
    expect(a).toMatchObject({ id: n, itens: 3, trailers: 2 });
  });

  it("no Resumo as imagens da matéria vêm antes da arte do anime; na Lista, só a do anime", () => {
    expect(juntarArtes("resumo", { arte: "anime", imagens: ["anime"] }, ["capa"])).toEqual({ imagens: ["capa", "anime"], arte: "capa" });
    expect(juntarArtes("lista", { arte: "anime", imagens: ["anime"] }, ["capa"])).toEqual({ imagens: ["anime"], arte: "anime" });
  });

  it("as listagens do painel rodam no banco", async () => {
    expect(await listarJobs()).toEqual([]);
    expect(await listarPublicados("x")).toEqual({ itens: [], total: 0 });
  });
});
