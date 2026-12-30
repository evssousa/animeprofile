// Ler as Mensagens: lista, conversa por página, novidades desde uma revisão e a contagem do topo.
import { NAO_DA_AGORA, privacidadeDe, quemPode, REGRAS_MENSAGENS, type Comeco, type Conversa, type ItemLista, type Mensagem, type PessoaBusca, type Pessoa, rotuloAnexo, type Anexo } from "~/lib/mensagens";
import { filtrarVisual, type Recurso } from "~/lib/loja/recursos";
import { visuaisDe } from "../loja/visual.server";
import { carregarAnexos, type LinhaComAnexo } from "./anexos.server";
import { lerAbertura } from "../auth/abertura.server";
import { iso, query } from "../db.server";
import { haBloqueio, semBloqueio } from "../social/bloqueio.server";
import { contaDisponivel, lerOutro, minhaConversa, outroDe, pessoaDe, publicoDeTeste, situacaoDe, type MinhaConversa } from "./comum.server";

type LinhaLista = {
  id: string; status: string; requested_by: string | null; last_seq: number; last_read_seq: number; muted_until: string | null; em: string;
  content: string | null; attach_type: string | null; gif_url: string | null; outro: string | null; deleted_at: string | null; sender_id: string | null; username: string | null; display_name: string | null; avatar_url: string | null;
};

/** Moldura, cor e emblemas de quem aparece, só dos recursos abertos para quem vê. Sem eles, nada muda. */
async function vestir(pares: { pessoa: Pessoa; id: string | null }[], abertos?: ReadonlySet<Recurso>) {
  if (!abertos?.size) return;
  const ids = pares.map((p) => p.id).filter((i): i is string => Boolean(i));
  const visuais = await visuaisDe(ids).catch(() => null);
  if (visuais) for (const p of pares) if (p.id && visuais[p.id]) p.pessoa.visual = filtrarVisual(visuais[p.id]!, abertos);
}

/** As conversas e, à parte, os pedidos que esperam resposta. Quem eu bloqueei some (volta ao desbloquear). */
export async function listar(eu: string, abertos?: ReadonlySet<Recurso>): Promise<{ conversas: ItemLista[]; pedidos: ItemLista[] }> {
  const linhas = await query<LinhaLista>(
    `SELECT t.id, t.status, t.requested_by, t.last_seq, p.last_read_seq, p.muted_until, t.last_message_at AS em,
       m.content, m.attach_type, m.gif_url, o.user_id AS outro, m.deleted_at, m.sender_id, pr.username, pr.display_name, pr.avatar_url
     FROM chat_participants p
     JOIN chat_threads t ON t.id = p.thread_id AND t.is_group = 0 AND t.last_seq > p.cleared_seq
     LEFT JOIN chat_messages m ON m.thread_id = t.id AND m.seq = t.last_seq
     LEFT JOIN chat_participants o ON o.thread_id = t.id AND o.user_id <> p.user_id
     LEFT JOIN profiles pr ON pr.id = o.user_id
     WHERE p.user_id = ? AND (t.status <> 'recusada' OR t.requested_by = p.user_id)
       AND (o.user_id IS NULL OR NOT EXISTS (SELECT 1 FROM user_blocks b WHERE b.blocker_id = p.user_id AND b.blocked_id = o.user_id))
     ORDER BY t.last_message_at DESC, t.id DESC LIMIT 200`,
    [eu],
  );
  const itens = linhas.map((l): ItemLista => ({
    id: l.id,
    pessoa: pessoaDe(l),
    situacao: situacaoDe(l, eu),
    trecho: l.deleted_at ? "Mensagem apagada" : (l.content || rotuloAnexo(l.attach_type, l.gif_url)).replace(/\s+/g, " ").slice(0, 90),
    minha: l.sender_id === eu,
    em: iso(l.em)!,
    novas: Math.max(0, Number(l.last_seq) - Number(l.last_read_seq)),
    silenciada: Boolean(l.muted_until),
  }));
  await vestir(itens.map((i, n) => ({ pessoa: i.pessoa, id: linhas[n]!.outro })), abertos);
  return { conversas: itens.filter((i) => i.situacao !== "recebido"), pedidos: itens.filter((i) => i.situacao === "recebido") };
}

