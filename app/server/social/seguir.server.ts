// Seguir, deixar de seguir, remover seguidor, a relação entre duas contas e as listas (docs/plano-quarto-amizades-retorno.md).
// Seguir é um clique, sem aceite; seguir de volta vira amizade. Quem é a outra pessoa vem sempre do @.
import { filtrarVisual, type Recurso } from "~/lib/loja/recursos";
import { podeInteragir, relacaoEntre, type Privacidade, type Relacao } from "~/lib/social/relacoes";
import { exec, query, tx } from "../db.server";
import { lerConfig } from "../economia/config.server";
import { visuaisDe, type VisualConta } from "../loja/visual.server";
import { abertoParaConta, eventoAbertoParaTodos } from "../missoes/catalogo.server";
import { soltarLaco } from "../mundo/marcos.server";
import { registrarEvento } from "../missoes/progresso.server";
import { notificar } from "../notificacoes/notificacoes.server";
import { parApto } from "./apto.server";
import { semBloqueio } from "./bloqueio.server";

const USERNAME = /^[A-Za-z0-9_.-]{1,40}$/;
export const POR_PAGINA = 30;
const nomeDe = (display: string | null, username: string) => display?.trim() || username;

export type Alvo = { id: string; username: string; nome: string; ativo: boolean; privacidade: Privacidade };

export async function contaPorUsername(username: string): Promise<Alvo | null> {
  if (!USERNAME.test(username)) return null;
  const [l] = await query<{ id: string; username: string; display_name: string | null; status: string; interact_privacy: Privacidade }>(
    "SELECT u.id, p.username, p.display_name, p.interact_privacy, u.status FROM profiles p JOIN users u ON u.id = p.id WHERE p.username = ? LIMIT 1",
    [username],
  );
  return l ? { id: l.id, username: l.username, nome: nomeDe(l.display_name, l.username), ativo: l.status === "ativo", privacidade: l.interact_privacy } : null;
}

type Flags = { euSigo: boolean; meSegue: boolean; euBloqueei: boolean; meBloqueou: boolean };

async function flags(euId: string, outroId: string): Promise<Flags> {
  const [r] = await query<Record<keyof Flags, number>>(
    `SELECT EXISTS(SELECT 1 FROM user_follows WHERE follower_id = ? AND following_id = ?) AS euSigo,
            EXISTS(SELECT 1 FROM user_follows WHERE follower_id = ? AND following_id = ?) AS meSegue,
            EXISTS(SELECT 1 FROM user_blocks WHERE blocker_id = ? AND blocked_id = ?) AS euBloqueei,
            EXISTS(SELECT 1 FROM user_blocks WHERE blocker_id = ? AND blocked_id = ?) AS meBloqueou`,
    [euId, outroId, outroId, euId, euId, outroId, outroId, euId],
  );
  return { euSigo: Boolean(Number(r.euSigo)), meSegue: Boolean(Number(r.meSegue)), euBloqueei: Boolean(Number(r.euBloqueei)), meBloqueou: Boolean(Number(r.meBloqueou)) };
}

/** A relação de `euId` com `outroId`. */
export async function relacaoCom(euId: string, outroId: string): Promise<Relacao> {
  return relacaoEntre({ eu: euId, outro: outroId, ...(await flags(euId, outroId)) });
}

/** A amizade é exigida nos laços? Só com "Seguir e amigos" aberto para todos: antes disso ninguém teria como virar amigo. */
export const exigeAmizade = () => eventoAbertoParaTodos("amigos");

/** Para os laços, a dupla conta como amiga? */
export async function amizadeVale(a: string, b: string): Promise<boolean> {
  return !(await exigeAmizade()) || (await relacaoCom(a, b)) === "amigos";
}

/** A privacidade de quem recebe deixa `deId` interagir? Devolve o motivo da recusa (null = pode). Bloqueio responde genérico. */
export async function recusaDeInteracao(deId: string, para: { id: string; privacidade: Privacidade }): Promise<string | null> {
  const relacao = await relacaoCom(deId, para.id);
  if (relacao === "bloqueado") return "Essa pessoa não pode receber interações agora.";
  if (podeInteragir(relacao, para.privacidade)) return null;
  return para.privacidade === "amigos" ? "Essa pessoa só recebe interações de amigos." : "Essa pessoa só recebe interações de quem ela segue.";
}

export type EstadoRelacao = {
  relacao: Relacao;
  /** Quem bloqueou, quando a relação é "bloqueado". */
  bloqueio: "eu" | "outro" | null;
  meSegue: boolean;
  /** Pessoas que eu sigo e que seguem o alvo. */
  emComum: { total: number; nomes: { nome: string; retrato: string | null }[] };
  seguidores: number;
  seguindo: number;
};

