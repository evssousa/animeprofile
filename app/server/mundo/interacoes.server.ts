// Interações entre bonecos (Buddypoke, docs/plano-quarto-otaku-social.md): enviar (com aviso no sino e missão), listar as
// recebidas, marcar como vistas e quem interagiu. Quem recebe é achado pelo @; o id de ninguém vai para a página.
import { exec, query, tx } from "~/server/db.server";
import { conferirEnvio, frase, interacaoPorId, type TipoInteracao } from "~/lib/mundo/interacoes";
import { diaBR, LIBERA_EM, NIVEIS_LACO, nivelEfetivo, nivelVisto, passoSequencia, podeUsar, pontosDaInteracao, progressoNoNivel, soEntreAmigos, situacaoSequencia, estrelasPara, marcoAtingido, type EstadoSequencia, type LacoVisto } from "~/lib/mundo/lacos";
import { notificar } from "~/server/notificacoes/notificacoes.server";
import { registrarEvento } from "~/server/missoes/progresso.server";
import type { Look } from "~/lib/mundo/avatar";
import { obterBonecoDoUsuario } from "./avatares.server";
import { pagarMarco, premiarLaco } from "./marcos.server";
import { parApto } from "../social/apto.server";
import { haBloqueio, semBloqueio } from "../social/bloqueio.server";
import { amizadeVale, contaPorUsername, exigeAmizade, recusaDeInteracao } from "../social/seguir.server";
import { relacaoEntre, type Relacao } from "~/lib/social/relacoes";
import { vestiveisDoLook } from "./editor-lugar.server";

const USERNAME = /^[A-Za-z0-9_.-]{1,40}$/;
const nomeDe = (display: string | null, username: string | null) => display?.trim() || username || "Alguém";

type Pessoa = { id: string; nome: string; username: string; retrato: string | null; status: string };

async function pessoaPorUsername(username: string): Promise<Pessoa | null> {
  if (!USERNAME.test(username)) return null;
  const [l] = await query<{ id: string; username: string; display_name: string | null; avatar_url: string | null; face_url: string | null; status: string }>(
    `SELECT u.id, pr.username, pr.display_name, pr.avatar_url, a.face_url, u.status
     FROM profiles pr JOIN users u ON u.id = pr.id LEFT JOIN avatars a ON a.user_id = u.id WHERE pr.username = ? LIMIT 1`,
    [username],
  );
  return l ? { id: l.id, nome: nomeDe(l.display_name, l.username), username: l.username, retrato: l.face_url ?? l.avatar_url ?? null, status: l.status } : null;
}

export type { LacoVisto };
export type RespostaInteracao = { ok: true; tipo: TipoInteracao; para: string; laco: LacoVisto; subiu: string | null; marco: { dias: number; ap: number } | null } | { ok: false; erro: string };

type LinhaLaco = { user_a: string; user_b: string; points: number; level: number; streak: number; streak_day: string | null; best_streak: number; last_a: string | null; last_b: string | null; stars: number };
const dia = (v: unknown): string | null => (v == null ? null : v instanceof Date ? v.toISOString().slice(0, 10) : String(v).slice(0, 10));
const par = (x: string, y: string): [string, string] => (x < y ? [x, y] : [y, x]);
const estadoDe = (l: LinhaLaco | undefined): EstadoSequencia => ({ seq: Number(l?.streak ?? 0), dia: dia(l?.streak_day), ultA: dia(l?.last_a), ultB: dia(l?.last_b), melhor: Number(l?.best_streak ?? 0) });

export function verLaco(l: LinhaLaco | undefined, euSouA: boolean, amigos: boolean, hoje = diaBR(new Date())): LacoVisto {
  const pontos = Number(l?.points ?? 0);
  const p = progressoNoNivel(pontos, nivelVisto(pontos, Number(l?.level ?? 0), amigos));
  const e = estadoDe(l);
  const s = situacaoSequencia(e, hoje, euSouA);
  return { nivel: p.nivel.n, nome: p.nivel.nome, pontos, proximo: p.proximo?.nome ?? null, falta: p.falta, fracao: p.fracao, sequencia: s.dias, estado: s.estado, faltaEu: s.faltaEu, faltaOutro: s.faltaOutro, melhor: e.melhor, estrelas: Number(l?.stars ?? 0), amigos };
}

async function lerLaco(x: string, y: string, conn?: Parameters<typeof query>[2]): Promise<LinhaLaco | undefined> {
  const [a, b] = par(x, y);
  const [l] = await query<LinhaLaco>("SELECT * FROM room_bonds WHERE user_a = ? AND user_b = ?", [a, b], conn);
  return l;
}

