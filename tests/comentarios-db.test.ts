// Leitura dos comentários das matérias com banco de verdade: autor ao vivo, excluída, ordem e o que some da lateral.
import { randomUUID } from "node:crypto";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { createPool, exec, query, setPool } from "~/server/db.server";
import { gravarAbertura } from "~/server/auth/abertura.server";
import { apagar, comentar, curtir, editar, estadoDoLeitor, podeComentar, reportar } from "~/server/comentarios/escrita.server";
import { apagarModeracao, descartarDenuncias, filaComentarios, numerosComentarios, ocultar, reexibir } from "~/server/comentarios/moderacao.server";
import { comentariosDaMateria } from "~/server/comentarios/leitura.server";
import { latestComments } from "~/server/content/posts.server";

let server: Awaited<ReturnType<typeof createDB>>;
const POST = randomUUID();

async function conta(username: string, nome: string, status = "ativo") {
  const id = randomUUID();
  await exec("INSERT INTO users (id, email, status, origin, released_at) VALUES (?, ?, ?, 'novo', NOW(3))", [id, `${username}@example.com`, status]);
  await exec("INSERT INTO profiles (id, username, display_name) VALUES (?, ?, ?)", [id, username, nome]);
  await exec("INSERT INTO wallets (user_id, level) VALUES (?, 9)", [id]);
  return id;
}
async function comentario(autor: string, texto: string, quando: string, extra: Record<string, unknown> = {}, pai: string | null = null) {
  const id = randomUUID();
  await exec("INSERT INTO post_comments (id, post_id, author_id, parent_id, content, created_at, origin) VALUES (?, ?, ?, ?, ?, ?, 'site')", [id, POST, autor, pai, texto, quando]);
  for (const [k, v] of Object.entries(extra)) await exec(`UPDATE post_comments SET ${k} = ? WHERE id = ?`, [v, id]);
  return id;
}

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  const config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  await migrate(config, () => {});
  Object.assign(process.env, { DB_NAME: server.dbName, DB_USER: server.username });
  setPool(createPool({ ...config, connectionLimit: 4 }));
  await gravarAbertura("todos");
  await exec("INSERT INTO posts (id, slug, title, post_type, status, published_at, content_html) VALUES (?, 'materia-teste', 'Matéria de teste', 'news', 'published', NOW(3) - INTERVAL 1 DAY, '<p>x</p>')", [POST]);
}, 120_000);
afterAll(async () => {
  setPool(undefined);
  await server?.stop();
});

describe("comentariosDaMateria", () => {
  it("autor ao vivo com nível e link, mais novo em cima, apagado/oculto fora e excluída anonimizada", async () => {
    const ana = await conta("ana", "Ana Silva");
    const bia = await conta("bia", "Bia");
    const velha = await conta("velha", "Nome Antigo", "excluido");
    const c1 = await comentario(ana, "primeiro", "2026-12-01 10:00:00");
    await comentario(bia, "resposta da bia", "2026-12-01 11:00:00", {}, c1);
    await comentario(velha, "de conta excluída", "2026-12-01 12:00:00");
    await comentario(ana, "apagado", "2026-12-01 13:00:00", { deleted_at: "2026-12-01 13:05:00" });
    await comentario(bia, "oculto", "2026-12-01 14:00:00", { hidden_at: "2026-12-01 14:05:00" });
    await comentario(ana, "editado", "2026-12-01 09:00:00", { edited_at: "2026-12-01 09:03:00", likes_count: 4 });

    const l = await comentariosDaMateria(POST);
    expect(l.total).toBe(4); // primeiro + resposta + excluída + editado
    expect(l.raizes.map((r) => r.texto)).toEqual(["de conta excluída", "primeiro", "editado"]); // mais novo primeiro
    const primeiro = l.raizes.find((r) => r.texto === "primeiro")!;
    expect(primeiro.autor).toEqual({ nome: "Ana Silva", username: "ana", avatar: null, nivel: 9, link: "/u/ana" });
    expect(primeiro.respostas.map((r) => [r.autor?.nome, r.texto])).toEqual([["Bia", "resposta da bia"]]);
    expect(l.raizes[0].autor).toMatchObject({ nome: "Conta excluída", username: null, link: null });
    const editado = l.raizes.find((r) => r.texto === "editado")!;
    expect(editado).toMatchObject({ editado: true, curtidas: 4 });
    expect(JSON.stringify(l)).not.toContain("example.com"); // nenhum e-mail nem id de autor sai
  });

  it("link do perfil some com a abertura fechada, e a lateral ignora apagado, oculto e mostra 'Conta excluída'", async () => {
    await gravarAbertura("fechado");
    const l = await comentariosDaMateria(POST);
    expect(l.raizes.find((r) => r.texto === "primeiro")!.autor!.link).toBeNull();
    await gravarAbertura("todos");
    const lateral = await latestComments("news", 10);
    expect(lateral.map((c) => c.content)).not.toContain("apagado");
    expect(lateral.map((c) => c.content)).not.toContain("oculto");
    expect(lateral.find((c) => c.content === "de conta excluída")!.author).toMatchObject({ name: "Conta excluída", url: "" });
  });
});

