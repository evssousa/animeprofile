// Execução das etapas da importação (docs/plano-contas-fase2.md, 2.1 e 2.5). Uma execução por vez, em segundo plano.
// A etapa roda numa transação própria: ensaio → ROLLBACK (nada fica); aplicar → conferência → COMMIT. Progresso, log e
// conflitos vão pelo pool, fora da transação, para sobreviverem ao ROLLBACK.
import { clearCache } from "~/server/cache.server";
import { db, exec, query, sqlDate } from "~/server/db.server";
import { idsUsuarios } from "./copiar.server";
import { limparPendentes, pendentesQueBloqueiam, registrar } from "./conflitos.server";
import type { Ctx, Nivel } from "./contexto";
import { ETAPAS, type EtapaId } from "./etapas";
import { etapaColecao } from "./etapas/colecao.server";
import { etapaContas } from "./etapas/contas.server";
import { etapaEconomia } from "./etapas/economia.server";
import { etapaPerfis } from "./etapas/perfis.server";
import { etapaSocial } from "./etapas/social.server";
import { lerPacote } from "./pacote.server";

export type Modo = "ensaio" | "aplicar";

/** Etapas que já têm código (as outras chegam nas próximas entregas). */
const EXECUTORES: Partial<Record<EtapaId, (ctx: Ctx) => Promise<void>>> = {
  contas: etapaContas,
  perfis: etapaPerfis,
  economia: etapaEconomia,
  colecao: etapaColecao,
  social: etapaSocial,
};

export const etapaDisponivel = (e: EtapaId) => !!EXECUTORES[e];

export class ImportacaoRecusada extends Error {}

const INTERROMPIDA_MIN = 15;

async function marcarInterrompidas() {
  await exec(
    `UPDATE import_runs SET status = 'erro', erro = 'interrompida (o servidor reiniciou ou passou de ${INTERROMPIDA_MIN} min)', finished_at = UTC_TIMESTAMP(3)
      WHERE status = 'rodando' AND started_at < UTC_TIMESTAMP(3) - INTERVAL ${INTERROMPIDA_MIN} MINUTE`,
  );
}

/** Motivo de não poder rodar agora, ou null. */
export async function motivoRecusa(etapa: EtapaId, modo: Modo, pacoteId: string | null): Promise<string | null> {
  if (!etapaDisponivel(etapa)) return "Esta etapa chega numa próxima entrega.";
  if (!pacoteId) return "Nenhum pacote encontrado.";
  await marcarInterrompidas();
  const [rodando] = await query<{ n: number }>("SELECT COUNT(*) n FROM import_runs WHERE status = 'rodando'");
  if (Number(rodando.n)) return "Já tem uma execução rodando.";
  const def = ETAPAS.find((e) => e.id === etapa)!;
  if (def.depende) {
    const [d] = await query<{ n: number }>("SELECT COUNT(*) n FROM import_runs WHERE etapa = ? AND modo = 'aplicar' AND status = 'ok' AND pacote = ?", [def.depende, pacoteId]);
    if (!Number(d.n)) return `Importe antes a etapa ${ETAPAS.find((e) => e.id === def.depende)!.titulo}.`;
  }
  if (modo === "aplicar") {
    const [e] = await query<{ n: number }>(
      "SELECT COUNT(*) n FROM import_runs WHERE etapa = ? AND modo = 'ensaio' AND status = 'ok' AND pacote = ? AND started_at > UTC_TIMESTAMP(3) - INTERVAL 24 HOUR",
      [etapa, pacoteId],
    );
    if (!Number(e.n)) return "Faça um ensaio antes (nas últimas 24 h, com o pacote atual).";
    const n = await pendentesQueBloqueiam(etapa);
    if (n) return `${n} conflito(s) pendente(s) impedem importar.`;
  }
  return null;
}