/** Manda uma interação de `deId` para o dono do @. */
export async function enviarInteracao(deId: string, paraUsername: string, tipo: string): Promise<RespostaInteracao> {
  const alvo = await pessoaPorUsername(paraUsername);
  if (!alvo || alvo.status !== "ativo") return { ok: false, erro: "Essa pessoa não pode receber interações agora." };
  const [eu] = await query<{ status: string; username: string | null; display_name: string | null }>(
    "SELECT u.status, pr.username, pr.display_name FROM users u LEFT JOIN profiles pr ON pr.id = u.id WHERE u.id = ?",
    [deId],
  );
  if (!eu || eu.status !== "ativo") return { ok: false, erro: "Sua conta não pode fazer isso agora." };
  if (!eu.username) return { ok: false, erro: "Escolha seu @ em Editar perfil para interagir." };
  const conta = await contaPorUsername(paraUsername);
  const recusa = conta && (await recusaDeInteracao(deId, conta));
  if (recusa) return { ok: false, erro: recusa };
  const [c] = await query<{ noDia: number | string | null; paraEla: number | string | null }>(
    "SELECT COUNT(*) AS noDia, SUM(to_user = ?) AS paraEla FROM room_interactions WHERE from_user = ? AND created_at >= NOW(3) - INTERVAL 1 DAY",
    [alvo.id, deId],
  );
  const erro = conferirEnvio({ tipo, deMim: deId, paraQuem: alvo.id, c: { noDia: Number(c?.noDia ?? 0), paraEla: Number(c?.paraEla ?? 0) } });
  if (erro) return { ok: false, erro };
  const antes = await lerLaco(deId, alvo.id);
  const amigos = await amizadeVale(deId, alvo.id);
  const nivelAntes = nivelVisto(Number(antes?.points ?? 0), Number(antes?.level ?? 0), amigos);
  if (!podeUsar(tipo as TipoInteracao, nivelAntes, amigos)) {
    if (!amigos && soEntreAmigos(tipo as TipoInteracao)) return { ok: false, erro: "Essa interação é só entre amigos: sigam um ao outro." };
    const precisa = NIVEIS_LACO[LIBERA_EM[tipo as TipoInteracao] ?? 0];
    return { ok: false, erro: `Essa interação libera quando o laço de vocês chegar a ${precisa.nome}.` };
  }
  // retribui: a pessoa me mandou algo nas últimas 24 h depois da minha última para ela
  const [r] = await query<{ dela: string | null; minha: string | null }>(
    `SELECT (SELECT MAX(created_at) FROM room_interactions WHERE from_user = ? AND to_user = ? AND created_at >= NOW(3) - INTERVAL 1 DAY) AS dela,
            (SELECT MAX(created_at) FROM room_interactions WHERE from_user = ? AND to_user = ?) AS minha`,
    [alvo.id, deId, deId, alvo.id],
  );
  const retribui = Boolean(r?.dela) && (!r?.minha || new Date(r.dela!) > new Date(r.minha));
  const meuNome = nomeDe(eu.display_name, eu.username);
  const [a, b] = par(deId, alvo.id);
  const hoje = diaBR(new Date());
  const depois = await tx(async (conn) => {
    await exec("INSERT INTO room_interactions (from_user, to_user, kind) VALUES (?, ?, ?)", [deId, alvo.id, tipo], conn);
    await notificar(conn, alvo.id, { type: `quarto_interacao:${tipo}`, message: frase(meuNome, tipo), link: "/quarto#interacoes", ator: deId });
    await exec("INSERT IGNORE INTO room_bonds (user_a, user_b) VALUES (?, ?)", [a, b], conn);
    const [l] = await query<LinhaLaco>("SELECT * FROM room_bonds WHERE user_a = ? AND user_b = ? FOR UPDATE", [a, b], conn);
    const pontos = Number(l.points) + pontosDaInteracao(retribui);
    const e = passoSequencia(estadoDe(l), deId === a ? "a" : "b", hoje);
    const nivel = Math.max(Number(l.level), nivelEfetivo(pontos, amigos));
    const estrelas = Math.max(Number(l.stars), estrelasPara(e.seq));
    const fechouHoje = e.dia === hoje && dia(l.streak_day) !== hoje; // esta interação fechou o dia dos dois
    await exec(
      "UPDATE room_bonds SET points = ?, level = ?, streak = ?, streak_day = ?, best_streak = ?, last_a = ?, last_b = ?, stars = ? WHERE user_a = ? AND user_b = ?",
      [pontos, nivel, e.seq, e.dia, e.melhor, e.ultA, e.ultB, estrelas, a, b],
      conn,
    );
    return { linha: { ...l, points: pontos, level: nivel, streak: e.seq, streak_day: e.dia, best_streak: e.melhor, last_a: e.ultA, last_b: e.ultB, stars: estrelas } as LinhaLaco, subiuDe: Number(l.level), subiuPara: nivel, seq: fechouHoje ? e.seq : 0, seqAntes: Number(l.streak) };
  });
  await registrarEvento(deId, "interagir_quarto", { ref: alvo.id });
  let subiu: string | null = null;
  let marco: { dias: number; ap: number } | null = null;
  const dias = depois.seq ? marcoAtingido(depois.seqAntes, depois.seq) : null;
  const subiuNivel = depois.subiuPara > depois.subiuDe;
  const apto = (dias !== null || subiuNivel) && (await parApto(deId, alvo.id));
  const falhou = (e: unknown) => console.error(`[quarto] prêmio de laço: ${String((e as Error)?.message ?? e).slice(0, 120)}`);
  if (depois.seq) {
    await registrarEvento(deId, "sequencia_laco", { valor: depois.seq });
    await registrarEvento(alvo.id, "sequencia_laco", { valor: depois.seq });
  }
  if (dias !== null) {
    marco = { dias, ap: 0 };
    // conta não apta: não gasta a chave, o marco ainda pode pagar numa sequência futura
    if (apto && amigos) {
      marco.ap = await pagarMarco(deId, alvo.id, dias, alvo.nome).catch((e) => (falhou(e), 0));
      await pagarMarco(alvo.id, deId, dias, meuNome).catch(falhou);
    }
  }
  if (subiuNivel) {
    // cada nível pulado paga o seu (normalmente é um só)
    for (let n = depois.subiuDe + 1; n <= depois.subiuPara; n++) {
      await premiarLaco(deId, alvo.id, n, alvo.nome, apto).catch(falhou);
      await premiarLaco(alvo.id, deId, n, meuNome, apto).catch(falhou);
    }
    subiu = NIVEIS_LACO[depois.subiuPara].nome;
  }
  return { ok: true, tipo: tipo as TipoInteracao, para: alvo.nome, laco: verLaco(depois.linha, deId === a, amigos, hoje), subiu, marco };
}