/** O número do ícone no topo: conversas com novidade (fora as silenciadas) mais pedidos esperando. */
export async function contarMensagens(eu: string): Promise<number> {
  const [r] = await query<{ n: number }>(
    `SELECT COUNT(*) n FROM chat_participants p
     JOIN chat_threads t ON t.id = p.thread_id AND t.is_group = 0 AND t.last_seq > p.cleared_seq
     LEFT JOIN chat_participants o ON o.thread_id = t.id AND o.user_id <> p.user_id
     WHERE p.user_id = ? AND t.status <> 'recusada' AND (o.user_id IS NULL OR ${semBloqueio("o.user_id")})
       AND ((t.status = 'pedido' AND t.requested_by <> p.user_id) OR (t.status = 'aceita' AND t.last_seq > p.last_read_seq AND p.muted_until IS NULL))`,
    [eu, eu, eu],
  );
  return Number(r?.n ?? 0);
}

type LinhaMsg = LinhaComAnexo & {
  seq: number; sender_id: string; content: string | null; created_at: string; client_id: string | null; r_anexo: string | null; r_gif: string | null;
  r_id: string | null; r_sender: string | null; r_content: string | null; r_deleted: string | null; r_seq: number | null;
};
const COLUNAS = `m.id, m.attach_type, m.attach_id, m.gif_url, m.gif_preview_url, r.attach_type AS r_anexo, r.gif_url AS r_gif, m.seq, m.sender_id, m.content, m.deleted_at, m.created_at, m.client_id,
  r.id AS r_id, r.sender_id AS r_sender, r.content AS r_content, r.deleted_at AS r_deleted, r.seq AS r_seq
  FROM chat_messages m LEFT JOIN chat_messages r ON r.id = m.reply_to_id AND r.thread_id = m.thread_id`;

const paraMensagem = (eu: string, limpo: number, anexos: Map<string, Anexo>) => (l: LinhaMsg): Mensagem => ({
  anexo: anexos.get(l.id) ?? null,
  id: l.id,
  seq: Number(l.seq),
  minha: l.sender_id === eu,
  texto: l.deleted_at ? null : l.content,
  apagada: Boolean(l.deleted_at),
  em: iso(l.created_at)!,
  envio: l.sender_id === eu ? l.client_id : null,
  // Citação de algo que eu apaguei da minha vista não volta por aqui.
  resposta: l.r_id && Number(l.r_seq) > limpo && !l.deleted_at ? { id: l.r_id, minha: l.r_sender === eu, texto: l.r_deleted ? null : (l.r_content || rotuloAnexo(l.r_anexo, l.r_gif)).slice(0, 120) } : null,
});

async function cabecalho(eu: string, c: MinhaConversa, abertos?: ReadonlySet<Recurso>): Promise<Omit<Conversa, "mensagens" | "temAntes">> {
  const id = await outroDe(eu, c.id);
  const o = id ? await lerOutro(id) : undefined;
  const situacao = situacaoDe(c, eu);
  const publico = await publicoDeTeste();
  const podeEscrever = situacao === "aceita" && Boolean(c.pair_key) && contaDisponivel(o) && !(await haBloqueio(eu, o.id)) && (!publico || (publico.has(eu) && publico.has(o.id)));
  const [meuBloqueio] = id ? await query("SELECT 1 AS x FROM user_blocks WHERE blocker_id = ? AND blocked_id = ?", [eu, id]) : [];
  const pessoa = pessoaDe(o);
  await vestir([{ pessoa, id: o ? o.id : null }], abertos);
  return { id: c.id, pessoa, situacao, podeEscrever, bloqueada: Boolean(meuBloqueio), silenciada: Boolean(c.muted_until), rev: Number(c.rev) };
}

