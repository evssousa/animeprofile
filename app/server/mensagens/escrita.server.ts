// Escrever nas Mensagens: enviar (criando a conversa na primeira), aceitar, recusar, apagar, limpar, silenciar e marcar lida.
import { createHash, randomUUID } from "node:crypto";
import type { PoolConnection } from "mysql2/promise";
import { chaveTexto } from "~/lib/comentarios-regras";
import { gifDoKlipy } from "~/lib/gifs";
import { conferirMensagem, NAO_DA_AGORA, privacidadeDe, quemPode, REGRAS_MENSAGENS } from "~/lib/mensagens";
import { podeComentar, type MotivoNegado } from "../comentarios/escrita.server";
import { exec, iso, query, sqlDate, tx, uuidv7 } from "../db.server";
import { haBloqueio } from "../social/bloqueio.server";
import { publicoDeTeste, contaDisponivel, lerOutro, minhaConversa, outroDe } from "./comum.server";

export type FalhaMensagem = { ok: false; erro: string; codigo: 400 | 403 | 404 | 429; motivo?: MotivoNegado };
const erro = (e: string, codigo: FalhaMensagem["codigo"] = 400): FalhaMensagem => ({ ok: false, erro: e, codigo });
const NAO_ACHEI = "Conversa não encontrada.";
const ESPERANDO = "Pedido enviado. Você pode escrever de novo quando a pessoa aceitar.";
/** Erro de regra dentro da transação: desfaz tudo e volta como resposta. */
class Parar extends Error {
  constructor(public falha: FalhaMensagem) {
    super(falha.erro);
  }
}
const parar = (e: string, codigo?: FalhaMensagem["codigo"]): never => {
  throw new Parar(erro(e, codigo));
};

export type Envio = { conversa?: string | null; para?: string | null; texto: string; envio?: string | null; responde?: string | null; gif?: string | null; gifPrevia?: string | null; anime?: number | null };

export async function enviar(eu: string, e: Envio, agora = new Date()): Promise<{ ok: true; conversa: string; mensagem: string } | FalhaMensagem> {
  const pode = await podeComentar(eu, agora);
  if (!pode.ok) return { ok: false, erro: "Sua conta não pode mandar mensagens agora.", codigo: 403, motivo: pode.motivo };
  const [meu] = await query<{ ate: string | null; nasceu: string }>(
    "SELECT p.dm_blocked_until AS ate, u.created_at AS nasceu FROM users u LEFT JOIN profiles p ON p.id = u.id WHERE u.id = ?",
    [eu],
  );
  if (meu?.ate && Date.parse(iso(meu.ate)!) > agora.getTime()) return erro("A equipe suspendeu o envio de mensagens da sua conta.", 403);

  // Repetir o mesmo envio (toque duplo, internet ruim) devolve o que já foi gravado.
  const envio = e.envio || randomUUID();
  const jaFoi = async () => (await query<{ id: string; thread_id: string }>("SELECT id, thread_id FROM chat_messages WHERE sender_id = ? AND client_id = ?", [eu, envio]))[0];
  const ja = await jaFoi();
  if (ja) return { ok: true, conversa: ja.thread_id, mensagem: ja.id };

  let para = e.para ?? null;
  if (e.conversa) {
    if (!(await minhaConversa(eu, e.conversa))) return erro(NAO_ACHEI, 404);
    para = await outroDe(eu, e.conversa);
    if (!para) return erro(NAO_DA_AGORA, 403);
  }
  if (!para || para === eu) return erro(NAO_ACHEI, 404);

  const nova = agora.getTime() - Date.parse(iso(meu!.nasceu)!) < 86_400_000;
  const ha = (ms: number) => sqlDate(new Date(agora.getTime() - ms));

  // Uma coisa junto, no máximo: um GIF do Klipy ou um anime do catálogo.
  if (e.gif && e.anime) return erro("Mande uma coisa de cada vez.");
  let anexo: Gravar["anexo"] = null;
  if (e.gif) {
    if (!gifDoKlipy(e.gif)) return erro("Escolha o GIF pela busca.");
    anexo = { tipo: "gif", url: e.gif, previa: e.gifPrevia && gifDoKlipy(e.gifPrevia) ? e.gifPrevia : null };
  } else if (e.anime) {
    const [a] = await query("SELECT 1 AS x FROM anime_catalog WHERE anilist_id = ? AND is_adult = 0", [e.anime]);
    if (!a) return erro("Anime não encontrado.", 404);
    anexo = { tipo: "anime", id: String(e.anime) };
  }

  // Par repetido por corrida (os dois começando juntos): o banco recusa o segundo e ele tenta de novo.
  for (let tentativa = 1; ; tentativa++) {
    try {
      return await tx((conn) => gravar(conn, { eu, para: para!, texto: e.texto, envio, responde: e.responde ?? null, daConversa: e.conversa ?? null, anexo, nova, agora, ha }));
    } catch (f) {
      if (f instanceof Parar) return f.falha;
      const codigo = (f as { code?: string }).code;
      if (codigo === "ER_DUP_ENTRY") {
        const g = await jaFoi();
        if (g) return { ok: true, conversa: g.thread_id, mensagem: g.id };
      }
      if (tentativa >= 4 || (codigo !== "ER_DUP_ENTRY" && codigo !== "ER_LOCK_DEADLOCK")) throw f;
    }
  }
}