export type InteracaoRecebida = { id: number; tipo: TipoInteracao; de: { nome: string; username: string | null; retrato: string | null }; quando: string; nova: boolean };

/** As últimas interações recebidas (só as de tipos conhecidos). */
export async function interacoesRecebidas(userId: string, limite = 20): Promise<InteracaoRecebida[]> {
  const linhas = await query<{ id: number; kind: string; created_at: string; seen_at: string | null; username: string | null; display_name: string | null; avatar_url: string | null; face_url: string | null }>(
    `SELECT ri.id, ri.kind, ri.created_at, ri.seen_at, pr.username, pr.display_name, pr.avatar_url, a.face_url
     FROM room_interactions ri JOIN users u ON u.id = ri.from_user LEFT JOIN profiles pr ON pr.id = u.id LEFT JOIN avatars a ON a.user_id = u.id
     WHERE ri.to_user = ? AND u.status = 'ativo' AND ${semBloqueio("ri.from_user")} ORDER BY ri.id DESC LIMIT ${Math.max(1, Math.min(limite, 50))}`,
    [userId, userId, userId],
  );
  return linhas
    .filter((l) => interacaoPorId(l.kind))
    .map((l) => ({
      id: Number(l.id),
      tipo: l.kind as TipoInteracao,
      de: { nome: nomeDe(l.display_name, l.username), username: l.username, retrato: l.face_url ?? l.avatar_url ?? null },
      quando: new Date(l.created_at).toISOString(),
      nova: l.seen_at === null,
    }));
}

export async function contarNovas(userId: string): Promise<number> {
  const [r] = await query<{ n: number }>(`SELECT COUNT(*) AS n FROM room_interactions WHERE to_user = ? AND seen_at IS NULL AND ${semBloqueio("from_user")}`, [userId, userId, userId]);
  return Number(r?.n ?? 0);
}

export async function marcarVistas(userId: string): Promise<void> {
  await exec("UPDATE room_interactions SET seen_at = NOW(3) WHERE to_user = ? AND seen_at IS NULL", [userId]);
}

export type BonecoPublico = { nome: string; username: string; look: Look; vestiveis: Awaited<ReturnType<typeof vestiveisDoLook>> };