/** Uma página da conversa (as 40 mais novas, ou as 40 antes de `antes`). null: não existe ou não é minha. */
export async function lerConversa(eu: string, id: string, antes?: number, abertos?: ReadonlySet<Recurso>): Promise<Conversa | null> {
  const c = await minhaConversa(eu, id);
  if (!c || (c.status === "recusada" && c.requested_by !== eu)) return null;
  const linhas = await query<LinhaMsg>(
    `SELECT ${COLUNAS} WHERE m.thread_id = ? AND m.seq > ?${antes ? " AND m.seq < ?" : ""} ORDER BY m.seq DESC LIMIT ${REGRAS_MENSAGENS.porPagina + 1}`,
    antes ? [id, c.cleared_seq, antes] : [id, c.cleared_seq],
  );
  const temAntes = linhas.length > REGRAS_MENSAGENS.porPagina;
  const pagina = linhas.slice(0, REGRAS_MENSAGENS.porPagina).reverse();
  return { ...(await cabecalho(eu, c, abertos)), mensagens: pagina.map(paraMensagem(eu, Number(c.cleared_seq), await carregarAnexos(pagina))), temAntes };
}

/** Consulta periódica: sem nada novo custa uma leitura só. */
export async function novidades(eu: string, id: string, desde: number, abertos?: ReadonlySet<Recurso>): Promise<{ rev: number } | (Omit<Conversa, "temAntes">) | null> {
  const c = await minhaConversa(eu, id);
  if (!c || (c.status === "recusada" && c.requested_by !== eu)) return null;
  if (Number(c.rev) <= desde) return { rev: Number(c.rev) };
  const linhas = await query<LinhaMsg>(`SELECT ${COLUNAS} WHERE m.thread_id = ? AND m.rev > ? AND m.seq > ? ORDER BY m.seq LIMIT 200`, [id, desde, c.cleared_seq]);
  return { ...(await cabecalho(eu, c, abertos)), mensagens: linhas.map(paraMensagem(eu, Number(c.cleared_seq), await carregarAnexos(linhas))) };
}

/** A foto do boneco de uma conta (cenas de conversa vazia). */
export async function bonecoDe(userId: string): Promise<string | null> {
  const [r] = await query<{ body_url: string | null }>("SELECT body_url FROM avatars WHERE user_id = ?", [userId]);
  return r?.body_url ?? null;
}

/** /mensagens/com/:username: a conversa que já existe, ou o que dá para fazer. null: a pessoa não existe (ou sou eu). */
export async function comecar(eu: string, username: string): Promise<Comeco | null> {
  const [alvo] = await query<{ id: string }>("SELECT id FROM profiles WHERE username = ?", [username.toLowerCase()]);
  if (!alvo || alvo.id === eu) return null;
  const [fio] = await query<{ id: string }>("SELECT id FROM chat_threads WHERE pair_key = ?", [[eu, alvo.id].sort().join(":")]);
  if (fio) {
    const c = await minhaConversa(eu, fio.id);
    // Conversa aceita ou pedido meu continuam valendo mesmo depois de "Apagar conversa"; pedido recebido, só se ainda está à vista.
    if (c && (c.status === "aceita" || c.requested_by === eu || (c.status === "pedido" && c.last_seq > c.cleared_seq))) return { conversa: fio.id };
  }
  const o = await lerOutro(alvo.id);
  if (!contaDisponivel(o)) return null;
  const pessoa = pessoaDe(o);
  const [laco] = await query<{ sigo: number; segue: number }>(
    `SELECT EXISTS(SELECT 1 FROM user_follows WHERE follower_id = ? AND following_id = ?) AS sigo,
       EXISTS(SELECT 1 FROM user_follows WHERE follower_id = ? AND following_id = ?) AS segue`,
    [eu, o.id, o.id, eu],
  );
  const publico = await publicoDeTeste();
  const boneco = await bonecoDe(o.id);
  if (await haBloqueio(eu, o.id)) return { pessoa, boneco, pode: "nao", motivo: NAO_DA_AGORA, seguir: false };
  if (publico && !(publico.has(eu) && publico.has(o.id))) return { pessoa, boneco, pode: "nao", motivo: `${pessoa.nome} ainda não tem as Mensagens.`, seguir: false };
  const privacidade = privacidadeDe(o.dm_privacy);
  const pode = quemPode(privacidade, { euSigo: Boolean(Number(laco.sigo)), meSegue: Boolean(Number(laco.segue)) });
  const motivo = pode !== "nao" ? null : privacidade === "none" ? `${pessoa.nome} não está recebendo conversas novas.` : `${pessoa.nome} só recebe mensagens de amigos. Sigam um ao outro para conversar.`;
  return { pessoa, boneco, pode, motivo, seguir: pode === "nao" && privacidade !== "none" };
}