type Gravar = { eu: string; para: string; texto: string; envio: string; responde: string | null; daConversa: string | null; anexo: { tipo: "anime"; id: string } | { tipo: "gif"; url: string; previa: string | null } | null; nova: boolean; agora: Date; ha: (ms: number) => string };
type Fio = { id: string; status: string; requested_by: string | null; last_seq: number; rev: number };

async function gravar(conn: PoolConnection, g: Gravar): Promise<{ ok: true; conversa: string; mensagem: string }> {
  const { eu, para, agora, ha } = g;
  const chave = [eu, para].sort().join(":");
  const [fio] = await query<Fio>("SELECT id, status, requested_by, last_seq, rev FROM chat_threads WHERE pair_key = ? FOR UPDATE", [chave], conn);
  // Conversa antiga repetida (sem a chave do par): só leitura.
  if (g.daConversa && g.daConversa !== fio?.id) parar(NAO_DA_AGORA, 403);
  const o = await lerOutro(para, conn);
  if (!contaDisponivel(o)) parar(g.daConversa ? NAO_DA_AGORA : NAO_ACHEI, g.daConversa ? 403 : 404);
  if (await haBloqueio(eu, para)) parar(NAO_DA_AGORA, 403);
  const publico = await publicoDeTeste();
  if (publico && !(publico.has(eu) && publico.has(para))) parar(NAO_DA_AGORA, 403);

  let status = fio?.status ?? "";
  let pedidoPor = fio?.requested_by ?? null;
  // Começar de novo: não existe conversa, ou a pessoa que recusou agora resolveu escrever.
  const comeca = !fio || (fio.status === "recusada" && fio.requested_by !== eu);
  if (fio && fio.status !== "aceita" && !comeca) {
    if (fio.requested_by === eu) parar(ESPERANDO, 403);
    status = "aceita"; // responder a um pedido é aceitar
  }
  if (comeca) {
    const [s] = await query<{ sigo: number; segue: number }>(
      "SELECT EXISTS(SELECT 1 FROM user_follows WHERE follower_id = ? AND following_id = ?) AS sigo, EXISTS(SELECT 1 FROM user_follows WHERE follower_id = ? AND following_id = ?) AS segue",
      [eu, para, para, eu],
      conn,
    );
    const como = quemPode(privacidadeDe(o!.dm_privacy), { euSigo: Boolean(Number(s?.sigo)), meSegue: Boolean(Number(s?.segue)) });
    if (como === "nao") parar(privacidadeDe(o!.dm_privacy) === "none" ? "Essa pessoa não está recebendo conversas novas." : "Essa pessoa só recebe mensagens de amigos. Sigam um ao outro para conversar.", 403);
    status = como === "direto" ? "aceita" : "pedido";
    pedidoPor = como === "direto" ? null : eu;
    if (!fio) {
      const [c] = await query<{ n: number }>("SELECT COUNT(*) n FROM chat_threads WHERE created_by = ? AND created_at >= ?", [eu, ha(86_400_000)], conn);
      if (Number(c?.n) >= (g.nova ? REGRAS_MENSAGENS.conversasDiaNova : REGRAS_MENSAGENS.conversasDia)) parar("Você começou muitas conversas hoje. Volte amanhã.", 429);
    }
    if (status === "pedido") {
      const [p] = await query<{ n: number }>("SELECT COUNT(*) n FROM chat_threads WHERE requested_by = ? AND created_at >= ?", [eu, ha(86_400_000)], conn);
      if (Number(p?.n) >= (g.nova ? REGRAS_MENSAGENS.pedidosDiaNova : REGRAS_MENSAGENS.pedidosDia)) {
        parar(g.nova ? "Contas novas só mandam pedido de conversa depois de um dia." : "Você mandou muitos pedidos hoje. Volte amanhã.", 429);
      }
    }
  }

  if (g.anexo && status === "pedido") parar("Um pedido de conversa vai só com texto.");
  const t = conferirMensagem(g.texto, status === "pedido", Boolean(g.anexo));
  if (!t.ok) parar(t.erro);
  const texto = (t as { texto: string }).texto;

  const [lim] = await query<{ minuto: number; dia: number }>(
    "SELECT COALESCE(SUM(created_at >= ?), 0) AS minuto, COUNT(*) AS dia FROM chat_messages WHERE sender_id = ? AND created_at >= ?",
    [ha(60_000), eu, ha(86_400_000)],
    conn,
  );
  if (Number(lim?.minuto) >= REGRAS_MENSAGENS.porMinuto) parar("Muitas mensagens seguidas. Espere um minuto.", 429);
  if (Number(lim?.dia) >= REGRAS_MENSAGENS.porDia) parar("Você chegou ao limite de mensagens de hoje.", 429);
  const hash = createHash("sha256").update(chaveTexto(texto)).digest("hex").slice(0, 16);
  const id = fio?.id ?? randomUUID();
  if ([...texto].length >= REGRAS_MENSAGENS.repetidoDe) {
    const [r] = await query<{ n: number }>(
      "SELECT COUNT(DISTINCT thread_id) n FROM chat_messages WHERE sender_id = ? AND created_at >= ? AND content_hash = ? AND thread_id <> ?",
      [eu, ha(3_600_000), hash, id],
      conn,
    );
    if (Number(r?.n) >= REGRAS_MENSAGENS.repetidoConversas) parar("Você já mandou esse mesmo texto para várias pessoas. Escreva de outro jeito.", 429);
  }

  const quando = sqlDate(agora);
  if (!fio) {
    await exec(
      "INSERT INTO chat_threads (id, is_group, pair_key, status, requested_by, created_by, created_at, last_message_at) VALUES (?, 0, ?, ?, ?, ?, ?, ?)",
      [id, chave, status, pedidoPor, eu, quando, quando],
      conn,
    );
    for (const u of [eu, para]) await exec("INSERT INTO chat_participants (thread_id, user_id, role, joined_at, last_read_at) VALUES (?, ?, 'member', ?, ?)", [id, u, quando, quando], conn);
  }
  let responde: string | null = null;
  if (g.responde && status === "aceita") {
    const [r] = await query(
      "SELECT 1 AS x FROM chat_messages m JOIN chat_participants p ON p.thread_id = m.thread_id AND p.user_id = ? WHERE m.id = ? AND m.thread_id = ? AND m.deleted_at IS NULL AND m.seq > p.cleared_seq",
      [eu, g.responde, id],
      conn,
    );
    if (r) responde = g.responde;
  }
  const seq = Number(fio?.last_seq ?? 0) + 1;
  const rev = Number(fio?.rev ?? 0) + 1;
  const mensagem = uuidv7(agora.getTime());
  await exec(
    "INSERT INTO chat_messages (id, thread_id, sender_id, kind, content, created_at, reply_to_id, seq, rev, client_id, content_hash, attach_type, attach_id, gif_url, gif_preview_url) VALUES (?, ?, ?, 'text', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [mensagem, id, eu, texto, quando, responde, seq, rev, g.envio, hash, g.anexo?.tipo === "anime" ? "anime" : null, g.anexo?.tipo === "anime" ? g.anexo.id : null,
      g.anexo?.tipo === "gif" ? g.anexo.url : null, g.anexo?.tipo === "gif" ? g.anexo.previa : null],
    conn,
  );
  await exec("UPDATE chat_threads SET status = ?, requested_by = ?, last_seq = ?, rev = ?, last_message_at = ? WHERE id = ?", [status, pedidoPor, seq, rev, quando, id], conn);
  await exec("UPDATE chat_participants SET last_read_seq = ?, last_read_at = ? WHERE thread_id = ? AND user_id = ?", [seq, quando, id, eu], conn);
  return { ok: true, conversa: id, mensagem };
}