async function apta(username: string, ajuste = "") {
  const id = await conta(username, username);
  await exec(`UPDATE users SET terms_version = '2026-12', email_confirmed_at = NOW(3), created_at = NOW(3) - INTERVAL 30 DAY ${ajuste} WHERE id = ?`, [id]);
  return id;
}
const t0 = new Date("2026-12-10T12:00:00Z");
const depois = (seg: number) => new Date(t0.getTime() + seg * 1000);

describe("podeComentar", () => {
  it("cada motivo e o caso ok", async () => {
    const ok = await apta("pode1");
    expect(await podeComentar(ok, t0)).toEqual({ ok: true });
    const semTermos = await apta("pode2", ", terms_version = NULL");
    expect(await podeComentar(semTermos, t0)).toEqual({ ok: false, motivo: "termos" });
    const semEmail = await apta("pode3", ", email_confirmed_at = NULL");
    expect(await podeComentar(semEmail, t0)).toEqual({ ok: false, motivo: "email" });
    const exclusao = await apta("pode4", ", deletion_requested_at = NOW(3)");
    expect(await podeComentar(exclusao, t0)).toEqual({ ok: false, motivo: "exclusao" });
    const suspensa = await apta("pode5", ", status = 'suspenso', suspended_until = '2999-01-01 00:00:00'");
    expect(await podeComentar(suspensa, t0)).toEqual({ ok: false, motivo: "suspenso" });
    const semArroba = await apta("pode6");
    await exec("UPDATE profiles SET username = NULL WHERE id = ?", [semArroba]);
    expect(await podeComentar(semArroba, t0)).toEqual({ ok: false, motivo: "sem_arroba" });
  });
});

