// Mensagens com banco de verdade (docs/plano-mensagens.md, fatia 1): a migration sobre o histórico antigo, privacidade, pedidos,
// bloqueio, apagar, limpar e limites. Nomes inventados.
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import mysql from "mysql2/promise";
import { createDB } from "mysql-memory-server";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { migrate } from "../db/migrate.mjs";
import { createPool, exec, query, setPool } from "~/server/db.server";
import { clearCache } from "~/server/cache.server";
import { gravarContasDeTeste } from "~/server/mensagens/teste.server";
import { limparMensagens } from "~/server/mensagens/limpeza.server";
import { exportarDados } from "~/server/perfil/perfil.server";
import { anonimizarConta } from "~/server/perfil/privacidade.server";
import { lerGrupo, listarGrupos } from "~/server/mensagens/grupos.server";
import { decidir, denunciar, filaDenuncias, numerosMensagens, verTrecho } from "~/server/mensagens/moderacao.server";
import { definirPrivacidadeMensagens, lerPrivacidadeMensagens } from "~/server/perfil/privacidade.server";
import { apagarMensagem, enviar, limparConversa, marcarLida, responderPedido, silenciar } from "~/server/mensagens/escrita.server";
import { comecar, contarMensagens, lerConversa, listar, novidades, pessoasPara } from "~/server/mensagens/leitura.server";

let server: Awaited<ReturnType<typeof createDB>>;
let config: mysql.ConnectionOptions;
const U: Record<string, string> = {};
/** O histórico antigo, gravado antes da 086. */
const antigo: Record<string, string> = {};

async function conta(nome: string, extra: { privacidade?: string; dias?: number; status?: string } = {}) {
  const id = (U[nome] = randomUUID());
  await exec("INSERT INTO users (id, email, status, origin, released_at, terms_version, email_confirmed_at, created_at) VALUES (?, ?, ?, 'novo', NOW(3), '1', NOW(3), NOW(3) - INTERVAL ? DAY)", [
    id, `${nome}-${id.slice(0, 6)}@example.com`, extra.status ?? "ativo", extra.dias ?? 30,
  ]);
  await exec("INSERT INTO profiles (id, username, display_name, dm_privacy) VALUES (?, ?, ?, ?)", [id, `${nome}_${id.slice(0, 6)}`, nome, extra.privacidade ?? null]);
  return id;
}
const segue = (a: string, b: string) => exec("INSERT IGNORE INTO user_follows (follower_id, following_id) VALUES (?, ?)", [U[a], U[b]]);
const amigos = async (a: string, b: string) => {
  await segue(a, b);
  await segue(b, a);
};
/** Envia e exige que dê certo. */
async function manda(de: string, para: string, texto: string, extra: { envio?: string; responde?: string; agora?: Date } = {}) {
  const r = await enviar(U[de], { para: U[para], texto, envio: extra.envio, responde: extra.responde }, extra.agora);
  if (!r.ok) throw new Error(r.erro);
  return r;
}

