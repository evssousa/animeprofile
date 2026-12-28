// Feed (docs/plano-feed.md): publicar com as peças conferidas, spoiler sem conteúdo, pergunta do dia, curtidas, respostas, bloqueio, denúncias,
// painel, conquistas e a limpeza quando a pessoa apaga a publicação ou a conta.
import { randomUUID } from "node:crypto";
import { existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createDB } from "mysql-memory-server";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { gravarAbertura } from "~/server/auth/abertura.server";
import { invalidar } from "~/server/cache.server";
import { comentar } from "~/server/comentarios/escrita.server";
import { comentariosDaMateria } from "~/server/comentarios/leitura.server";
import { filaComentarios } from "~/server/comentarios/moderacao.server";
import { createPool, exec, query, setPool } from "~/server/db.server";
import { apagarPublicacao, curtirPublicacao, denunciarPublicacao, editarPublicacao, publicar, type NovaPublicacao } from "~/server/feed/escrita.server";
import { animesNoPapo, euNoFeed, listarFeed, minhasPecas, publicacaoPorId } from "~/server/feed/feed.server";
import { apagarPelaEquipe, ativarPergunta, criarPergunta, filaFeed, numerosFeed, ocultarPublicacao, perguntas, reexibirPublicacao, usarAmanha } from "~/server/feed/moderacao.server";
import { darParabens, momentos } from "~/server/feed/momentos.server";
import { perguntaDe, perguntaDoDia } from "~/server/feed/pergunta.server";
import { listarAvisos } from "~/server/notificacoes/notificacoes.server";
import { exportarDados } from "~/server/perfil/perfil.server";
import { anonimizarConta, definirMostrarMomentos } from "~/server/perfil/privacidade.server";
import { gravarSistema } from "~/server/sistemas/sistemas.server";
import { bloquear, desbloquear } from "~/server/social/bloqueio.server";
import { diaBrasilia } from "~/visitas/core/dia";

let server: Awaited<ReturnType<typeof createDB>>;
const C: Record<string, string> = {};
const pasta = mkdtempSync(join(tmpdir(), "ap-feed-"));
const antes = process.env.MEDIA_DIR;
// Cada publicação "acontece" 1 minuto depois da anterior, sem passar de agora (o teste começa 3 h atrás).
let relogio = Date.now() - 3 * 3_600_000;
const passo = () => new Date((relogio += 60_000));
const pub = (quem: string, n: Partial<NovaPublicacao> & { texto: string }, agora = passo()) => publicar(C[quem], n as NovaPublicacao, `ip-${quem}`, agora);
const certo = async (quem: string, n: Partial<NovaPublicacao> & { texto: string }, agora?: Date) => {
  const r = await pub(quem, n, agora);
  if (!r.ok) throw new Error(r.erro);
  return r.id;
};
const foto = async (cor: string) => new File([new Uint8Array(await sharp({ create: { width: 640, height: 400, channels: 3, background: cor } }).jpeg().toBuffer())], "f.jpg", { type: "image/jpeg" });
const ids = (l: { itens: { id: string }[] }) => l.itens.map((i) => i.id);