const curinga = (q: string) => q.replace(/[%_\\]/g, (c) => `\\${c}`);

/** "Nova mensagem": os amigos (com conversa recente primeiro) e, ao digitar 2 letras ou mais, outras pessoas. */
export async function pessoasPara(eu: string, qBruto: string): Promise<PessoaBusca[]> {
  const q = qBruto.trim().replace(/^@/, "").replace(/\s+/g, " ").slice(0, 60);
  const publico = await publicoDeTeste();
  if (publico && !publico.has(eu)) return [];
  const soLiberadas = (await lerAbertura()) === "lista" ? "AND u.released_at IS NOT NULL" : "";
  const filtro = q ? "AND (p.username LIKE ? OR p.display_name LIKE ?)" : "";
  const comQ = q ? [`${curinga(q)}%`, `%${curinga(q)}%`] : [];
  const soTeste = publico ? `AND u.id IN (${[...publico].map(() => "?").join(",")})` : "";
  const base = `SELECT u.id, p.username, p.display_name, p.avatar_url FROM profiles p JOIN users u ON u.id = p.id
    WHERE p.username IS NOT NULL AND u.status = 'ativo' AND u.deletion_requested_at IS NULL AND u.id <> ? AND ${semBloqueio("u.id")} ${soLiberadas} ${filtro} ${soTeste}`;
  const params = [eu, eu, eu, ...comQ, ...(publico ?? [])];
  const amigo = "EXISTS(SELECT 1 FROM user_follows a WHERE a.follower_id = ? AND a.following_id = u.id) AND EXISTS(SELECT 1 FROM user_follows b WHERE b.follower_id = u.id AND b.following_id = ?)";
  type Linha = { id: string; username: string; display_name: string | null; avatar_url: string | null };
  const amigos = await query<Linha>(`${base} AND ${amigo} ORDER BY p.username LIMIT 500`, [...params, eu, eu]);
  const outros = q.length >= 2 ? await query<Linha>(`${base} AND NOT (${amigo}) ORDER BY (p.username = ?) DESC, p.username LIMIT 10`, [...params, eu, eu, q]) : [];
  const recentes = await query<{ id: string; em: string }>(
    `SELECT o.user_id AS id, t.last_message_at AS em FROM chat_participants p
     JOIN chat_threads t ON t.id = p.thread_id AND t.is_group = 0 AND t.last_seq > p.cleared_seq
     JOIN chat_participants o ON o.thread_id = t.id AND o.user_id <> p.user_id WHERE p.user_id = ?`,
    [eu],
  );
  const quando = new Map(recentes.map((r) => [r.id, Date.parse(iso(r.em)!)]));
  amigos.sort((a, b) => (quando.get(b.id) ?? 0) - (quando.get(a.id) ?? 0));
  const linha = (eAmigo: boolean) => (l: Linha): PessoaBusca => ({ ...pessoaDe(l), amigo: eAmigo });
  return [...amigos.map(linha(true)), ...outros.map(linha(false))];
}