beforeAll(async () => {
  server = await createDB({ version: "8.4.x", logLevel: "ERROR" });
  config = { host: "127.0.0.1", port: server.port, user: server.username, database: server.dbName, charset: "utf8mb4", timezone: "Z" };
  const c = await mysql.createConnection({ ...config, multipleStatements: true });
  // Segura a 086 para gravar o histórico no formato antigo antes dela.
  await c.query("CREATE TABLE schema_migrations (version VARCHAR(50) NOT NULL PRIMARY KEY, applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)");
  await c.query("INSERT INTO schema_migrations (version) VALUES ('086_mensagens')");
  await migrate(config, () => {});
  setPool(createPool({ ...config, connectionLimit: 6 }));
  for (const n of ["velha", "velho", "solo", "fa", "grupo3"]) await conta(n);
  await amigos("velha", "velho");
  const fio = async (nome: string, pessoas: string[], grupo: boolean, quando: string, falas: [string, string][]) => {
    const id = (antigo[nome] = randomUUID());
    await exec("INSERT INTO chat_threads (id, is_group, last_message_at) VALUES (?, ?, ?)", [id, grupo ? 1 : 0, quando]);
    for (const p of pessoas) await exec("INSERT INTO chat_participants (thread_id, user_id, role) VALUES (?, ?, 'member')", [id, U[p]]);
    for (const [i, [quem, texto]] of falas.entries()) {
      await exec("INSERT INTO chat_messages (id, thread_id, sender_id, kind, content, created_at) VALUES (?, ?, ?, 'text', ?, ?)", [randomUUID(), id, U[quem] ?? randomUUID(), texto, `2026-05-0${i + 1} 10:00:00`]);
    }
  };
  await fio("conversa", ["velha", "velho"], false, "2026-05-03 10:00:00", [["velha", "um"], ["velho", "dois"], ["velha", "tres"]]);
  await fio("repetida", ["velha", "velho"], false, "2026-04-01 10:00:00", [["velho", "conversa antiga"]]);
  await fio("sozinho", ["solo", "fa"], false, "2026-05-01 10:00:00", [["solo", "ninguem respondeu"]]);
  await fio("vazia", ["velha", "solo"], false, "2026-05-01 10:00:00", []);
  await fio("grupo", ["velha", "velho", "grupo3"], true, "2026-05-01 10:00:00", [["grupo3", "oi grupo"]]);
  await fio("sumiu", ["velha"], false, "2026-05-01 10:00:00", [["ninguem", "conta removida"]]);
  await c.query(readFileSync("db/migrations/086_mensagens.sql", "utf8"));
  await c.end();
}, 180_000);
afterAll(async () => {
  await server?.stop();
});

describe("a migration sobre o histórico antigo", () => {
  const fio = async (n: string) => (await query<{ pair_key: string | null; status: string; requested_by: string | null; last_seq: number }>("SELECT pair_key, status, requested_by, last_seq FROM chat_threads WHERE id = ?", [antigo[n]]))[0];
  it("numera, marca como lido e dá a chave do par à conversa mais recente", async () => {
    expect(await fio("conversa")).toMatchObject({ status: "aceita", last_seq: 3 });
    expect((await fio("conversa")).pair_key).toBe([U.velha, U.velho].sort().join(":"));
    expect((await fio("repetida")).pair_key).toBeNull();
    expect((await fio("grupo")).pair_key).toBeNull();
    expect(await contarMensagens(U.velha)).toBe(0);
    const l = await lerConversa(U.velha, antigo.conversa);
    expect(l?.mensagens.map((m) => m.texto)).toEqual(["um", "dois", "tres"]);
    expect(l?.podeEscrever).toBe(true);
  });
  it("só um escreveu e não são amigos: vira pedido", async () => {
    expect(await fio("sozinho")).toMatchObject({ status: "pedido", requested_by: U.solo });
    expect((await listar(U.fa)).pedidos.map((p) => p.id)).toEqual([antigo.sozinho]);
  });
  it("grupo e conversa vazia não entram na lista; repetida e conta removida são só leitura", async () => {
    const ids = (await listar(U.velha)).conversas.map((c) => c.id);
    expect(ids).toContain(antigo.conversa);
    expect(ids).toContain(antigo.repetida);
    expect(ids).not.toContain(antigo.grupo);
    expect(ids).not.toContain(antigo.vazia);
    expect((await lerConversa(U.velha, antigo.repetida))?.podeEscrever).toBe(false);
    const sumiu = await lerConversa(U.velha, antigo.sumiu);
    expect(sumiu?.pessoa.nome).toBe("Conta removida");
    expect(sumiu?.podeEscrever).toBe(false);
    expect((await enviar(U.velha, { conversa: antigo.repetida, texto: "oi" })).ok).toBe(false);
    expect(await lerConversa(U.velha, antigo.grupo)).toBeNull();
  });
});

