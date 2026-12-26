// O que a sequência a dois paga (docs/plano-quarto-amizades-retorno.md, fatia 1): o teto social da semana, os marcos de
// 3, 7, 14 e 30 dias (uma vez na vida por dupla) e o aviso das 19h para quem está para perder uma sequência.
import type { PoolConnection } from "mysql2/promise";
import { inicioSemana } from "~/lib/economia/regras";
import { diaAnterior, diaBR, NIVEIS_LACO, nivelDoLaco } from "~/lib/mundo/lacos";
import { registrarEvento } from "../missoes/progresso.server";
import { abertoParaConta } from "../missoes/catalogo.server";
import { exec, query, tx } from "../db.server";
import { operacao } from "../economia/carteira.server";
import { notificar } from "../notificacoes/notificacoes.server";

/** Quanto de AP social (níveis de laço, marcos e o que vier) a conta ainda pode ganhar nesta semana. */
export async function apSocialRestante(userId: string, teto: number, conn?: PoolConnection): Promise<number> {
  const [g] = await query<{ s: number | string | null }>(
    "SELECT SUM(delta) AS s FROM wallet_ledger WHERE user_id = ? AND source IN ('laco', 'laco_marco', 'laco_bau') AND created_at >= ?",
    [userId, `${inicioSemana(new Date())} 00:00:00`],
    conn,
  );
  return Math.max(0, teto - Number(g?.s ?? 0));
}

/** Prêmio de nível de laço para uma pessoa (uma vez por dupla e nível; dentro do teto social da semana e só entre contas aptas). */
export async function premiarLaco(userId: string, outroId: string, nivel: number, outroNome: string, apto: boolean) {
  const n = NIVEIS_LACO[nivel];
  if (!n) return;
  await operacao(userId, "laco", `laco:${userId}:${outroId}:${nivel}`, async (ctx) => {
    const ap = apto ? Math.min(n.premio, await apSocialRestante(userId, ctx.cfg["social.teto_semana_ap"], ctx.conn)) : 0;
    if (ap > 0) await ctx.creditar("ap", ap, "laco");
    await ctx.notificar(`quarto_laco:${n.id}`, `Seu laço com ${outroNome} subiu para ${n.nome}${ap ? ` (+${ap} AP)` : ""}`, "/quarto#lacos", outroId);
    return { ap };
  });
  await registrarEvento(userId, "subir_laco", { ref: `${outroId}:${nivel}` });
}

type Lado = { id: string; nome: string };

/** A dupla virou amiga: o laço salta para o nível dos pontos guardados e paga cada nível pulado aos dois. */
export async function soltarLaco(x: Lado, y: Lado, apto: boolean): Promise<void> {
  const par = x.id < y.id ? [x.id, y.id] : [y.id, x.id];
  const pulo = await tx(async (conn) => {
    const [l] = await query<{ points: number; level: number }>("SELECT points, level FROM room_bonds WHERE user_a = ? AND user_b = ? FOR UPDATE", par, conn);
    if (!l) return null;
    const de = Number(l.level);
    const para = nivelDoLaco(Number(l.points)).n;
    if (para <= de) return null;
    await exec("UPDATE room_bonds SET level = ? WHERE user_a = ? AND user_b = ?", [para, ...par], conn);
    return { de, para };
  });
  if (!pulo) return;
  for (let n = pulo.de + 1; n <= pulo.para; n++) {
    await premiarLaco(x.id, y.id, n, y.nome, apto);
    await premiarLaco(y.id, x.id, n, x.nome, apto);
  }
}

/** Paga o marco a uma pessoa da dupla. Devolve o AP que entrou agora (0 se o teto estourou ou o marco já tinha saído). */
export async function pagarMarco(userId: string, outroId: string, dias: number, outroNome: string): Promise<number> {
  const r = await operacao(userId, "laco_marco", `laco_marco:${userId}:${outroId}:${dias}`, async (ctx) => {
    const ap = Math.min(ctx.cfg[`social.marco_${dias}`] ?? 0, await apSocialRestante(userId, ctx.cfg["social.teto_semana_ap"], ctx.conn));
    if (ap > 0) await ctx.creditar("ap", ap, "laco_marco");
    await ctx.notificar(`quarto_marco:${dias}`, `${dias} dias seguidos com ${outroNome}!${ap ? ` +${ap} AP` : ""}`, "/quarto#lacos", outroId);
    return { ap };
  });
  return r.repetido ? 0 : r.resultado.ap;
}