/** Contagens como no perfil: só contas ativas e com @. */
export async function contagens(userId: string): Promise<{ seguidores: number; seguindo: number }> {
  const conta = (col: string, outra: string) =>
    `(SELECT COUNT(*) FROM user_follows f JOIN users u ON u.id = f.${outra} AND u.status = 'ativo' JOIN profiles p ON p.id = u.id AND p.username IS NOT NULL WHERE f.${col} = ?)`;
  const [r] = await query<{ seguidores: number; seguindo: number }>(
    `SELECT ${conta("following_id", "follower_id")} AS seguidores, ${conta("follower_id", "following_id")} AS seguindo`,
    [userId, userId],
  );
  return { seguidores: Number(r?.seguidores ?? 0), seguindo: Number(r?.seguindo ?? 0) };
}

export async function estadoDaRelacao(euId: string, alvo: { id: string }): Promise<EstadoRelacao> {
  const f = await flags(euId, alvo.id);
  const relacao = relacaoEntre({ eu: euId, outro: alvo.id, ...f });
  let emComum: EstadoRelacao["emComum"] = { total: 0, nomes: [] };
  if (relacao !== "eu" && relacao !== "bloqueado") {
    const linhas = await query<{ username: string; display_name: string | null; avatar_url: string | null; face_url: string | null; total: number }>(
      `SELECT p.username, p.display_name, p.avatar_url, a.face_url, COUNT(*) OVER () AS total
       FROM user_follows meu JOIN user_follows dele ON dele.follower_id = meu.following_id AND dele.following_id = ?
       JOIN users u ON u.id = meu.following_id AND u.status = 'ativo' JOIN profiles p ON p.id = u.id AND p.username IS NOT NULL
       LEFT JOIN avatars a ON a.user_id = u.id WHERE meu.follower_id = ? ORDER BY dele.created_at DESC LIMIT 3`,
      [alvo.id, euId],
    );
    emComum = { total: Number(linhas[0]?.total ?? 0), nomes: linhas.map((l) => ({ nome: nomeDe(l.display_name, l.username), retrato: l.avatar_url ?? l.face_url ?? null })) };
  }
  return { relacao, bloqueio: f.euBloqueei ? "eu" : f.meBloqueou ? "outro" : null, meSegue: f.meSegue, emComum, ...(await contagens(alvo.id)) };
}

export type RespostaSeguir = { ok: true; virouAmigo: boolean } | { ok: false; erro: string };

/** Uma notificação por par e tipo a cada 30 dias, para seguir e deixar de seguir em sequência não virar spam. */
async function avisar(userId: string, ator: string, type: string, message: string, link: string) {
  if (!(await abertoParaConta(userId, "amigos"))) return;
  const [ja] = await query("SELECT 1 AS x FROM notifications WHERE user_id = ? AND type = ? AND created_at >= UTC_TIMESTAMP(3) - INTERVAL 30 DAY LIMIT 1", [userId, type]);
  if (!ja) await tx((conn) => notificar(conn, userId, { type, message, link, ator }));
}

export async function seguir(euId: string, username: string): Promise<RespostaSeguir> {
  const alvo = await contaPorUsername(username);
  if (!alvo || !alvo.ativo) return { ok: false, erro: "Não encontramos essa pessoa." };
  if (alvo.id === euId) return { ok: false, erro: "Esse é o seu perfil." };
  const [eu] = await query<{ status: string; username: string | null; display_name: string | null }>(
    "SELECT u.status, p.username, p.display_name FROM users u LEFT JOIN profiles p ON p.id = u.id WHERE u.id = ?",
    [euId],
  );
  if (!eu || eu.status !== "ativo") return { ok: false, erro: "Sua conta não pode fazer isso agora." };
  if (!eu.username) return { ok: false, erro: "Escolha seu @ em Editar perfil para seguir." };
  const f = await flags(euId, alvo.id);
  if (f.euBloqueei) return { ok: false, erro: "Desbloqueie essa pessoa antes de seguir." };
  if (f.meBloqueou) return { ok: false, erro: "Não dá para seguir essa pessoa." };
  if (f.euSigo) return { ok: true, virouAmigo: false };
  const limite = (await lerConfig())["social.seguir_limite_dia"];
  const [{ n }] = await query<{ n: number }>("SELECT COUNT(*) AS n FROM user_follows WHERE follower_id = ? AND created_at >= NOW(3) - INTERVAL 1 DAY", [euId]);
  if (Number(n) >= limite) return { ok: false, erro: "Você já seguiu muita gente hoje. Tente amanhã." };
  const { affected } = await exec("INSERT IGNORE INTO user_follows (follower_id, following_id) VALUES (?, ?)", [euId, alvo.id]);
  if (!affected) return { ok: true, virouAmigo: false };
  const meuNome = nomeDe(eu.display_name, eu.username);
  if (!f.meSegue) {
    await avisar(alvo.id, euId, `seguiu:${euId}`, `${meuNome} começou a te seguir. Siga de volta para virarem amigos.`, `/u/${eu.username}`);
    return { ok: true, virouAmigo: false };
  }
  await avisar(alvo.id, euId, `amigos:${euId}`, `Você e ${meuNome} agora são amigos!`, `/u/${eu.username}`);
  await avisar(euId, alvo.id, `amigos:${alvo.id}`, `Você e ${alvo.nome} agora são amigos!`, `/u/${alvo.username}`);
  const apto = await parApto(euId, alvo.id);
  await soltarLaco({ id: euId, nome: meuNome }, { id: alvo.id, nome: alvo.nome }, apto).catch((e) =>
    console.error(`[amigos] laço: ${String((e as Error)?.message ?? e).slice(0, 120)}`),
  );
  if (apto) {
    await registrarEvento(euId, "fazer_amigo", { ref: alvo.id });
    await registrarEvento(alvo.id, "fazer_amigo", { ref: euId });
  }
  return { ok: true, virouAmigo: true };
}