describe("conversar", () => {
  beforeEach(async () => {
    for (const t of ["chat_messages", "chat_participants", "chat_threads", "user_follows", "user_blocks"]) await exec(`DELETE FROM ${t}`);
    await exec("DELETE FROM profiles");
    await exec("DELETE FROM users");
    await conta("ana");
    await conta("beto");
    await conta("carla");
    await amigos("ana", "beto");
  });

  it("amigos conversam, a contagem sobe e some ao ler", async () => {
    const { conversa } = await manda("ana", "beto", "oi, tudo bem?");
    expect(await contarMensagens(U.beto)).toBe(1);
    expect((await listar(U.beto)).conversas[0]).toMatchObject({ id: conversa, novas: 1, minha: false, trecho: "oi, tudo bem?" });
    await marcarLida(U.beto, conversa);
    expect(await contarMensagens(U.beto)).toBe(0);
    await manda("beto", "ana", "tudo, e você?");
    expect((await lerConversa(U.ana, conversa))?.mensagens.map((m) => [m.seq, m.minha])).toEqual([[1, true], [2, false]]);
  });

  it("quem não participa recebe 404 em tudo", async () => {
    const { conversa, mensagem } = await manda("ana", "beto", "segredo nosso");
    expect(await lerConversa(U.carla, conversa)).toBeNull();
    expect(await novidades(U.carla, conversa, 0)).toBeNull();
    for (const r of [await enviar(U.carla, { conversa, texto: "oi" }), await apagarMensagem(U.carla, conversa, mensagem), await limparConversa(U.carla, conversa), await silenciar(U.carla, conversa, true), await marcarLida(U.carla, conversa), await responderPedido(U.carla, conversa, true)]) {
      expect(r).toMatchObject({ ok: false, codigo: 404 });
    }
    // Citar de outra conversa não traz nada.
    await amigos("carla", "ana");
    const outra = await manda("carla", "ana", "oi", { responde: mensagem });
    expect((await lerConversa(U.carla, outra.conversa))?.mensagens[0].resposta).toBeNull();
  });

  it("privacidade: só amigos, pedidos e ninguém", async () => {
    expect(await enviar(U.carla, { para: U.ana, texto: "oi" })).toMatchObject({ ok: false, codigo: 403 });
    await exec("UPDATE profiles SET dm_privacy = 'none' WHERE id = ?", [U.beto]);
    expect(await enviar(U.ana, { para: U.beto, texto: "oi" })).toMatchObject({ ok: false, codigo: 403 });
    await exec("UPDATE profiles SET dm_privacy = 'everyone' WHERE id = ?", [U.ana]);
    expect((await enviar(U.carla, { para: U.ana, texto: "veja https://a.com" })).ok).toBe(false);
    const { conversa } = await manda("carla", "ana", "oi, posso falar com você?");
    expect((await listar(U.ana)).pedidos.map((p) => p.id)).toEqual([conversa]);
    expect((await listar(U.carla)).conversas[0].situacao).toBe("enviado");
    expect(await enviar(U.carla, { conversa, texto: "e aí?" })).toMatchObject({ ok: false, codigo: 403 });
    expect((await responderPedido(U.carla, conversa, true)).ok).toBe(false);
    expect((await responderPedido(U.ana, conversa, true)).ok).toBe(true);
    await manda("carla", "ana", "que bom");
  });

  it("responder a um pedido é aceitar", async () => {
    await exec("UPDATE profiles SET dm_privacy = 'everyone' WHERE id = ?", [U.ana]);
    const { conversa } = await manda("carla", "ana", "oi");
    await manda("ana", "carla", "oi, pode falar");
    expect((await lerConversa(U.carla, conversa))?.situacao).toBe("aceita");
  });

  it("recusar não é contado a quem pediu, e ela não pede de novo", async () => {
    await exec("UPDATE profiles SET dm_privacy = 'everyone' WHERE id = ?", [U.ana]);
    const { conversa } = await manda("carla", "ana", "oi, posso falar com você?");
    const antes = JSON.stringify([await lerConversa(U.carla, conversa), await listar(U.carla)]);
    expect((await responderPedido(U.ana, conversa, false)).ok).toBe(true);
    expect(JSON.stringify([await lerConversa(U.carla, conversa), await listar(U.carla)])).toBe(antes);
    expect(await lerConversa(U.ana, conversa)).toBeNull();
    expect((await listar(U.ana)).pedidos).toEqual([]);
    expect(await contarMensagens(U.ana)).toBe(0);
    const de_novo = await enviar(U.carla, { para: U.ana, texto: "por favor" });
    expect(de_novo).toMatchObject({ ok: false, codigo: 403 });
  });

  it("bloqueio: some da lista de quem bloqueou e trava o envio dos dois", async () => {
    const { conversa } = await manda("ana", "beto", "oi");
    await exec("INSERT INTO user_blocks (blocker_id, blocked_id) VALUES (?, ?)", [U.ana, U.beto]);
    expect((await listar(U.ana)).conversas).toEqual([]);
    expect((await listar(U.beto)).conversas).toHaveLength(1);
    expect((await lerConversa(U.beto, conversa))?.podeEscrever).toBe(false);
    for (const [de, para] of [["beto", "ana"], ["ana", "beto"]]) expect(await enviar(U[de], { para: U[para], texto: "oi?" })).toMatchObject({ ok: false, codigo: 403 });
    expect(await contarMensagens(U.ana)).toBe(0);
  });

  it("os dois começando juntos viram uma conversa só, e repetir o envio não duplica", async () => {
    const [a, b] = await Promise.all([manda("ana", "beto", "primeiro"), manda("beto", "ana", "segundo")]);
    expect(a.conversa).toBe(b.conversa);
    expect((await lerConversa(U.ana, a.conversa))?.mensagens.map((m) => m.seq)).toEqual([1, 2]);
    const envio = randomUUID();
    const um = await manda("ana", "beto", "uma vez", { envio });
    const dois = await manda("ana", "beto", "uma vez", { envio });
    expect(dois.mensagem).toBe(um.mensagem);
    expect((await lerConversa(U.ana, a.conversa))?.mensagens).toHaveLength(3);
  });

  it("apagar some para os dois, inclusive na citação; limpar some só para quem limpou", async () => {
    const { conversa, mensagem } = await manda("ana", "beto", "apague isto");
    await manda("beto", "ana", "respondendo", { responde: mensagem });
    expect((await apagarMensagem(U.beto, conversa, mensagem)).ok).toBe(false);
    const rev = (await lerConversa(U.beto, conversa))!.rev;
    expect((await apagarMensagem(U.ana, conversa, mensagem)).ok).toBe(true);
    const n = await novidades(U.beto, conversa, rev);
    expect(n && "mensagens" in n && n.mensagens).toMatchObject([{ id: mensagem, apagada: true, texto: null }]);
    expect((await lerConversa(U.beto, conversa))?.mensagens[1].resposta).toMatchObject({ texto: null });
    expect((await query("SELECT 1 AS x FROM chat_messages WHERE content = 'apague isto'"))).toEqual([]);

    await limparConversa(U.ana, conversa);
    expect((await listar(U.ana)).conversas).toEqual([]);
    expect((await lerConversa(U.beto, conversa))?.mensagens).toHaveLength(2);
    const { mensagem: nova } = await manda("beto", "ana", "voltei");
    expect((await lerConversa(U.ana, conversa))?.mensagens.map((m) => m.id)).toEqual([nova]);
  });

  it("silenciada não conta no ícone", async () => {
    const { conversa } = await manda("ana", "beto", "oi");
    await silenciar(U.beto, conversa, true);
    expect(await contarMensagens(U.beto)).toBe(0);
    expect((await listar(U.beto)).conversas[0]).toMatchObject({ silenciada: true, novas: 1 });
  });

  it("limites: ritmo, conta nova, texto repetido e bloqueio da equipe", async () => {
    const agora = new Date();
    for (let i = 0; i < 20; i++) await manda("ana", "beto", `mensagem ${i}`, { agora });
    expect(await enviar(U.ana, { para: U.beto, texto: "a vigésima primeira" }, agora)).toMatchObject({ ok: false, codigo: 429 });

    await conta("novata", { dias: 0 });
    for (const n of ["d1", "d2", "d3", "d4"]) {
      await conta(n);
      await amigos("novata", n);
    }
    for (const n of ["d1", "d2", "d3"]) await manda("novata", n, `oi ${n}`);
    expect(await enviar(U.novata, { para: U.d4, texto: "oi" })).toMatchObject({ ok: false, codigo: 429 });

    for (const n of ["d1", "d2", "d3", "d4"]) await amigos("carla", n);
    for (const n of ["d1", "d2", "d3"]) await manda("carla", n, "compre agora o meu produto");
    expect(await enviar(U.carla, { para: U.d4, texto: "compre agora o meu produto" })).toMatchObject({ ok: false, codigo: 429 });

    await exec("UPDATE profiles SET dm_blocked_until = NOW(3) + INTERVAL 1 DAY WHERE id = ?", [U.beto]);
    expect(await enviar(U.beto, { para: U.ana, texto: "oi" })).toMatchObject({ ok: false, codigo: 403 });
  });
});