/** O boneco de um @ (o visual é público: aparece no quarto e no perfil). Null se a conta não está ativa. */
export async function bonecoPublico(username: string): Promise<BonecoPublico | null> {
  const p = await pessoaPorUsername(username);
  if (!p || p.status !== "ativo") return null;
  const b = await obterBonecoDoUsuario(p.id);
  return { nome: p.nome, username: p.username, look: b.look, vestiveis: await vestiveisDoLook(b.look) };
}

export type Amigo ={ nome: string; username: string; retrato: string | null; vezes: number };

/** Quem mais interagiu com a conta nos últimos 30 dias (nos dois sentidos), para "Seus amigos do quarto". */
export async function amigosDoQuarto(userId: string, limite = 8): Promise<Amigo[]> {
  const linhas = await query<{ outro: string; vezes: number | string; username: string | null; display_name: string | null; avatar_url: string | null; face_url: string | null }>(
    `SELECT x.outro, x.vezes, pr.username, pr.display_name, pr.avatar_url, a.face_url FROM (
       SELECT IF(from_user = ?, to_user, from_user) AS outro, COUNT(*) AS vezes FROM room_interactions
       WHERE (from_user = ? OR to_user = ?) AND created_at >= NOW(3) - INTERVAL 30 DAY GROUP BY outro
     ) x JOIN users u ON u.id = x.outro AND u.status = 'ativo' JOIN profiles pr ON pr.id = u.id LEFT JOIN avatars a ON a.user_id = u.id
     WHERE pr.username IS NOT NULL AND ${semBloqueio("x.outro")} ORDER BY x.vezes DESC LIMIT ${Math.max(1, Math.min(limite, 24))}`,
    [userId, userId, userId, userId, userId],
  );
  return linhas.map((l) => ({ nome: nomeDe(l.display_name, l.username), username: l.username!, retrato: l.face_url ?? l.avatar_url ?? null, vezes: Number(l.vezes) }));
}

/** O laço da conta com o dono de um @ (null se a pessoa não existe ou é a própria conta). */
export async function lacoCom(meuId: string, username: string): Promise<LacoVisto | null> {
  const p = await pessoaPorUsername(username);
  if (!p || p.id === meuId || (await haBloqueio(meuId, p.id))) return null;
  const l = await lerLaco(meuId, p.id);
  return verLaco(l, meuId < p.id, await amizadeVale(meuId, p.id));
}

export type MeuLaco = Amigo & { laco: LacoVisto; relacao: Relacao };

/** Os laços da conta: primeiro as sequências em risco, depois por pontos. */
export async function meusLacos(userId: string, limite = 12): Promise<MeuLaco[]> {
  const linhas = await query<LinhaLaco & { username: string | null; display_name: string | null; avatar_url: string | null; face_url: string | null; euSigo: number; meSegue: number }>(
    `SELECT rb.*, pr.username, pr.display_name, pr.avatar_url, a.face_url,
            EXISTS(SELECT 1 FROM user_follows x WHERE x.follower_id = ? AND x.following_id = u.id) AS euSigo,
            EXISTS(SELECT 1 FROM user_follows y WHERE y.follower_id = u.id AND y.following_id = ?) AS meSegue
     FROM room_bonds rb
     JOIN users u ON u.id = IF(rb.user_a = ?, rb.user_b, rb.user_a) AND u.status = 'ativo' AND ${semBloqueio("u.id")}
     JOIN profiles pr ON pr.id = u.id LEFT JOIN avatars a ON a.user_id = u.id
     WHERE (rb.user_a = ? OR rb.user_b = ?) AND pr.username IS NOT NULL
     ORDER BY rb.updated_at DESC LIMIT 60`,
    [userId, userId, userId, userId, userId, userId, userId],
  );
  const exige = await exigeAmizade();
  const hoje = diaBR(new Date());
  const ordem = { risco: 0, viva: 1, nenhuma: 2 } as const;
  return linhas
    .map((l) => {
      const relacao = relacaoEntre({ eu: userId, outro: l.user_a === userId ? l.user_b : l.user_a, euSigo: Boolean(Number(l.euSigo)), meSegue: Boolean(Number(l.meSegue)), euBloqueei: false, meBloqueou: false });
      return { nome: nomeDe(l.display_name, l.username), username: l.username!, retrato: l.face_url ?? l.avatar_url ?? null, vezes: Number(l.points), relacao, laco: verLaco(l, l.user_a === userId, !exige || relacao === "amigos", hoje) };
    })
    .sort((x, y) => ordem[x.laco.estado] - ordem[y.laco.estado] || y.laco.pontos - x.laco.pontos)
    .slice(0, Math.max(1, Math.min(limite, 24)));
}