beforeAll(async () => {
  process.env.MEDIA_DIR = pasta;
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  Object.assign(process.env, { DB_NAME: server.dbName, DB_USER: server.username });
  setPool(createPool({ ...config, connectionLimit: 6 }));
  await gravarAbertura("todos");
  for (const s of ["perfil", "comentarios", "feed"] as const) {
    await gravarSistema(s, "admin", true);
    await gravarSistema(s, "todos", true);
  }
  for (const nome of ["ana", "bia", "caio", "duda", "edu", "fabi", "gil", "nova"]) {
    const id = (C[nome] = randomUUID());
    await exec("INSERT INTO users (id, email, status, origin, released_at, terms_version, email_confirmed_at, created_at) VALUES (?, ?, 'ativo', 'novo', NOW(3), '1', ?, NOW(3) - INTERVAL 30 DAY)", [id, `${nome}@example.com`, nome === "nova" ? null : new Date()]);
    await exec("INSERT INTO profiles (id, username, display_name) VALUES (?, ?, ?)", [id, nome, nome]);
    await exec("INSERT INTO wallets (user_id) VALUES (?)", [id]);
  }
  await exec("INSERT INTO anime_catalog (anilist_id, title, cover_url, is_adult) VALUES (21, 'One Piece', 'https://x.test/op.jpg', 0), (99, 'Adulto', NULL, 1)");
  await exec("INSERT INTO sticker_albums (id, slug, name, created_at, updated_at) VALUES (?, 'piratas', 'Piratas', NOW(3), NOW(3))", [(C.album = randomUUID())]);
  await exec("INSERT INTO sticker_catalog (id, album_id, name, rarity, thumb_url, created_at, updated_at) VALUES ('luffy', ?, 'Luffy', 'lendario', '/media/f/luffy.webp', NOW(3), NOW(3)), ('zoro', ?, 'Zoro', 'comum', NULL, NOW(3), NOW(3))", [C.album, C.album]);
  await exec("INSERT INTO user_stickers (user_id, sticker_id, count) VALUES (?, 'luffy', 1), (?, 'zoro', 0)", [C.ana, C.ana]);
}, 120_000);
afterAll(async () => {
  if (antes === undefined) delete process.env.MEDIA_DIR;
  else process.env.MEDIA_DIR = antes;
  setPool(undefined);
  await server?.stop();
});