describe("denunciar", () => {
  it("manda só o trecho, uma vez por mensagem, e a equipe decide", async () => {
    for (const n of ["den_a", "den_b", "den_c"]) await conta(n);
    await amigos("den_a", "den_b");
    const ids: string[] = [];
    let conversa = "";
    for (let i = 1; i <= 14; i++) {
      const r = await manda(i % 2 ? "den_b" : "den_a", i % 2 ? "den_a" : "den_b", `fala ${i}`);
      ids.push(r.mensagem);
      conversa = r.conversa;
    }
    // Terceiro, a própria mensagem e motivo inventado não passam.
    expect(await denunciar(U.den_c!, conversa, ids[6]!, "spam")).toMatchObject({ ok: false, codigo: 404 });
    expect(await denunciar(U.den_a!, conversa, ids[7]!, "spam")).toMatchObject({ ok: false, codigo: 404 });
    expect(await denunciar(U.den_a!, conversa, ids[6]!, "xyz")).toMatchObject({ ok: false });

    expect(await denunciar(U.den_a!, conversa, ids[6]!, "menor", "nota")).toEqual({ ok: true, outro: U.den_b });
    expect((await denunciar(U.den_a!, conversa, ids[6]!, "menor")).ok).toBe(true);
    const fila = await filaDenuncias(true);
    expect(fila).toHaveLength(1);
    expect(fila[0]).toMatchObject({ motivo: "menor", nota: "nota", temTrecho: true, denunciado: { id: U.den_b, total: 1 } });
    const trecho = (await verTrecho(fila[0]!.id))!;
    expect(trecho.map((t) => t.texto)).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((i) => `fala ${i}`));
    expect(trecho.find((t) => t.alvo)).toMatchObject({ texto: "fala 7", denunciado: true });
    const [reg] = await query<{ detail: string | object }>("SELECT detail FROM admin_log WHERE action = 'mensagem_denuncia_ver'");
    expect(JSON.stringify(reg!.detail)).not.toContain("fala");

    expect((await decidir(fila[0]!.id, "impedir7", "  ")).ok).toBe(false);
    expect((await decidir(fila[0]!.id, "impedir7", "insistiu")).ok).toBe(true);
    expect((await decidir(fila[0]!.id, "descartar", "de novo")).ok).toBe(false);
    expect((await numerosMensagens()).abertas).toBe(0);
    expect((await filaDenuncias(false))[0]).toMatchObject({ situacao: "resolvida" });
    expect(await enviar(U.den_b!, { conversa, texto: "oi" })).toMatchObject({ ok: false, codigo: 403 });
  });
});