/** Começa a execução e devolve o id, sem esperar terminar. */
export async function iniciar(etapa: EtapaId, modo: Modo, adminId: string | null): Promise<number> {
  const pacote = await lerPacote({ semCache: true });
  const motivo = await motivoRecusa(etapa, modo, pacote?.id ?? null);
  if (motivo) throw new ImportacaoRecusada(motivo);
  const total = pacote!.tabelas.filter((t) => t.etapa === etapa).reduce((s, t) => s + (t.linhas ?? 0), 0);
  const { insertId } = await exec("INSERT INTO import_runs (etapa, modo, pacote, total, fase, admin_id) VALUES (?, ?, ?, ?, 'Começando', ?)", [
    etapa,
    modo,
    pacote!.id,
    total,
    adminId && /^[0-9a-f-]{36}$/.test(adminId) ? adminId : null,
  ]);
  void executar(Number(insertId), etapa, modo);
  return Number(insertId);
}

/** Só exportada para os testes (que esperam terminar). */
export async function executar(runId: number, etapa: EtapaId, modo: Modo): Promise<void> {
  const ensaio = modo === "ensaio";
  const conn = await db().getConnection();
  const log = async (nivel: Nivel, msg: string, ref?: string) => {
    await exec("INSERT INTO import_log (run_id, nivel, msg, ref) VALUES (?, ?, ?, ?)", [runId, nivel, msg.slice(0, 500), ref?.slice(0, 80) ?? null]).catch(() => {});
  };
  const ctx: Ctx = {
    conn,
    etapa,
    ensaio,
    runId,
    inicio: sqlDate(new Date()),
    log,
    progresso: async (feitos, total, fase) => {
      await exec("UPDATE import_runs SET feitos = ?, total = ?, fase = ? WHERE id = ?", [feitos, total, fase.slice(0, 120), runId]).catch(() => {});
    },
    conflito: (c) => {
      if (!ensaio && c.bloqueia) {
        // ao aplicar, conflito que bloqueia e continua pendente para a etapa (o ensaio deveria ter mostrado)
        return registrar(etapa, c).then((r) => {
          if (r.resolucao === "pendente") throw new Error(`conflito pendente (${c.tipo}); rode o ensaio de novo e resolva`);
          return r;
        });
      }
      return registrar(etapa, c);
    },
    resumo: {},
    extras: {},
  };
  try {
    await conn.query("SET time_zone = '+00:00'");
    if (ensaio) await limparPendentes(etapa);
    await log("info", `${ensaio ? "Ensaio" : "Importação"} da etapa ${etapa} começou`);
    await conn.beginTransaction();
    await idsUsuarios(conn, true); // a conexão vem do pool: não confiar no que ela viu numa execução anterior
    await EXECUTORES[etapa]!(ctx);
    if (ensaio) {
      await conn.rollback();
      await log("info", "Ensaio: nada foi gravado (desfeito no fim).");
    } else {
      await conferir(ctx);
      await conn.commit();
      await exec("INSERT INTO admin_log (action, detail) VALUES ('importar', ?)", [JSON.stringify({ etapa, run: runId, resumo: ctx.resumo })]);
      clearCache();
      await log("info", "Importação gravada e conferida.");
    }
    await exec("UPDATE import_runs SET status = 'ok', resumo = ?, fase = 'Pronto', feitos = total, finished_at = UTC_TIMESTAMP(3) WHERE id = ?", [
      JSON.stringify({ tabelas: ctx.resumo, extras: ctx.extras }),
      runId,
    ]);
  } catch (e) {
    await conn.rollback().catch(() => {});
    const msg = String((e as Error)?.message ?? e).slice(0, 480);
    console.error(`[importacao] run ${runId} (${etapa}, ${modo}): ${msg}`);
    await log("erro", msg);
    await exec("UPDATE import_runs SET status = 'erro', erro = ?, resumo = ?, finished_at = UTC_TIMESTAMP(3) WHERE id = ?", [
      msg,
      JSON.stringify({ tabelas: ctx.resumo, extras: ctx.extras }),
      runId,
    ]).catch(() => {});
  } finally {
    conn.release();
  }
}

