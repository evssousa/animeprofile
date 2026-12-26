// Contar o que a pessoa faz: `registrarEvento` (chamado DEPOIS da ação, nunca lança) e o cronômetro de leitura.
// Tudo no servidor, com o relógio do servidor. docs/plano-missoes.md.
import type { PoolConnection } from "mysql2/promise";
import { eventoPorTipo, type TipoEvento } from "~/lib/missoes/eventos";
import { chaveDia, chavePeriodo, chaveRepeticao, REF_VALIDA } from "~/lib/missoes/regras";
import { lerConfig } from "../economia/config.server";
import { exec, hasDatabase, query, tx } from "../db.server";
import { notificar } from "../notificacoes/notificacoes.server";
import { lidaAoTerminar } from "../perfil/salvos.server";
import { abertoParaConta, eventoAbertoParaTodos, missoesAtivas, type Missao } from "./catalogo.server";
import { LEITORES } from "./valores.server";

export type EntradaEvento = { ref?: string; qtd?: number; valor?: number; agora?: Date };

/** Portões do passo 1: banco, conta com carteira, `missoes` e o sistema do evento abertos para a conta, e alguma missão ativa do evento. */
async function missoesDoEvento(userId: string, tipo: string): Promise<Missao[]> {
  if (!hasDatabase() || userId === "admin") return [];
  const ev = eventoPorTipo(tipo);
  if (!ev) return [];
  const doEvento = (await missoesAtivas()).filter((m) => m.event === tipo);
  if (doEvento.length === 0) return [];
  if (!(await abertoParaConta(userId, "missoes")) || !(await eventoAbertoParaTodos(ev.sistema))) return [];
  return doEvento;
}

/** Soma `qtd` (modo soma) ou grava o valor atual (modo valor) em cada missão ativa do evento. Devolve os títulos que acabaram de completar. */
export async function aplicarProgresso(userId: string, tipo: TipoEvento, o: { qtd?: number; valor?: number }, agora: Date, missoes?: Missao[]): Promise<string[]> {
  const lista = missoes ?? (await missoesDoEvento(userId, tipo));
  if (lista.length === 0) return [];
  const ev = eventoPorTipo(tipo)!;
  const hora = (await lerConfig())["checkin.virada_hora"];
  const completas: string[] = [];
  await tx(async (conn) => {
    for (const m of lista) {
      const chave = chavePeriodo(m.period, agora, hora);
      await exec("INSERT IGNORE INTO mission_progress (user_id, mission_id, period_key, progress, target) VALUES (?, ?, ?, 0, ?)", [userId, m.id, chave, m.target], conn);
      const [p] = await query<{ progress: number; target: number; completed_at: string | null }>(
        "SELECT progress, target, completed_at FROM mission_progress WHERE user_id = ? AND mission_id = ? AND period_key = ? FOR UPDATE",
        [userId, m.id, chave],
        conn,
      );
      const meta = Number(p.target);
      const antes = Number(p.progress);
      const novo = ev.modo === "soma" ? Math.min(meta, antes + Math.max(1, o.qtd ?? 1)) : Math.max(antes, Math.min(meta, Math.max(0, Math.floor(o.valor ?? 0))));
      const completou = novo >= meta && !p.completed_at;
      if (novo !== antes || completou) {
        await exec("UPDATE mission_progress SET progress = ?, completed_at = IF(? , COALESCE(completed_at, UTC_TIMESTAMP(3)), completed_at) WHERE user_id = ? AND mission_id = ? AND period_key = ?", [novo, completou ? 1 : 0, userId, m.id, chave], conn);
      }
      if (completou) completas.push(m.title);
    }
  });
  return completas;
}

/**
 * Registra um evento das missões. NUNCA lança e nunca bloqueia a ação principal: chamar DEPOIS do sucesso, fora da transação dela.
 * Sai sem gravar nada quando `missoes` ou o sistema do evento estão fechados para a conta.
 */