describe("figurinha, anime e histórico", () => {
  it("manda o que é meu, nunca num pedido, e o trecho denunciado marca o anexo", async () => {
    for (const n of ["anx_a", "anx_b", "anx_fa"]) await conta(n);
    await conta("anx_c", { privacidade: "everyone" });
    await amigos("anx_a", "anx_b");
    await exec("INSERT INTO sticker_catalog (id, name, rarity, thumb_url, created_at, updated_at) VALUES ('fig-teste', 'Carta Inventada', 'raro', '/x.webp', NOW(3), NOW(3))");
    await exec("INSERT INTO user_stickers (user_id, sticker_id, count) VALUES (?, 'fig-teste', 1)", [U.anx_a]);
    await exec("INSERT INTO anime_catalog (anilist_id, title, is_adult) VALUES (990001, 'Anime Inventado', 0), (990002, 'Restrito', 1)");

    expect((await enviar(U.anx_b!, { para: U.anx_a, texto: "", figurinha: "fig-teste" })).ok).toBe(false);
    expect((await enviar(U.anx_a!, { para: U.anx_b, texto: "", anime: 990002 })).ok).toBe(false);
    expect((await enviar(U.anx_fa!, { para: U.anx_c, texto: "oi", anime: 990001 })).ok).toBe(false);

    const r = await enviar(U.anx_a!, { para: U.anx_b, texto: "", figurinha: "fig-teste" });
    if (!r.ok) throw new Error(r.erro);
    await manda("anx_a", "anx_b", "olha esse");
    const s = await enviar(U.anx_a!, { conversa: r.conversa, texto: "", anime: 990001, responde: r.mensagem });
    if (!s.ok) throw new Error(s.erro);
    const c = (await lerConversa(U.anx_b!, r.conversa))!;
    expect(c.mensagens[0]!.anexo).toMatchObject({ tipo: "figurinha", nome: "Carta Inventada" });
    expect(c.mensagens[2]!.anexo).toMatchObject({ tipo: "anime", url: "/animes/990001" });
    expect(c.mensagens[2]!.resposta!.texto).toBe("Figurinha");
    expect((await listar(U.anx_b!)).conversas[0]!.trecho).toBe("Anime");

    await denunciar(U.anx_b!, r.conversa, s.mensagem, "spam");
    const fila = await filaDenuncias(true);
    expect((await verTrecho(fila.at(-1)!.id))!.map((t) => t.texto)).toEqual(["[Figurinha]", "olha esse", "[Anime]"]);
    await apagarMensagem(U.anx_a!, r.conversa, r.mensagem);
    expect((await lerConversa(U.anx_b!, r.conversa))!.mensagens[0]!.anexo).toBeNull();
  });

  it("grupo antigo: só quem participava lê, com GIF e enquete", async () => {
    // Os testes anteriores zeram o banco: o grupo é montado aqui, no formato importado.
    for (const n of ["gru_a", "gru_b", "gru_c", "gru_fora"]) await conta(n);
    const g = randomUUID();
    await exec("INSERT INTO chat_threads (id, is_group, title, last_seq, rev, last_message_at) VALUES (?, 1, 'Turma', 3, 3, '2026-05-03 10:00:00')", [g]);
    for (const n of ["gru_a", "gru_b", "gru_c"]) await exec("INSERT INTO chat_participants (thread_id, user_id, role) VALUES (?, ?, 'member')", [g, U[n]]);
    await exec("INSERT INTO chat_messages (id, thread_id, sender_id, kind, content, seq, rev, created_at) VALUES (?, ?, ?, 'text', 'oi grupo', 1, 1, '2026-05-01 10:00:00')", [randomUUID(), g, U.gru_c]);
    const enquete = randomUUID();
    await exec("INSERT INTO chat_polls (id, thread_id, question, options, created_by) VALUES (?, ?, 'Qual?', ?, ?)", [enquete, g, JSON.stringify(["um", "outro"]), U.gru_a]);
    await exec("INSERT INTO chat_poll_votes (poll_id, user_id, option_index) VALUES (?, ?, 1)", [enquete, U.gru_b]);
    await exec("INSERT INTO chat_messages (id, thread_id, sender_id, kind, poll_id, seq, rev, created_at) VALUES (?, ?, ?, 'poll', ?, 2, 2, '2026-05-02 10:00:00')", [randomUUID(), g, U.gru_a, enquete]);
    await exec("INSERT INTO chat_messages (id, thread_id, sender_id, kind, gif_url, seq, rev, created_at) VALUES (?, ?, ?, 'gif', 'https://example.com/a.gif', 3, 3, '2026-05-03 10:00:00')", [randomUUID(), g, U.gru_b]);
    expect((await listarGrupos(U.gru_a!)).map((x) => x.id)).toContain(g);
    expect(await lerGrupo(U.gru_fora!, g)).toBeNull();
    const lido = (await lerGrupo(U.gru_a!, g))!;
    expect(lido.pessoas).toBe(3);
    expect(lido.mensagens.map((m) => m.anexo?.tipo ?? m.enquete?.opcoes.map((o) => o.votos) ?? m.texto)).toEqual(["oi grupo", [0, 1], "gif"]);
  });
});