/** Conferência antes do COMMIT: cada tabela destino tem exatamente as linhas que a etapa disse que gravou. */
export async function conferir(ctx: Ctx) {
  for (const [tabela, c] of Object.entries(ctx.resumo)) {
    const [r] = await query<{ n: number }>(`SELECT COUNT(*) n FROM \`${tabela}\` WHERE imported_at = ?`, [ctx.inicio], ctx.conn);
    const esperado = c.criar + c.atualizar;
    if (Number(r.n) !== esperado) throw new Error(`Conferência não bateu em ${tabela}: esperado ${esperado}, gravado ${Number(r.n)}`);
    const conta = c.origem - c.pular - c.orfaos;
    if (esperado > conta) throw new Error(`Conferência não bateu em ${tabela}: gravou ${esperado} de ${conta} possíveis`);
  }
  await ctx.log("info", `Conferência bateu em ${Object.keys(ctx.resumo).length} tabela(s).`);
}

export type EstadoExecucao = { id: number; etapa: EtapaId; modo: Modo; status: "rodando" | "ok" | "erro"; feitos: number; total: number; fase: string | null; erro: string | null };

export async function estado(runId: number): Promise<EstadoExecucao | null> {
  const [r] = await query<EstadoExecucao>("SELECT id, etapa, modo, status, feitos, total, fase, erro FROM import_runs WHERE id = ?", [runId]);
  return r ? { ...r, id: Number(r.id), feitos: Number(r.feitos), total: Number(r.total) } : null;
}

export async function rodandoAgora(): Promise<EstadoExecucao | null> {
  await marcarInterrompidas();
  const [r] = await query<{ id: number }>("SELECT id FROM import_runs WHERE status = 'rodando' ORDER BY id DESC LIMIT 1");
  return r ? estado(Number(r.id)) : null;
}

export type Resultado = { id: number; modo: Modo; status: string; started_at: string; finished_at: string | null; erro: string | null; tabelas: Record<string, import("./contexto").Contagem>; extras: Record<string, number> };

/** Última execução terminada de cada etapa (para mostrar o resultado). */
export async function ultimosResultados(): Promise<Partial<Record<EtapaId, Resultado>>> {
  const rows = await query<{ id: number; etapa: EtapaId; modo: Modo; status: string; started_at: string; finished_at: string | null; erro: string | null; resumo: string | null }>(
    `SELECT r.id, r.etapa, r.modo, r.status, r.started_at, r.finished_at, r.erro, r.resumo FROM import_runs r
       JOIN (SELECT etapa, MAX(id) id FROM import_runs WHERE status <> 'rodando' GROUP BY etapa) m ON m.id = r.id`,
  );
  const out: Partial<Record<EtapaId, Resultado>> = {};
  for (const r of rows) {
    const j = r.resumo ? JSON.parse(r.resumo) : {};
    out[r.etapa] = { id: Number(r.id), modo: r.modo, status: r.status, started_at: r.started_at, finished_at: r.finished_at, erro: r.erro, tabelas: j.tabelas ?? {}, extras: j.extras ?? {} };
  }
  return out;
}

export type LinhaLog = { id: number; nivel: Nivel; msg: string; created_at: string };

export async function execucoes(): Promise<{ id: number; etapa: EtapaId; modo: Modo; status: string; started_at: string }[]> {
  return (await query<{ id: number; etapa: EtapaId; modo: Modo; status: string; started_at: string }>("SELECT id, etapa, modo, status, started_at FROM import_runs ORDER BY id DESC LIMIT 50")).map(
    (r) => ({ ...r, id: Number(r.id) }),
  );
}

export async function lerLog(runId: number, { soAvisos = false, antesDe }: { soAvisos?: boolean; antesDe?: number } = {}): Promise<LinhaLog[]> {
  const rows = await query<LinhaLog>(
    `SELECT id, nivel, msg, created_at FROM import_log WHERE run_id = ? ${soAvisos ? "AND nivel <> 'info'" : ""} ${antesDe ? "AND id < ?" : ""} ORDER BY id DESC LIMIT 200`,
    antesDe ? [runId, antesDe] : [runId],
  );
  return rows.map((r) => ({ ...r, id: Number(r.id) }));
}