export async function registrarEvento(userId: string, tipo: TipoEvento, o: EntradaEvento = {}): Promise<{ completas: string[] }> {
  try {
    const missoes = await missoesDoEvento(userId, tipo);
    if (missoes.length === 0) return { completas: [] };
    const ev = eventoPorTipo(tipo)!;
    const agora = o.agora ?? new Date();
    const cfg = await lerConfig();
    const dia = chaveDia(agora, cfg["checkin.virada_hora"]);
    if (ev.modo === "soma") {
      const dedupe = chaveRepeticao(ev.repeticao, dia, o.ref);
      const { affected, insertId } = await exec("INSERT IGNORE INTO mission_events (user_id, event, ref, dedupe_key, day_key, counted_at) VALUES (?, ?, ?, ?, ?, UTC_TIMESTAMP(3))", [userId, tipo, o.ref ?? null, dedupe, dia]);
      if (affected === 0) return { completas: [] }; // repetido
      if (ev.limiteDia > 0) {
        const [{ n }] = await query<{ n: number }>("SELECT COUNT(*) n FROM mission_events WHERE user_id = ? AND event = ? AND day_key = ? AND counted_at IS NOT NULL", [userId, tipo, dia]);
        if (Number(n) > ev.limiteDia) {
          await exec("DELETE FROM mission_events WHERE id = ?", [insertId]);
          return { completas: [] };
        }
      }
    }
    const completas = await aplicarProgresso(userId, tipo, { qtd: o.qtd, valor: o.valor }, agora, missoes);
    if (completas.length) await avisarProntas(userId, agora);
    return { completas };
  } catch (e) {
    console.error("[missoes] registrarEvento:", tipo, (e as Error).message);
    return { completas: [] };
  }
}

// ---- Cronômetro (só leitura): o navegador avisa o começo e o fim; o servidor mede o tempo entre os dois ----

async function conferirCronometro(userId: string, tipo: string, ref: string) {
  const ev = eventoPorTipo(tipo);
  if (!ev?.cronometro || !REF_VALIDA.test(ref)) return null;
  if ((await missoesDoEvento(userId, tipo)).length === 0) return null;
  if (tipo === "ler_materia") {
    const [p] = await query<{ ok: number }>("SELECT 1 ok FROM posts p WHERE p.id = ? AND p.status = 'published' AND p.published_at IS NOT NULL AND p.published_at <= UTC_TIMESTAMP(3) AND p.sponsor_order_id IS NULL", [ref]);
    if (!p) return null;
  }
  const cfg = await lerConfig();
  return { ev, cfg };
}

export async function iniciarCronometro(userId: string, tipo: string, ref: string, agora = new Date()): Promise<boolean> {
  try {
    const c = await conferirCronometro(userId, tipo, ref);
    if (!c) return false;
    const dia = chaveDia(agora, c.cfg["checkin.virada_hora"]);
    const dedupe = chaveRepeticao(c.ev.repeticao, dia, ref);
    await exec("INSERT IGNORE INTO mission_events (user_id, event, ref, dedupe_key, day_key, started_at, counted_at) VALUES (?, ?, ?, ?, ?, UTC_TIMESTAMP(3), NULL)", [userId, tipo, ref, dedupe, dia]);
    return true;
  } catch (e) {
    console.error("[missoes] iniciarCronometro:", (e as Error).message);
    return false;
  }
}

export async function concluirCronometro(userId: string, tipo: string, ref: string, agora = new Date()): Promise<{ completas: string[] }> {
  try {
    const c = await conferirCronometro(userId, tipo, ref);
    if (!c) return { completas: [] };
    const dia = chaveDia(agora, c.cfg["checkin.virada_hora"]);
    const dedupe = chaveRepeticao(c.ev.repeticao, dia, ref);
    const seg = c.cfg[c.ev.cronometro!];
    const { affected } = await exec(
      "UPDATE mission_events SET counted_at = UTC_TIMESTAMP(3) WHERE user_id = ? AND event = ? AND dedupe_key = ? AND counted_at IS NULL AND started_at <= UTC_TIMESTAMP(3) - INTERVAL ? SECOND",
      [userId, tipo, dedupe, seg],
    );
    if (affected !== 1) return { completas: [] };
    if (tipo === "ler_materia") await lidaAoTerminar(userId, ref, dedupe);
    if (c.ev.limiteDia > 0) {
      const [{ n }] = await query<{ n: number }>("SELECT COUNT(*) n FROM mission_events WHERE user_id = ? AND event = ? AND day_key = ? AND counted_at IS NOT NULL", [userId, tipo, dia]);
      if (Number(n) > c.ev.limiteDia) {
        await exec("UPDATE mission_events SET counted_at = NULL, started_at = UTC_TIMESTAMP(3) WHERE user_id = ? AND event = ? AND dedupe_key = ?", [userId, tipo, dedupe]);
        return { completas: [] };
      }
    }
    const completas = await aplicarProgresso(userId, tipo as TipoEvento, { qtd: 1 }, agora);
    if (completas.length) await avisarProntas(userId, agora);
    return { completas };
  } catch (e) {
    console.error("[missoes] concluirCronometro:", (e as Error).message);
    return { completas: [] };
  }
}