describe("comentar, editar, apagar e curtir", () => {
  it("publica, responde (resposta de resposta sob a raiz), recusa matéria e pai errados e texto repetido", async () => {
    const a = await apta("esc_a");
    const b = await apta("esc_b");
    const r1 = await comentar(a, { postId: POST, texto: "Primeiro comentário!" }, "ipA", t0);
    expect(r1).toMatchObject({ ok: true, item: { texto: "Primeiro comentário!", autor: { nome: "esc_a" } } });
    if (!r1.ok) throw new Error();
    const r2 = await comentar(b, { postId: POST, texto: "Resposta", paiId: r1.item.id }, "ipB", t0);
    if (!r2.ok) throw new Error();
    const r3 = await comentar(a, { postId: POST, texto: "Resposta da resposta", paiId: r2.item.id }, "ipA", depois(60));
    if (!r3.ok) throw new Error();
    expect(r3.item.parentId).toBe(r1.item.id); // fica sob a raiz
    const [linha] = await query<{ origin: string; ip_hash: string; content_hash: string }>("SELECT origin, ip_hash, content_hash FROM post_comments WHERE id = ?", [r1.item.id]);
    expect(linha).toMatchObject({ origin: "site", ip_hash: "ipA" });
    expect(linha.content_hash).toMatch(/^[0-9a-f]{16}$/);
    expect(await comentar(a, { postId: randomUUID(), texto: "Matéria que não existe" }, "ipA", depois(120))).toMatchObject({ ok: false, codigo: 404 });
    expect(await comentar(a, { postId: POST, texto: "Pai errado", paiId: randomUUID() }, "ipA", depois(120))).toMatchObject({ ok: false, codigo: 404 });
    expect(await comentar(a, { postId: POST, texto: "  primeiro COMENTÁRIO! " }, "ipA", depois(180))).toEqual({ ok: false, erro: "Você já publicou esse comentário.", codigo: 400 });
    expect(await comentar(a, { postId: POST, texto: "x" }, "ipA", depois(180))).toMatchObject({ ok: false, codigo: 400 });
    const sem = await apta("esc_sem", ", terms_version = NULL");
    expect(await comentar(sem, { postId: POST, texto: "Posso?" }, "ipS", t0)).toMatchObject({ ok: false, codigo: 403, motivo: "termos" });
  });

  it("limites: intervalo, 8 em 10 min, 5 no dia para conta nova e 100 por IP", async () => {
    const u = await apta("lim_a");
    expect(await comentar(u, { postId: POST, texto: "um comentário" }, "ipL", t0)).toMatchObject({ ok: true });
    expect(await comentar(u, { postId: POST, texto: "outro logo em seguida" }, "ipL", depois(5))).toEqual({ ok: false, erro: "Espere alguns segundos.", codigo: 429 });
    for (let i = 1; i < 8; i++) expect(await comentar(u, { postId: POST, texto: `comentário número ${i}` }, "ipL", depois(i * 20))).toMatchObject({ ok: true });
    expect(await comentar(u, { postId: POST, texto: "o nono em dez minutos" }, "ipL", depois(8 * 20))).toMatchObject({ ok: false, codigo: 429 });
    const nova = await apta("lim_nova", ", created_at = NOW(3)");
    const dataNova = new Date(Date.now());
    for (let i = 0; i < 5; i++) expect(await comentar(nova, { postId: POST, texto: `conta nova ${i}` }, "ipN", new Date(dataNova.getTime() + i * 20_000))).toMatchObject({ ok: true });
    expect(await comentar(nova, { postId: POST, texto: "conta nova seis" }, "ipN", new Date(dataNova.getTime() + 6 * 20_000))).toMatchObject({ ok: false, codigo: 429 });
    for (let i = 0; i < 100; i++) await exec("INSERT INTO post_comments (id, post_id, author_id, content, origin, created_at, ip_hash) VALUES (?, ?, ?, 'x', 'site', ?, 'ipCheio')", [randomUUID(), POST, u, new Date(depois(1000).getTime()).toISOString().replace("T", " ").replace("Z", "")]);
    const outra = await apta("lim_ip");
    expect(await comentar(outra, { postId: POST, texto: "mesmo IP lotado" }, "ipCheio", depois(1001))).toMatchObject({ ok: false, codigo: 429 });
  });

  it("editar: só o autor e só em 15 minutos; apagar esvazia e é idempotente; curtir é idempotente e não curte o próprio", async () => {
    const a = await apta("ed_a");
    const b = await apta("ed_b");
    const r = await comentar(a, { postId: POST, texto: "Texto original" }, "ipE", t0);
    if (!r.ok) throw new Error();
    expect(await editar(b, r.item.id, "invasor", depois(10))).toMatchObject({ ok: false, codigo: 403 });
    const e = await editar(a, r.item.id, "Texto corrigido", depois(14 * 60));
    expect(e).toMatchObject({ ok: true, item: { texto: "Texto corrigido", editado: true } });
    expect(await editar(a, r.item.id, "Tarde demais", depois(16 * 60))).toMatchObject({ ok: false, codigo: 403 });

    expect(await curtir(a, r.item.id, true)).toMatchObject({ ok: false, codigo: 400 }); // o próprio
    expect(await curtir(b, r.item.id, true)).toEqual({ ok: true, curtiu: true, curtidas: 1 });
    expect(await curtir(b, r.item.id, true)).toEqual({ ok: true, curtiu: true, curtidas: 1 }); // repetir não soma
    const eu = await estadoDoLeitor(b, POST, depois(20 * 60));
    expect(eu.curtidos).toContain(r.item.id);
    expect((await estadoDoLeitor(a, POST, depois(30))).meus.find((m) => m.id === r.item.id)?.editarAte).not.toBeNull();
    expect((await estadoDoLeitor(a, POST, depois(20 * 60))).meus.find((m) => m.id === r.item.id)?.editarAte).toBeNull();
    expect(await curtir(b, r.item.id, false)).toEqual({ ok: true, curtiu: false, curtidas: 0 });
    expect(await curtir(b, r.item.id, true)).toMatchObject({ curtidas: 1 });

    expect(await apagar(b, r.item.id)).toMatchObject({ ok: false, codigo: 403 });
    expect(await apagar(a, r.item.id)).toEqual({ ok: true });
    expect(await apagar(a, r.item.id)).toEqual({ ok: true }); // idempotente
    const [lin] = await query<{ content: string; likes_count: number; deleted_at: string | null }>("SELECT content, likes_count, deleted_at FROM post_comments WHERE id = ?", [r.item.id]);
    expect(lin).toMatchObject({ content: "", likes_count: 0 });
    expect(lin.deleted_at).not.toBeNull();
    expect((await query("SELECT * FROM post_comment_likes WHERE comment_id = ?", [r.item.id])).length).toBe(0);
    expect(await curtir(b, r.item.id, true)).toMatchObject({ ok: false, codigo: 404 });
  });
});