describe("publicar", () => {
  it("texto puro aparece para todos, do mais novo para o mais antigo, com páginas por cursor", async () => {
    const a = await certo("ana", { texto: "Primeira" });
    const b = await certo("bia", { texto: "Segunda" });
    const c = await certo("caio", { texto: "Terceira" });
    expect(ids(await listarFeed())).toEqual([c, b, a]);
    const p1 = await listarFeed({ limite: 2 });
    expect([ids(p1), p1.mais]).toEqual([[c, b], true]);
    const p2 = await listarFeed({ limite: 2, antes: b });
    expect([ids(p2), p2.mais]).toEqual([[a], false]);
  });
  it("recusa vazio, repetido, rápido demais, conta sem e-mail confirmado e mais de uma peça", async () => {
    expect(await pub("ana", { texto: " " })).toMatchObject({ ok: false, codigo: 400 });
    expect(await pub("ana", { texto: "PRIMEIRA" })).toMatchObject({ ok: false });
    const agora = passo();
    await certo("ana", { texto: "Agora vai" }, agora);
    expect(await pub("ana", { texto: "De novo" }, new Date(agora.getTime() + 5000))).toMatchObject({ ok: false, codigo: 429 });
    expect(await pub("nova", { texto: "Oi gente" })).toMatchObject({ ok: false, codigo: 403, motivo: "email" });
    expect(await pub("ana", { texto: "Duas", figurinha: "luffy", quarto: true })).toMatchObject({ ok: false, codigo: 400 });
  });
  it("só mostra figurinha que tem, quarto público com foto e anime do catálogo", async () => {
    expect(await pub("ana", { texto: "", figurinha: "zoro" })).toMatchObject({ ok: false, erro: "Você não tem essa figurinha." });
    expect(await pub("bia", { texto: "", figurinha: "luffy" })).toMatchObject({ ok: false });
    expect(await pub("ana", { texto: "Olha", animeId: 99 })).toMatchObject({ ok: false });
    expect(await pub("ana", { texto: "", quarto: true })).toMatchObject({ ok: false });
    const f = await publicacaoPorId(await certo("ana", { texto: "", figurinha: "luffy", animeId: 21 }));
    expect(f).toMatchObject({ texto: "", anime: { id: 21, titulo: "One Piece" }, peca: { tipo: "figurinha", nome: "Luffy", raridade: "lendario", album: "Piratas" } });
    await exec("INSERT INTO places (user_id, kind, visibility, thumb_url) VALUES (?, 'quarto', 'publico', '/media/quarto/a.webp')", [C.ana]);
    const q = await certo("ana", { texto: "Meu quarto", quarto: true });
    expect((await publicacaoPorId(q))?.peca).toMatchObject({ tipo: "quarto", url: "/u/ana/quarto" });
    expect(await minhasPecas(C.ana)).toMatchObject({ figurinhas: [{ id: "luffy" }], quarto: "/media/quarto/a.webp" });
    // Quarto que vira privado some da publicação antiga.
    await exec("UPDATE places SET visibility = 'privado' WHERE user_id = ?", [C.ana]);
    expect((await publicacaoPorId(q))?.peca).toBeNull();
    invalidar("feed:animes");
    expect(await animesNoPapo()).toMatchObject([{ id: 21, n: 1 }]);
    expect((await listarFeed({ anime: 21 })).itens).toHaveLength(1);
  });
  it("spoiler vai sem o conteúdo até a pessoa pedir para ver", async () => {
    const id = await certo("bia", { texto: "O fulano morre no fim", spoiler: true });
    const l = (await listarFeed()).itens.find((i) => i.id === id)!;
    expect(l).toMatchObject({ spoiler: true, fechado: true, texto: "", fotos: [], peca: null });
    expect(JSON.stringify(l)).not.toContain("fulano");
    expect(await publicacaoPorId(id, { abrir: true })).toMatchObject({ fechado: false, texto: "O fulano morre no fim" });
  });
  it("editar só o próprio texto, até 15 minutos; limite de 10 por dia", async () => {
    const t = passo();
    const id = await certo("fabi", { texto: "Com erro" }, t);
    expect(await editarPublicacao(C.ana, id, "Invasão", false, t)).toMatchObject({ ok: false, codigo: 404 });
    expect(await editarPublicacao(C.fabi, id, "Sem erro", false, new Date(t.getTime() + 60_000))).toEqual({ ok: true });
    expect(await publicacaoPorId(id)).toMatchObject({ texto: "Sem erro", editado: true });
    expect(await editarPublicacao(C.fabi, id, "Tarde", false, new Date(t.getTime() + 16 * 60_000))).toMatchObject({ ok: false, codigo: 403 });
    for (let i = 0; i < 9; i++) await certo("fabi", { texto: `Número ${i} da série` });
    expect(await pub("fabi", { texto: "A décima primeira" })).toMatchObject({ ok: false, codigo: 429 });
  });
});