export async function deixarDeSeguir(euId: string, outroId: string): Promise<void> {
  await exec("DELETE FROM user_follows WHERE follower_id = ? AND following_id = ?", [euId, outroId]);
}

/** Tira alguém da lista de quem me segue, em silêncio. */
export async function removerSeguidor(euId: string, outroId: string): Promise<void> {
  await exec("DELETE FROM user_follows WHERE follower_id = ? AND following_id = ?", [outroId, euId]);
}

export const ABAS_LISTA = ["seguidores", "seguindo", "amigos"] as const;
export type AbaLista = (typeof ABAS_LISTA)[number];
export type PessoaListada = { nome: string; username: string; /** Foto de perfil; sem ela, o rosto do boneco. */ retrato: string | null; visual: VisualConta | null; relacao: Relacao };

/** Lista de um perfil, vista por `vejoId`, com moldura, cor e emblemas dos recursos `abertos` para quem vê. Quem tem bloqueio comigo não aparece; se o dono me bloqueou, vem vazia. */
export async function listar(vejoId: string, dono: { id: string }, aba: AbaLista, pagina: number, abertos?: ReadonlySet<Recurso>): Promise<{ pessoas: PessoaListada[]; mais: boolean }> {
  if (vejoId !== dono.id && (await flags(vejoId, dono.id)).meBloqueou) return { pessoas: [], mais: false };
  const [outro, meu] = aba === "seguindo" ? ["following_id", "follower_id"] : ["follower_id", "following_id"];
  const mutuo = aba === "amigos" ? "AND EXISTS (SELECT 1 FROM user_follows v WHERE v.follower_id = f.following_id AND v.following_id = f.follower_id)" : "";
  const de = Math.max(0, Math.min(1000, Math.trunc(pagina) || 0)) * POR_PAGINA;
  const linhas = await query<{ id: string; username: string; display_name: string | null; avatar_url: string | null; face_url: string | null; euSigo: number; meSegue: number }>(
    `SELECT u.id, p.username, p.display_name, p.avatar_url, a.face_url,
            EXISTS(SELECT 1 FROM user_follows x WHERE x.follower_id = ? AND x.following_id = u.id) AS euSigo,
            EXISTS(SELECT 1 FROM user_follows y WHERE y.follower_id = u.id AND y.following_id = ?) AS meSegue
     FROM user_follows f JOIN users u ON u.id = f.${outro} AND u.status = 'ativo' JOIN profiles p ON p.id = u.id AND p.username IS NOT NULL
     LEFT JOIN avatars a ON a.user_id = u.id
     WHERE f.${meu} = ? ${mutuo} AND ${semBloqueio("u.id")}
     ORDER BY f.created_at DESC, u.id LIMIT ${POR_PAGINA + 1} OFFSET ${de}`,
    [vejoId, vejoId, dono.id, vejoId, vejoId],
  );
  const visuais: Record<string, VisualConta | undefined> = abertos?.size ? await visuaisDe(linhas.slice(0, POR_PAGINA).map((l) => l.id)).catch(() => ({})) : {};
  return {
    mais: linhas.length > POR_PAGINA,
    pessoas: linhas.slice(0, POR_PAGINA).map((l) => ({
      nome: nomeDe(l.display_name, l.username),
      username: l.username,
      retrato: l.avatar_url ?? l.face_url ?? null,
      visual: visuais[l.id] ? filtrarVisual(visuais[l.id]!, abertos!) : null,
      relacao: relacaoEntre({ eu: vejoId, outro: l.id, euSigo: Boolean(Number(l.euSigo)), meSegue: Boolean(Number(l.meSegue)), euBloqueei: false, meBloqueou: false }),
    })),
  };
}
