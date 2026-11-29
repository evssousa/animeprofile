// Conflitos da importação (tabela import_conflicts). Gravados pelo pool, fora da transação da etapa: sobrevivem ao
// ROLLBACK do ensaio. A resolução fica guardada e vale para as próximas execuções.
import { chaveUsername, motivoUsernameInvalido } from "~/lib/username";
import { exec, query } from "~/server/db.server";
import type { ConflitoNovo, Resolucao } from "./contexto";
import { RESOLUCOES } from "./conflitos-tipos";
export { RESOLUCOES, ROTULO_CONFLITO } from "./conflitos-tipos";
import type { EtapaId } from "./etapas";

export type Conflito = {
  id: number;
  etapa: EtapaId;
  tipo: string;
  origem_id: string;
  detalhe: Record<string, unknown>;
  bloqueia: boolean;
  resolucao: Resolucao;
  valor: string | null;
  resolvido_em: string | null;
};

/** Antes de cada execução: some o que estava pendente (a etapa registra de novo o que ainda vale). */
export async function limparPendentes(etapa: EtapaId) {
  await exec("DELETE FROM import_conflicts WHERE etapa = ? AND resolucao = 'pendente'", [etapa]);
}

export async function registrar(etapa: EtapaId, c: ConflitoNovo): Promise<{ resolucao: Resolucao; valor: string | null }> {
  await exec(
    `INSERT INTO import_conflicts (etapa, tipo, origem_id, detalhe, bloqueia, valor) VALUES (?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE detalhe = VALUES(detalhe), bloqueia = VALUES(bloqueia)`,
    [etapa, c.tipo, c.origemId, JSON.stringify(c.detalhe ?? {}), c.bloqueia ? 1 : 0, c.valor ?? null],
  );
  const [r] = await query<{ resolucao: Resolucao; valor: string | null }>(
    "SELECT resolucao, valor FROM import_conflicts WHERE etapa = ? AND tipo = ? AND origem_id = ?",
    [etapa, c.tipo, c.origemId],
  );
  return r;
}

export async function pendentesQueBloqueiam(etapa: EtapaId): Promise<number> {
  const [r] = await query<{ n: number }>("SELECT COUNT(*) n FROM import_conflicts WHERE etapa = ? AND bloqueia = 1 AND resolucao = 'pendente'", [etapa]);
  return Number(r.n);
}

export async function listarConflitos(filtro: "pendentes" | "resolvidos" | "todos"): Promise<Conflito[]> {
  const where = filtro === "pendentes" ? "WHERE resolucao = 'pendente'" : filtro === "resolvidos" ? "WHERE resolucao <> 'pendente'" : "";
  const rows = await query<Omit<Conflito, "detalhe" | "bloqueia"> & { detalhe: string | null; bloqueia: number }>(
    `SELECT id, etapa, tipo, origem_id, detalhe, bloqueia, resolucao, valor, resolvido_em FROM import_conflicts ${where} ORDER BY bloqueia DESC, etapa, tipo, id LIMIT 500`,
  );
  return rows.map((r) => ({ ...r, id: Number(r.id), bloqueia: !!Number(r.bloqueia), detalhe: r.detalhe ? JSON.parse(r.detalhe) : {} }));
}

export async function contarConflitos(): Promise<{ pendentes: number; resolvidos: number }> {
  const [r] = await query<{ p: number; r: number }>("SELECT COALESCE(SUM(resolucao = 'pendente'), 0) p, COALESCE(SUM(resolucao <> 'pendente'), 0) r FROM import_conflicts");
  return { pendentes: Number(r.p), resolvidos: Number(r.r) };
}

export class ResolucaoInvalida extends Error {}

/** Resolve (ou desfaz, com `pendente`) um conflito. `renomear` exige um @ válido em `valor`. */
export async function resolver(id: number, resolucao: Resolucao, valor?: string | null) {
  const [c] = await query<{ tipo: string; etapa: string; origem_id: string }>("SELECT tipo, etapa, origem_id FROM import_conflicts WHERE id = ?", [id]);
  if (!c) throw new ResolucaoInvalida("Conflito não encontrado.");
  if (resolucao !== "pendente" && !RESOLUCOES[c.tipo]?.includes(resolucao)) throw new ResolucaoInvalida("Resolução não serve para este conflito.");
  let v: string | null = null;
  if (resolucao === "renomear") {
    v = String(valor ?? "").trim().toLowerCase();
    const motivo = motivoUsernameInvalido(v);
    if (motivo) throw new ResolucaoInvalida(`@ inválido: ${motivo}.`);
    // não pode repetir outro @ já resolvido nem um perfil já gravado de outra conta
    const usados = await query<{ v: string }>(
      `SELECT valor v FROM import_conflicts WHERE resolucao = 'renomear' AND id <> ? AND valor IS NOT NULL
       UNION ALL SELECT username v FROM profiles WHERE username IS NOT NULL AND id <> ?`,
      [id, c.origem_id],
    );
    if (usados.some((u) => chaveUsername(u.v) === chaveUsername(v!))) throw new ResolucaoInvalida("Esse @ já está em uso.");
  }
  if (resolucao === "manter" && c.tipo === "email_duplicado") {
    // só uma conta por e-mail pode ser mantida
    const [d] = await query<{ detalhe: string }>("SELECT detalhe FROM import_conflicts WHERE id = ?", [id]);
    const email = JSON.parse(d.detalhe || "{}").email;
    const outras = await query<{ n: number }>(
      "SELECT COUNT(*) n FROM import_conflicts WHERE tipo = 'email_duplicado' AND resolucao = 'manter' AND id <> ? AND JSON_UNQUOTE(JSON_EXTRACT(detalhe, '$.email')) = ?",
      [id, email],
    );
    if (Number(outras[0].n)) throw new ResolucaoInvalida("Outra conta com esse e-mail já foi mantida.");
  }
  // Desfazer (pendente) devolve a sugestão do ensaio ao campo `valor`.
  await exec(
    `UPDATE import_conflicts SET resolucao = ?, resolvido_em = IF(? = 'pendente', NULL, UTC_TIMESTAMP(3)),
       valor = CASE WHEN ? = 'pendente' THEN JSON_UNQUOTE(JSON_EXTRACT(detalhe, '$.sugestao')) ELSE COALESCE(?, valor) END
     WHERE id = ?`,
    [resolucao, resolucao, resolucao, v, id],
  );
}

/** "Aceitar sugestões": todo @ pendente vira a sugestão calculada no último ensaio. */
export async function aceitarSugestoes(): Promise<number> {
  const r = await exec(
    `UPDATE import_conflicts SET resolucao = 'renomear', resolvido_em = UTC_TIMESTAMP(3), valor = JSON_UNQUOTE(JSON_EXTRACT(detalhe, '$.sugestao'))
      WHERE resolucao = 'pendente' AND tipo IN ('username_invalido','username_duplicado') AND JSON_EXTRACT(detalhe, '$.sugestao') IS NOT NULL`,
  );
  return r.affected;
}