type Feito = { ok: true } | FalhaMensagem;

/** Aceitar ou recusar um pedido que recebi. Recusar não avisa quem pediu: o pedido só some para mim. */
export async function responderPedido(eu: string, conversa: string, aceitar: boolean): Promise<Feito> {
  return tx(async (conn) => {
    const c = await minhaConversa(eu, conversa, conn, true);
    if (!c || c.status !== "pedido" || c.requested_by === eu) return erro(NAO_ACHEI, 404);
    if (aceitar) await exec("UPDATE chat_threads SET status = 'aceita', requested_by = NULL, rev = rev + 1 WHERE id = ?", [conversa], conn);
    else {
      await exec("UPDATE chat_threads SET status = 'recusada' WHERE id = ?", [conversa], conn);
      await exec("UPDATE chat_participants SET cleared_seq = ?, last_read_seq = ? WHERE thread_id = ? AND user_id = ?", [c.last_seq, c.last_seq, conversa, eu], conn);
    }
    return { ok: true as const };
  });
}

/** Apaga para os dois uma mensagem minha: o texto sai do banco. */
export async function apagarMensagem(eu: string, conversa: string, mensagem: string, agora = new Date()): Promise<Feito> {
  return tx(async (conn) => {
    const c = await minhaConversa(eu, conversa, conn, true);
    if (!c) return erro(NAO_ACHEI, 404);
    const [m] = await query("SELECT 1 AS x FROM chat_messages WHERE id = ? AND thread_id = ? AND sender_id = ? AND deleted_at IS NULL", [mensagem, conversa, eu], conn);
    if (!m) return erro("Mensagem não encontrada.", 404);
    const rev = Number(c.rev) + 1;
    await exec(
      "UPDATE chat_messages SET content = NULL, gif_url = NULL, gif_preview_url = NULL, content_hash = NULL, attach_type = NULL, attach_id = NULL, deleted_at = ?, rev = ? WHERE id = ?",
      [sqlDate(agora), rev, mensagem],
      conn,
    );
    await exec("UPDATE chat_threads SET rev = ? WHERE id = ?", [rev, conversa], conn);
    return { ok: true as const };
  });
}