// ---- Aviso no sino ----

/** Únicas do site antigo já resgatadas (`quest_progress.claimed_at`): devolve os `legacy_code` que a pessoa já levou. */
export async function legadosResgatados(userId: string, missoes: readonly Missao[], conn?: PoolConnection): Promise<Set<string>> {
  const codigos = [...new Set(missoes.map((m) => m.legacy_code).filter((x): x is string => !!x))];
  const out = new Set<string>();
  if (codigos.length === 0) return out;
  const rows = await query<{ quest_id: string }>("SELECT quest_id FROM quest_progress WHERE user_id = ? AND claimed_at IS NOT NULL AND quest_id REGEXP ?", [userId, `^(${codigos.join("|")}):`], conn);
  for (const r of rows) out.add(r.quest_id.split(":")[0]);
  return out;
}

/** Missões completas e ainda não resgatadas nos períodos atuais, visíveis para a conta e sem legado. */
export async function prontasDaConta(userId: string, agora: Date): Promise<Missao[]> {
  const cfg = await lerConfig();
  const hora = cfg["checkin.virada_hora"];
  const rows = await query<{ mission_id: number; period_key: string }>(
    "SELECT mission_id, period_key FROM mission_progress WHERE user_id = ? AND completed_at IS NOT NULL AND claimed_at IS NULL AND period_key IN (?, ?, 'unica')",
    [userId, chavePeriodo("diaria", agora, hora), chavePeriodo("semanal", agora, hora)],
  );
  if (rows.length === 0) return [];
  const catalogo = await missoesAtivas();
  const legado = await legadosResgatados(userId, catalogo);
  const out: Missao[] = [];
  for (const r of rows) {
    const m = catalogo.find((x) => x.id === Number(r.mission_id));
    if (!m || r.period_key !== chavePeriodo(m.period, agora, hora)) continue;
    if (m.legacy_code && legado.has(m.legacy_code)) continue;
    if (!(await eventoAbertoParaTodos(eventoPorTipo(m.event)?.sistema ?? null))) continue;
    out.push(m);
  }
  return out;
}

/** Mantém no máximo 1 aviso não lido "missão pronta"; com 0 prontas, marca o aviso como lido. */
export async function avisarProntas(userId: string, agora: Date): Promise<void> {
  try {
    const n = (await prontasDaConta(userId, agora)).length;
    await tx(async (conn: PoolConnection) => {
      if (n === 0) {
        await exec("UPDATE notifications SET read_at = UTC_TIMESTAMP(3) WHERE user_id = ? AND type = 'missao_pronta' AND read_at IS NULL", [userId], conn);
        return;
      }
      const msg = `Você tem ${n} ${n === 1 ? "missão pronta" : "missões prontas"} para resgatar.`;
      const { affected } = await exec("UPDATE notifications SET message = ?, created_at = UTC_TIMESTAMP(3) WHERE user_id = ? AND type = 'missao_pronta' AND read_at IS NULL", [msg, userId], conn);
      if (affected === 0) await notificar(conn, userId, { type: "missao_pronta", message: msg, link: "/missoes" });
    });
  } catch (e) {
    console.error("[missoes] avisarProntas:", (e as Error).message);
  }
}

/** Lê os valores atuais (nível, sequência, perfil) e grava o progresso das missões do tipo `valor`. */
export async function reconciliar(userId: string, agora: Date): Promise<void> {
  try {
    for (const [tipo, ler] of Object.entries(LEITORES)) {
      const missoes = await missoesDoEvento(userId, tipo);
      if (missoes.length === 0 || !ler) continue;
      const completas = await aplicarProgresso(userId, tipo as TipoEvento, { valor: await ler(userId) }, agora, missoes);
      if (completas.length) await avisarProntas(userId, agora);
    }
  } catch (e) {
    console.error("[missoes] reconciliar:", (e as Error).message);
  }
}
