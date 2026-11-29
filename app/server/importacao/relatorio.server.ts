// Relatório final da importação (docs/plano-contas-fase2.md, entrega 7.2): por etapa e tabela destino, o que veio do
// site antigo, o que foi gravado, o que ficou de fora (pulado ou de conta que não existia) e quantas linhas a tabela
// tem agora. Lê só o resumo da última importação de cada etapa e o banco: funciona mesmo depois de apagar o pacote.
import { query } from "~/server/db.server";
import type { Contagem } from "./contexto";
import { ETAPAS, type EtapaId } from "./etapas";

export type LinhaRelatorio = { tabela: string; origem: number; gravado: number; pular: number; orfaos: number; agora: number; ok: boolean };
export type EtapaRelatorio = { etapa: EtapaId; titulo: string; importadaEm: string | null; tabelas: LinhaRelatorio[]; extras: Record<string, number> };

export async function relatorioFinal(): Promise<EtapaRelatorio[]> {
  const runs = await query<{ etapa: EtapaId; started_at: string; resumo: string | null }>(
    `SELECT r.etapa, r.started_at, r.resumo FROM import_runs r
       JOIN (SELECT etapa, MAX(id) id FROM import_runs WHERE modo = 'aplicar' AND status = 'ok' GROUP BY etapa) m ON m.id = r.id`,
  );
  const porEtapa = new Map(runs.map((r) => [r.etapa, r]));
  const out: EtapaRelatorio[] = [];
  for (const e of ETAPAS) {
    const r = porEtapa.get(e.id);
    const j = r?.resumo ? (JSON.parse(r.resumo) as { tabelas?: Record<string, Contagem>; extras?: Record<string, number> }) : {};
    const tabelas: LinhaRelatorio[] = [];
    for (const [tabela, c] of Object.entries(j.tabelas ?? {})) {
      if (!/^[a-z0-9_]+$/.test(tabela)) continue;
      const [a] = await query<{ n: number }>(`SELECT COUNT(*) n FROM \`${tabela}\``);
      const gravado = c.criar + c.atualizar;
      const agora = Number(a.n);
      // Bate se tudo o que veio foi gravado ou explicado (pulado/sem conta) e se o que foi gravado continua no banco.
      tabelas.push({ tabela, origem: c.origem, gravado, pular: c.pular, orfaos: c.orfaos, agora, ok: gravado === c.origem - c.pular - c.orfaos && agora >= gravado });
    }
    out.push({ etapa: e.id, titulo: e.titulo, importadaEm: r?.started_at ?? null, tabelas, extras: j.extras ?? {} });
  }
  return out;
}