/** "Apagar conversa": some só para mim; mensagem nova faz ela voltar sem o passado. */
export async function limparConversa(eu: string, conversa: string): Promise<Feito> {
  const c = await minhaConversa(eu, conversa);
  if (!c) return erro(NAO_ACHEI, 404);
  await exec("UPDATE chat_participants SET cleared_seq = ?, last_read_seq = ? WHERE thread_id = ? AND user_id = ?", [c.last_seq, c.last_seq, conversa, eu]);
  return { ok: true };
}

export async function silenciar(eu: string, conversa: string, sim: boolean): Promise<Feito> {
  if (!(await minhaConversa(eu, conversa))) return erro(NAO_ACHEI, 404);
  await exec("UPDATE chat_participants SET muted_until = ? WHERE thread_id = ? AND user_id = ?", [sim ? "2999-01-01 00:00:00" : null, conversa, eu]);
  return { ok: true };
}

/** Só marca para mim: quem mandou nunca fica sabendo se foi lida. */
export async function marcarLida(eu: string, conversa: string, agora = new Date()): Promise<Feito> {
  const c = await minhaConversa(eu, conversa);
  if (!c) return erro(NAO_ACHEI, 404);
  if (Number(c.last_read_seq) < Number(c.last_seq)) await exec("UPDATE chat_participants SET last_read_seq = ?, last_read_at = ? WHERE thread_id = ? AND user_id = ?", [c.last_seq, sqlDate(agora), conversa, eu]);
  return { ok: true };
}