type EmRisco = { user_a: string; user_b: string; streak: number; last_a: string | null; last_b: string | null; nome_a: string; nome_b: string };

const soDia = (v: unknown) => (v == null ? null : v instanceof Date ? v.toISOString().slice(0, 10) : String(v).slice(0, 10));
const juntar = (nomes: string[]) => (nomes.length < 2 ? nomes[0] : `${nomes.slice(0, -1).join(", ")} e ${nomes[nomes.length - 1]}`);

/** Quem ainda não veio hoje e tem sequência (`minimo`+ dias) que acaba à meia-noite: por pessoa, a maior primeiro. */
export async function sequenciasEmRisco(agora: Date, minimo: number): Promise<Map<string, { nome: string; dias: number }[]>> {
  const hoje = diaBR(agora);
  const linhas = await query<EmRisco>(
    `SELECT rb.user_a, rb.user_b, rb.streak, rb.last_a, rb.last_b,
            COALESCE(NULLIF(TRIM(pa.display_name), ''), pa.username) AS nome_a, COALESCE(NULLIF(TRIM(pb.display_name), ''), pb.username) AS nome_b
     FROM room_bonds rb
     JOIN users ua ON ua.id = rb.user_a AND ua.status = 'ativo' JOIN users ub ON ub.id = rb.user_b AND ub.status = 'ativo'
     JOIN profiles pa ON pa.id = rb.user_a JOIN profiles pb ON pb.id = rb.user_b
     WHERE rb.streak_day = ? AND rb.streak >= ?
       AND NOT EXISTS (SELECT 1 FROM user_blocks ub WHERE (ub.blocker_id = rb.user_a AND ub.blocked_id = rb.user_b) OR (ub.blocker_id = rb.user_b AND ub.blocked_id = rb.user_a))
     ORDER BY rb.streak DESC`,
    [diaAnterior(hoje), minimo],
  );
  const porPessoa = new Map<string, { nome: string; dias: number }[]>();
  const anotar = (id: string, nome: string, dias: number) => porPessoa.set(id, [...(porPessoa.get(id) ?? []), { nome, dias }]);
  for (const l of linhas) {
    if (soDia(l.last_a) !== hoje) anotar(l.user_a, l.nome_b, Number(l.streak));
    if (soDia(l.last_b) !== hoje) anotar(l.user_b, l.nome_a, Number(l.streak));
  }
  return porPessoa;
}

/** Avisa no sino quem está para perder uma sequência (2+ dias). Um aviso por pessoa por dia. */
export async function avisarSequenciasEmRisco(agora = new Date()): Promise<{ avisos: number }> {
  const porPessoa = await sequenciasEmRisco(agora, 2);
  const tipo = `quarto_risco:${diaBR(agora)}`;
  let avisos = 0;
  for (const [userId, pares] of porPessoa) {
    const nomes = pares.map((p) => `${p.nome} (${p.dias} dias)`);
    if (!(await abertoParaConta(userId, "quarto"))) continue;
    const [ja] = await query("SELECT 1 AS x FROM notifications WHERE user_id = ? AND type = ? LIMIT 1", [userId, tipo]);
    if (ja) continue;
    const resto = nomes.length > 3 ? [...nomes.slice(0, 3), `mais ${nomes.length - 3}`] : nomes;
    const msg = nomes.length === 1 ? `Sua sequência com ${nomes[0]} acaba à meia-noite.` : `Suas sequências com ${juntar(resto)} acabam à meia-noite.`;
    await tx((conn) => notificar(conn, userId, { type: tipo, message: msg, link: "/quarto#lacos" }));
    avisos++;
  }
  return { avisos };
}