describe("fotos", () => {
  it("grava, mostra na ordem e apaga do disco só o que ninguém mais usa", async () => {
    const [vermelha, azul] = [await foto("#a11"), await foto("#11a")];
    const a = await certo("duda", { texto: "Fotos", fotos: [vermelha, azul] });
    const b = await certo("edu", { texto: "Mesma foto", fotos: [vermelha] });
    const p = (await publicacaoPorId(a))!;
    expect(p.fotos).toHaveLength(2);
    expect(p.fotos[0]).toMatchObject({ largura: 640, altura: 400 });
    const disco = (u: string) => existsSync(join(pasta, u.replace(/^\/media\//, "")));
    expect(p.fotos.map((f) => disco(f.url))).toEqual([true, true]);
    expect(await apagarPublicacao(C.edu, a)).toMatchObject({ ok: false, codigo: 404 });
    expect(await apagarPublicacao(C.duda, a)).toEqual({ ok: true });
    expect(await publicacaoPorId(a)).toBeNull();
    expect(p.fotos.map((f) => disco(f.url))).toEqual([true, false]);
    await apagarPublicacao(C.edu, b);
    expect(disco(p.fotos[0].url)).toBe(false);
    expect(await pub("duda", { texto: "Falsa", fotos: [new File(["nada"], "x.jpg", { type: "image/jpeg" })] })).toMatchObject({ ok: false });
    expect(await pub("duda", { texto: "Muitas", fotos: Array(5).fill(azul) })).toMatchObject({ ok: false, codigo: 400 });
  });
});

describe("pergunta do dia", () => {
  it("é a mesma o dia todo, uma resposta por pessoa, com contagem", async () => {
    const agora = new Date();
    const texto = await perguntaDe(diaBrasilia(agora));
    expect(texto).toBeTruthy();
    expect(await perguntaDe(diaBrasilia(agora))).toBe(texto);
    const id = await certo("gil", { texto: "Eu respondo isso", pergunta: true }, agora);
    expect(await publicacaoPorId(id)).toMatchObject({ pergunta: texto });
    expect(await pub("gil", { texto: "Respondo de novo", pergunta: true }, new Date(agora.getTime() + 60_000))).toMatchObject({ ok: false, erro: "Você já respondeu à pergunta de hoje." });
    expect(await perguntaDoDia()).toMatchObject({ texto, respostas: 1, rostos: [{ nome: "gil" }] });
    expect(ids(await listarFeed({ visao: "pergunta" }))).toEqual([id]);
    expect(await euNoFeed(C.gil, [id])).toMatchObject({ respondeuHoje: true, meus: [{ id }] });
  });
  it("o painel cria, desliga e escolhe a de amanhã, sem mexer na de hoje", async () => {
    expect(await criarPergunta("Curta?")).toMatchObject({ ok: false });
    expect(await criarPergunta("Qual anime você veria de novo hoje?")).toEqual({ ok: true });
    expect(await criarPergunta("Qual anime você veria de novo hoje?")).toMatchObject({ ok: false });
    const p = await perguntas();
    const nova = p.lista.find((l) => l.texto === "Qual anime você veria de novo hoje?")!;
    expect(await usarAmanha(nova.id)).toEqual({ ok: true });
    expect(await perguntas()).toMatchObject({ hoje: p.hoje, amanha: nova.texto });
    await ativarPergunta(nova.id, false);
    expect(await usarAmanha(nova.id)).toMatchObject({ ok: false });
    expect(p.lista.find((l) => l.texto === p.hoje)?.respostas).toBe(1);
  });
});

describe("conversa", () => {
  let id = "";
  it("curtir avisa uma vez e junta as pessoas; não dá para curtir a própria", async () => {
    id = await certo("ana", { texto: "Quem mais viu o episódio?" });
    expect(await curtirPublicacao(C.ana, id, true)).toMatchObject({ ok: false });
    expect(await curtirPublicacao(C.bia, id, true)).toEqual({ ok: true, curtidas: 1 });
    expect(await curtirPublicacao(C.bia, id, true)).toEqual({ ok: true, curtidas: 1 });
    expect(await curtirPublicacao(C.caio, id, true)).toEqual({ ok: true, curtidas: 2 });
    expect(await curtirPublicacao(C.bia, id, false)).toEqual({ ok: true, curtidas: 1 });
    const avisos = (await listarAvisos(C.ana)).avisos.filter((a) => a.tipo === "feed_curtida");
    expect(avisos).toHaveLength(1);
    expect(avisos[0]).toMatchObject({ mensagem: "caio e mais 1 pessoa curtiram sua publicação “Quem mais viu o episódio?”", link: `/feed/post/${id}` });
    expect((await euNoFeed(C.caio, [id])).curtidas).toEqual([id]);
  });
  it("resposta conta, aparece como última e avisa quem publicou", async () => {
    const r = await comentar(C.bia, { postId: id, texto: "Eu vi, chorei" }, "ipb", new Date());
    if (!r.ok) throw new Error(r.erro);
    expect(await publicacaoPorId(id)).toMatchObject({ respostas: 1, ultima: { nome: "bia", texto: "Eu vi, chorei" } });
    expect((await listarAvisos(C.ana)).avisos.find((a) => a.tipo === "feed_comentario")).toMatchObject({ mensagem: expect.stringContaining("bia respondeu à sua publicação") });
    expect((await filaComentarios({ aba: "recentes" })).linhas[0].materia.url).toBe(`/feed/post/${id}#c-${r.item.id}`);
  });
  it("Seguindo mostra as minhas e as de quem sigo", async () => {
    await exec("INSERT INTO user_follows (follower_id, following_id) VALUES (?, ?)", [C.caio, C.ana]);
    const autores = new Set((await listarFeed({ visao: "seguindo", leitor: C.caio, limite: 60 })).itens.map((i) => i.autor.username));
    expect([...autores].sort()).toEqual(["ana", "caio"]);
    expect((await listarFeed({ visao: "seguindo" })).itens).toEqual([]);
  });
  it("bloqueio vale para os dois lados: não vê, não curte, não responde", async () => {
    await bloquear(C.ana, C.bia);
    expect(ids(await listarFeed({ leitor: C.bia, limite: 60 }))).not.toContain(id);
    expect(await publicacaoPorId(id, { leitor: C.bia })).toBeNull();
    expect((await listarFeed({ leitor: C.ana, limite: 60 })).itens.some((i) => i.autor.username === "bia")).toBe(false);
    expect((await publicacaoPorId(id, { leitor: C.ana }))?.ultima).toBeNull();
    expect((await comentariosDaMateria(id, new Set(), C.ana)).raizes).toEqual([]);
    expect(await curtirPublicacao(C.bia, id, true)).toMatchObject({ ok: false, codigo: 404 });
    expect(await comentar(C.bia, { postId: id, texto: "Ainda consigo?" }, "ipb", new Date(Date.now() + 60_000))).toMatchObject({ ok: false, codigo: 404 });
    await desbloquear(C.ana, C.bia);
    expect(await publicacaoPorId(id, { leitor: C.bia })).toBeTruthy();
  });
});

describe("denúncias e painel", () => {
  it("3 contas ocultam; a equipe devolve, oculta com motivo e apaga de vez", async () => {
    const id = await certo("caio", { texto: "Compre seguidores aqui" });
    expect(await denunciarPublicacao(C.caio, id, "spam")).toMatchObject({ ok: false });
    expect(await denunciarPublicacao(C.ana, id, "inventado")).toMatchObject({ ok: false });
    expect(await denunciarPublicacao(C.ana, id, "spam", "é golpe")).toEqual({ ok: true, ocultada: false });
    expect(await denunciarPublicacao(C.ana, id, "spam")).toEqual({ ok: true, ocultada: false });
    await denunciarPublicacao(C.bia, id, "spam");
    expect(await publicacaoPorId(id)).toBeTruthy();
    expect(await denunciarPublicacao(C.duda, id, "spam")).toEqual({ ok: true, ocultada: true });
    expect(await publicacaoPorId(id)).toBeNull();
    expect(await comentar(C.edu, { postId: id, texto: "Respondendo oculta" }, "ipe")).toMatchObject({ ok: false, codigo: 404 });
    expect(await numerosFeed()).toMatchObject({ denunciadas: 1, ocultas: 1 });
    expect((await filaFeed("denunciadas")).linhas).toMatchObject([{ id, oculta: true, automatica: true, denuncias: [{ motivo: "spam", nota: "é golpe" }, {}, {}] }]);
    expect(await reexibirPublicacao(id, "admin")).toEqual({ ok: true });
    expect(await publicacaoPorId(id)).toBeTruthy();
    expect((await numerosFeed()).denunciadas).toBe(0);
    expect(await ocultarPublicacao(id, " ", "admin")).toMatchObject({ ok: false });
    await ocultarPublicacao(id, "propaganda", "admin");
    expect((await filaFeed("ocultas")).linhas).toMatchObject([{ id, automatica: false, motivoOculta: "propaganda" }]);
    expect(await apagarPelaEquipe(id, "propaganda")).toEqual({ ok: true });
    expect((await filaFeed("ocultas")).linhas).toEqual([]);
  });
});

describe("para comemorar", () => {
  it("mostra conquistas recentes, uma por pessoa; parabéns avisa uma vez; dá para sair do quadro", async () => {
    await exec("INSERT INTO user_album_completions (id, user_id, album_id) VALUES (?, ?, ?)", [randomUUID(), C.ana, C.album]);
    await exec("INSERT INTO check_ins (id, user_id, check_in_date, streak_day) VALUES (?, ?, CURDATE(), 30), (?, ?, CURDATE(), 29)", [randomUUID(), C.bia, randomUUID(), C.caio]);
    await exec("INSERT INTO sticker_pulls (op_id, user_id, kind, n, drawn) VALUES (1, ?, 'gratis', 1, ?)", [C.duda, JSON.stringify([{ id: "luffy", rarity: "lendario", novo: true }])]);
    invalidar("feed:momentos");
    const m = await momentos(C.edu);
    expect(m.itens.map((i) => [i.autor.username, i.destaque]).sort()).toEqual([["ana", "Piratas"], ["bia", "30 dias de check-in"], ["duda", "Luffy"]]);
    expect(JSON.stringify(m.itens)).not.toContain(C.ana);
    const daAna = m.itens.find((i) => i.autor.username === "ana")!.chave;
    expect(await darParabens(C.ana, daAna)).toMatchObject({ ok: false });
    expect(await darParabens(C.edu, daAna)).toEqual({ ok: true });
    expect(await darParabens(C.edu, daAna)).toEqual({ ok: true });
    expect((await listarAvisos(C.ana)).avisos.filter((a) => a.tipo === "feed_parabens")).toHaveLength(1);
    expect((await momentos(C.edu)).dados).toEqual([daAna]);
    expect((await momentos(C.ana)).minha).toBe(daAna);
    await definirMostrarMomentos(C.ana, false);
    expect((await momentos(C.edu)).itens.map((i) => i.autor.username)).not.toContain("ana");
    expect(await darParabens(C.bia, "album:nao-existe")).toMatchObject({ ok: false, codigo: 404 });
  });
});

describe("dados da pessoa", () => {
  it("a cópia dos dados traz publicações, curtidas e respostas; excluir a conta apaga tudo do Feed", async () => {
    const id = await certo("duda", { texto: "Vou embora", fotos: [await foto("#1a1")] });
    const url = (await publicacaoPorId(id))!.fotos[0].url;
    const outra = await certo("bia", { texto: "Curtida por quem vai embora" });
    await curtirPublicacao(C.duda, outra, true);
    const d = (await exportarDados(C.duda)) as unknown as { feed: { publicacoes: { content: string }[] } };
    expect(d.feed.publicacoes[0].content).toBe("Vou embora");
    await exec("UPDATE users SET deletion_requested_at = UTC_TIMESTAMP(3) - INTERVAL 8 DAY, deletion_due_at = UTC_TIMESTAMP(3) - INTERVAL 1 DAY WHERE id = ?", [C.duda]);
    expect(await publicacaoPorId(id)).toBeNull();
    expect(await anonimizarConta(C.duda)).toBe(true);
    expect(await query("SELECT id FROM feed_posts WHERE author_id = ?", [C.duda])).toEqual([]);
    expect(await query("SELECT post_id FROM feed_likes WHERE user_id = ?", [C.duda])).toEqual([]);
    expect(await publicacaoPorId(outra)).toMatchObject({ curtidas: 0 });
    expect(existsSync(join(pasta, url.replace(/^\/media\//, "")))).toBe(false);
  });
});