describe("dados, exclusão de conta e limpeza", () => {
  it("baixar traz só o que a pessoa enviou; excluir apaga sem deixar linha vazia", async () => {
    for (const n of ["dad_a", "dad_b"]) await conta(n);
    await amigos("dad_a", "dad_b");
    await manda("dad_a", "dad_b", "frase minha");
    const r = await manda("dad_b", "dad_a", "frase de outra pessoa");
    const dados = await exportarDados(U.dad_a!);
    expect(JSON.stringify(dados.mensagens)).toContain("frase minha");
    expect(JSON.stringify(dados)).not.toContain("frase de outra pessoa");
    expect(dados.mensagens.conversas[0]!).toMatchObject({ com: expect.stringContaining("dad_b") });

    expect(await anonimizarConta(U.dad_b!, { forcar: true })).toBe(true);
    const lista = (await listar(U.dad_a!)).conversas;
    expect(lista.map((c) => [c.pessoa.nome, c.trecho, c.novas])).toEqual([["Conta removida", "frase minha", 0]]);
    const c = (await lerConversa(U.dad_a!, r.conversa))!;
    expect(c.podeEscrever).toBe(false);
    expect(c.mensagens.map((m) => m.texto)).toEqual(["frase minha"]);
  });

  it("excluir a conta recusa o pedido que ela tinha mandado", async () => {
    await conta("exc_alvo", { privacidade: "everyone" });
    await conta("exc_quem");
    const r = await manda("exc_quem", "exc_alvo", "oi, posso falar?");
    expect((await listar(U.exc_alvo!)).pedidos.length).toBe(1);
    await anonimizarConta(U.exc_quem!, { forcar: true });
    expect((await listar(U.exc_alvo!)).pedidos).toEqual([]);
    expect(await query("SELECT status FROM chat_threads WHERE id = ?", [r.conversa])).toMatchObject([{ status: "recusada" }]);
  });

  it("pedido vencido e recusado ficam iguais para quem pediu; o que os dois apagaram sai do banco", async () => {
    await conta("lim_alvo", { privacidade: "everyone" });
    await conta("lim_ignorado", { privacidade: "everyone" });
    for (const n of ["lim_recusado", "lim_x", "lim_y"]) await conta(n);
    await amigos("lim_x", "lim_y");
    const a = await manda("lim_ignorado", "lim_alvo", "oi um");
    const b = await manda("lim_recusado", "lim_alvo", "oi dois");
    await responderPedido(U.lim_alvo!, b.conversa, false);
    const xy = await manda("lim_x", "lim_y", "apagar de vez");
    await limparConversa(U.lim_x!, xy.conversa);
    await limparMensagens();
    expect((await query("SELECT 1 FROM chat_messages WHERE thread_id = ?", [xy.conversa])).length).toBe(1);
    await limparConversa(U.lim_y!, xy.conversa);
    await exec("UPDATE chat_threads SET last_message_at = UTC_TIMESTAMP(3) - INTERVAL 31 DAY WHERE id IN (?, ?)", [a.conversa, b.conversa]);
    await limparMensagens();
    for (const id of [a.conversa, b.conversa, xy.conversa]) expect(await query("SELECT 1 FROM chat_messages WHERE thread_id = ?", [id])).toEqual([]);
    for (const [quem, id] of [["lim_ignorado", a.conversa], ["lim_recusado", b.conversa]] as const) {
      expect((await lerConversa(U[quem]!, id))!).toMatchObject({ situacao: "enviado", mensagens: [] });
      expect((await enviar(U[quem]!, { conversa: id, texto: "de novo" })).ok).toBe(false);
    }
    expect((await listar(U.lim_alvo!)).pedidos).toEqual([]);
    // Quem recebeu ainda pode puxar a conversa, e a mensagem aparece para os dois.
    const volta = await manda("lim_alvo", "lim_ignorado", "agora sim");
    expect((await lerConversa(U.lim_ignorado!, volta.conversa))!.mensagens.map((m) => m.texto)).toEqual(["agora sim"]);
  });

  it("o trecho denunciado some 6 meses depois de encerrada", async () => {
    for (const n of ["tre_a", "tre_b"]) await conta(n);
    await amigos("tre_a", "tre_b");
    const r = await manda("tre_b", "tre_a", "frase denunciada");
    await denunciar(U.tre_a!, r.conversa, r.mensagem, "spam", "nota");
    const id = (await filaDenuncias(true)).at(-1)!.id;
    await decidir(id, "descartar", "nada demais");
    await limparMensagens();
    expect(await verTrecho(id)).not.toBeNull();
    await exec("UPDATE reports SET resolved_at = UTC_TIMESTAMP(3) - INTERVAL 7 MONTH WHERE id = ?", [id]);
    await limparMensagens();
    expect(await verTrecho(id)).toBeNull();
  });
});