describe("reportar e moderação", () => {
  it("uma denúncia por conta, não o próprio, 3 contas ocultam sozinho, e a equipe resolve com log", async () => {
    const autor = await apta("rep_autor");
    const [r1, r2, r3, r4] = [await apta("rep_1"), await apta("rep_2"), await apta("rep_3"), await apta("rep_4")];
    const c = await comentar(autor, { postId: POST, texto: "Comentário bem polêmico" }, "ipRep", t0);
    if (!c.ok) throw new Error();
    const id = c.item.id;

    expect(await reportar(autor, id, "spam")).toMatchObject({ ok: false, codigo: 400 }); // o próprio
    expect(await reportar(r1, id, "inventado")).toMatchObject({ ok: false, codigo: 400 });
    expect(await reportar(r1, randomUUID(), "spam")).toMatchObject({ ok: false, codigo: 404 });
    expect(await reportar(r1, id, "ofensivo", "muito feio")).toEqual({ ok: true, ocultado: false });
    expect(await reportar(r1, id, "ofensivo")).toEqual({ ok: true, ocultado: false }); // repetir não conta de novo
    expect(await reportar(r2, id, "spam")).toEqual({ ok: true, ocultado: false });
    expect((await estadoDoLeitor(r1, POST)).reportados).toContain(id);

    const fila = await filaComentarios({ aba: "denunciados" });
    const linha = fila.linhas.find((l) => l.id === id);
    expect(linha?.denuncias.map((d) => d.motivo).sort()).toEqual(["ofensivo", "spam"]);
    expect(linha?.denuncias.find((d) => d.motivo === "ofensivo")?.nota).toBe("muito feio");
    expect(linha?.autor.username).toBe("rep_autor");
    expect(linha?.materia.url).toBe(`/noticias/materia-teste#c-${id}`);
    expect((await numerosComentarios()).denunciados).toBeGreaterThanOrEqual(1);

    expect(await reportar(r3, id, "outro")).toEqual({ ok: true, ocultado: true }); // 3ª conta
    const [oc] = await query<{ hidden_at: string | null; hidden_by: string }>("SELECT hidden_at, hidden_by FROM post_comments WHERE id = ?", [id]);
    expect(oc.hidden_at).not.toBeNull();
    expect(oc.hidden_by).toBe("denuncias");
    expect((await comentariosDaMateria(POST)).raizes.find((x) => x.id === id)).toBeUndefined(); // oculto sem respostas some
    expect(await reportar(r4, id, "spam")).toMatchObject({ ok: false, codigo: 404 }); // já oculto
    expect((await filaComentarios({ aba: "ocultos" })).linhas.some((l) => l.id === id)).toBe(true);

    // a equipe reexibe: volta, denúncias fecham como descartadas e fica no log
    expect(await reexibir(id, "admin-1")).toEqual({ ok: true });
    expect((await comentariosDaMateria(POST)).raizes.find((x) => x.id === id)?.estado).toBe("ok");
    expect((await query("SELECT id FROM reports WHERE target_id = ? AND status = 'aberta'", [id])).length).toBe(0);
    expect((await query("SELECT id FROM reports WHERE target_id = ? AND status = 'descartada'", [id])).length).toBe(3);

    // ocultar exige motivo; apagar também, e não tem volta
    expect(await ocultar(id, "  ", "admin-1")).toMatchObject({ ok: false });
    expect(await ocultar(id, "Ofensivo", "admin-1")).toEqual({ ok: true });
    expect(await apagarModeracao(id, "", "admin-1")).toMatchObject({ ok: false });
    expect(await apagarModeracao(id, "Reincidente", "admin-1")).toEqual({ ok: true });
    const [ap] = await query<{ content: string; deleted_at: string | null }>("SELECT content, deleted_at FROM post_comments WHERE id = ?", [id]);
    expect(ap.content).toBe("");
    expect(ap.deleted_at).not.toBeNull();
    expect((await filaComentarios({ aba: "recentes" })).linhas.some((l) => l.id === id)).toBe(false);

    const acoes = (await query<{ action: string; target_user_id: string }>("SELECT action, target_user_id FROM admin_log WHERE action LIKE 'comentario_%' ORDER BY id")).map((a) => a.action);
    expect(acoes).toEqual(["comentario_ocultar_auto", "comentario_reexibir", "comentario_ocultar", "comentario_apagar"]);
  });

  it("descartar denúncias de um comentário oculto por elas devolve o comentário; limite de 20 por dia", async () => {
    const autor = await apta("rep2_autor");
    const c = await comentar(autor, { postId: POST, texto: "Comentário que será denunciado" }, "ipRep2", t0);
    if (!c.ok) throw new Error();
    for (const n of ["rep2_a", "rep2_b", "rep2_c"]) await reportar(await apta(n), c.item.id, "spam");
    expect((await comentariosDaMateria(POST)).raizes.find((x) => x.id === c.item.id)).toBeUndefined();
    expect(await descartarDenuncias(c.item.id, "admin-1")).toEqual({ ok: true });
    expect((await comentariosDaMateria(POST)).raizes.find((x) => x.id === c.item.id)?.estado).toBe("ok");
    expect(await descartarDenuncias(c.item.id, "admin-1")).toMatchObject({ ok: false }); // nada aberto

    const chato = await apta("rep2_chato");
    const alvo = await comentario(autor, "alvo", "2026-12-01 10:00:00");
    for (let i = 0; i < 20; i++) await exec("INSERT INTO reports (target_type, target_id, reporter_id, reason) VALUES ('quarto', ?, ?, 'outro')", [String(i), chato]);
    expect(await reportar(chato, alvo, "spam")).toMatchObject({ ok: false, codigo: 429 });
  });
});

describe("aviso de resposta no sino", () => {
  it("avisa o autor do comentário respondido, sem duplicar não lido, sem avisar a si mesmo e de novo depois de lido", async () => {
    const a = await apta("sino_a");
    const b = await apta("sino_b");
    const raiz = await comentar(a, { postId: POST, texto: "Minha opinião sobre a matéria" }, "ipSino", t0);
    if (!raiz.ok) throw new Error();
    const avisos = (u: string) => query<{ type: string; message: string; link: string; read_at: string | null }>("SELECT type, message, link, read_at FROM notifications WHERE user_id = ? AND type = 'comentario_resposta'", [u]);

    expect(await comentar(a, { postId: POST, texto: "Respondendo a mim mesmo", paiId: raiz.item.id }, "ipSino", depois(60))).toMatchObject({ ok: true });
    expect(await avisos(a)).toHaveLength(0);

    const r1 = await comentar(b, { postId: POST, texto: "Concordo com você", paiId: raiz.item.id }, "ipSino2", depois(120));
    expect(r1).toMatchObject({ ok: true });
    let n = await avisos(a);
    expect(n).toHaveLength(1);
    expect(n[0].message).toContain("sino_b respondeu ao seu comentário em “Matéria de teste”");
    expect(n[0].link).toBe(`/noticias/materia-teste#c-${raiz.item.id}`);

    await comentar(b, { postId: POST, texto: "E mais uma coisa importante", paiId: raiz.item.id }, "ipSino2", depois(240));
    expect(await avisos(a)).toHaveLength(1); // não lido: não cria outro

    await exec("UPDATE notifications SET read_at = NOW(3) WHERE user_id = ?", [a]);
    await comentar(b, { postId: POST, texto: "Última resposta por aqui", paiId: raiz.item.id }, "ipSino2", depois(360));
    n = await avisos(a);
    expect(n).toHaveLength(2);
  });
});