describe("começar pelo perfil e prévia com contas de teste", () => {
  it("nova mensagem: amigos primeiro, outras pessoas só ao digitar, bloqueados nunca", async () => {
    for (const n of ["busca_eu", "busca_amiga", "busca_outra", "busca_bloq"]) await conta(n);
    await amigos("busca_eu", "busca_amiga");
    await exec("INSERT INTO user_blocks (blocker_id, blocked_id) VALUES (?, ?)", [U.busca_bloq, U.busca_eu]);
    expect((await pessoasPara(U.busca_eu!, "")).map((p) => [p.nome, p.amigo])).toEqual([["busca_amiga", true]]);
    expect((await pessoasPara(U.busca_eu!, "@busca")).map((p) => [p.nome, p.amigo])).toEqual([["busca_amiga", true], ["busca_outra", false]]);
    expect(await pessoasPara(U.busca_eu!, "%")).toEqual([]);
  });

  it("apagar a conversa não muda o que já foi aceito, e a escolha de privacidade é guardada", async () => {
    await conta("limpa_a");
    await conta("limpa_b");
    await amigos("limpa_a", "limpa_b");
    const r = await manda("limpa_a", "limpa_b", "oi");
    await limparConversa(U.limpa_a!, r.conversa);
    await exec("DELETE FROM user_follows WHERE follower_id = ?", [U.limpa_b]);
    const [p] = await query<{ username: string }>("SELECT username FROM profiles WHERE id = ?", [U.limpa_b]);
    expect(await comecar(U.limpa_a!, p!.username)).toEqual({ conversa: r.conversa });

    expect(await lerPrivacidadeMensagens(U.limpa_a!)).toBe("mutuals");
    expect(await definirPrivacidadeMensagens(U.limpa_a!, "qualquer")).toBe(false);
    expect(await definirPrivacidadeMensagens(U.limpa_a!, "everyone")).toBe(true);
    expect(await lerPrivacidadeMensagens(U.limpa_a!)).toBe("everyone");
  });

  beforeEach(async () => {
    for (const t of ["chat_messages", "chat_participants", "chat_threads", "user_follows", "user_blocks", "profiles", "users"]) await exec(`DELETE FROM ${t}`);
    await exec("DELETE FROM system_config WHERE name IN ('teste.mensagens', 'sistema.mensagens')");
    clearCache();
    for (const n of ["ana", "beto", "carla"]) await conta(n);
    await amigos("ana", "beto");
  });
  const arroba = (n: string) => `${n}_${U[n].slice(0, 6)}`;

  it("leva à conversa que existe, mostra o começo ou diz por que não dá", async () => {
    expect(await comecar(U.ana, arroba("ana"))).toBeNull();
    expect(await comecar(U.ana, "ninguem_aqui")).toBeNull();
    expect(await comecar(U.ana, arroba("beto"))).toMatchObject({ pode: "direto", motivo: null });
    expect(await comecar(U.ana, arroba("carla"))).toMatchObject({ pode: "nao", seguir: true });
    const { conversa } = await manda("ana", "beto", "oi");
    expect(await comecar(U.ana, arroba("beto"))).toEqual({ conversa });
  });

  it("em Para mim, só as contas de teste conversam", async () => {
    const { conversa } = await manda("ana", "beto", "antes");
    await exec(`INSERT INTO system_config (name, value) VALUES ('sistema.mensagens', '{"admin":true,"todos":false}')`);
    await gravarContasDeTeste([U.ana]);
    expect(await enviar(U.ana, { conversa, texto: "oi" })).toMatchObject({ ok: false, codigo: 403 });
    expect((await lerConversa(U.ana, conversa))?.podeEscrever).toBe(false);
    expect(await comecar(U.ana, arroba("carla"))).toMatchObject({ pode: "nao", seguir: false });
    await gravarContasDeTeste([U.ana, U.beto]);
    expect((await enviar(U.ana, { conversa, texto: "agora sim" })).ok).toBe(true);
    await exec("DELETE FROM system_config WHERE name IN ('teste.mensagens', 'sistema.mensagens')");
    clearCache();
  });
});
