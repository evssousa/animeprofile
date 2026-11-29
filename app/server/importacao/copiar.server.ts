// Cópia genérica de uma tabela do pacote para a tabela espelho no MySQL (docs/plano-contas-fase2.md, 2.2).
// Upsert pela chave primária ou única; linha com `edited_at` preenchido no site novo não é sobrescrita.
import type { PoolConnection } from "mysql2/promise";
import { query, sqlDate } from "~/server/db.server";
import { contagemVazia, type Contagem, type Ctx } from "./contexto";
import { esquema, linhas, type ColunaEsquema } from "./pacote.server";

const LOTE = 200;

/** Converte um valor do JSON do PostgreSQL para o que o MySQL grava, guiado pelo tipo da coluna no antigo. */
export function converter(v: unknown, udt: string | undefined): unknown {
  if (v === null || v === undefined) return null;
  if (udt?.startsWith("_") || udt === "json" || udt === "jsonb") return JSON.stringify(v);
  if (udt === "timestamptz" || udt === "timestamp") {
    const s = String(v);
    const d = new Date(udt === "timestamp" && !/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? `${s}Z` : s);
    if (Number.isNaN(d.getTime())) throw new Error(`data inválida: ${s.slice(0, 40)}`);
    return sqlDate(d);
  }
  if (udt === "bool") return v ? 1 : 0;
  if (typeof v === "object") return JSON.stringify(v);
  return v;
}

export async function colunasDestino(conn: PoolConnection, tabela: string): Promise<Set<string>> {
  const rows = await query<{ c: string }>(
    "SELECT COLUMN_NAME c FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?",
    [tabela],
    conn,
  );
  if (!rows.length) throw new Error(`tabela destino não existe: ${tabela}`);
  return new Set(rows.map((r) => r.c));
}

async function contar(conn: PoolConnection, tabela: string): Promise<number> {
  const [r] = await query<{ n: number }>(`SELECT COUNT(*) n FROM \`${tabela}\``, [], conn);
  return Number(r.n);
}

let usuariosCache: { conn: PoolConnection; ids: Set<string> } | null = null;

/** Ids em `users` vistos por esta conexão (dentro da transação). `recarregar` depois de gravar contas. */
export async function idsUsuarios(conn: PoolConnection, recarregar = false): Promise<Set<string>> {
  if (!recarregar && usuariosCache?.conn === conn) return usuariosCache.ids;
  const ids = new Set((await query<{ id: string }>("SELECT id FROM users", [], conn)).map((r) => r.id));
  usuariosCache = { conn, ids };
  return ids;
}

/**
 * Grava `registros` (já com os nomes de coluna do destino) em `destino`, em lotes, com upsert. `chave` = colunas da
 * chave (não são atualizadas). Devolve quantas linhas foram criadas e quantas atualizadas. Linhas com conjuntos de
 * colunas diferentes são gravadas em grupos separados (coluna ausente fica com o padrão do banco, não com NULL).
 */
export async function gravar(ctx: Ctx, destino: string, registros: Record<string, unknown>[], chave: string[], regras: Record<string, string> = {}) {
  const grupos = new Map<string, Record<string, unknown>[]>();
  for (const r of registros) {
    const k = Object.keys(r).sort().join(",");
    grupos.set(k, [...(grupos.get(k) ?? []), r]);
  }
  let criar = 0;
  let atualizar = 0;
  for (const g of grupos.values()) {
    const x = await gravarGrupo(ctx, destino, g, chave, regras);
    criar += x.criar;
    atualizar += x.atualizar;
  }
  return { criar, atualizar };
}

async function gravarGrupo(
  ctx: Ctx,
  destino: string,
  registros: Record<string, unknown>[],
  chave: string[],
  /** Expressão SQL própria para atualizar uma coluna (ex.: só trocar a senha se a pessoa nunca entrou no site novo). */
  regras: Record<string, string> = {},
): Promise<{ criar: number; atualizar: number }> {
  if (!registros.length) return { criar: 0, atualizar: 0 };
  const destCols = await colunasDestino(ctx.conn, destino);
  const protege = destCols.has("edited_at");
  const cols = [...Object.keys(registros[0]).filter((c) => c !== "imported_at"), "imported_at"];
  const atualizar = cols.filter((c) => !chave.includes(c));
  // imported_at por último: as expressões acima ainda leem o valor antigo das colunas.
  const set = atualizar
    .map((c) =>
      regras[c]
        ? `\`${c}\` = ${regras[c]}`
        : protege && c !== "imported_at"
          ? `\`${c}\` = IF(edited_at IS NULL, VALUES(\`${c}\`), \`${c}\`)`
          : `\`${c}\` = VALUES(\`${c}\`)`,
    )
    .join(", ");
  let criar = 0;
  for (let i = 0; i < registros.length; i += LOTE) {
    const lote = registros.slice(i, i + LOTE);
    const antes = await contar(ctx.conn, destino);
    const valores: unknown[] = [];
    for (const r of lote) for (const c of cols) valores.push(c === "imported_at" ? ctx.inicio : (r[c] ?? null));
    const ph = `(${cols.map(() => "?").join(", ")})`;
    await ctx.conn.query(
      `INSERT INTO \`${destino}\` (${cols.map((c) => `\`${c}\``).join(", ")}) VALUES ${lote.map(() => ph).join(", ")} ON DUPLICATE KEY UPDATE ${set || "`imported_at` = VALUES(`imported_at`)"}`,
      valores,
    );
    criar += (await contar(ctx.conn, destino)) - antes;
  }
  return { criar, atualizar: registros.length - criar };
}

export type OpcoesCopia = {
  origem: string;
  destino: string;
  /** Colunas que precisam apontar para alguém em `users`; se não, a linha é pulada como órfã. */
  dono?: string[];
  /** Ajusta a linha (já convertida). `null` = pular (conta em `pular`). */
  transformar?: (linha: Record<string, unknown>, original: Record<string, unknown>) => Record<string, unknown> | null | Promise<Record<string, unknown> | null>;
};

/** Cópia genérica: colunas = as do antigo que existem no destino; a chave vem da PK (ou 1ª única) do antigo. */
export async function copiarTabela(ctx: Ctx, op: OpcoesCopia): Promise<Contagem> {
  const { colunas, chaves } = await esquema(op.origem);
  if (!colunas.length) throw new Error(`tabela sem esquema no pacote: ${op.origem}`);
  const destCols = await colunasDestino(ctx.conn, op.destino);
  const porNome = new Map<string, ColunaEsquema>(colunas.map((c) => [c.coluna, c]));
  const usar = colunas.filter((c) => destCols.has(c.coluna) && c.coluna !== "imported_at" && c.coluna !== "edited_at");
  for (const c of colunas) if (!destCols.has(c.coluna)) await ctx.log("aviso", `${op.origem}: coluna ${c.coluna} não tem lugar em ${op.destino} (ignorada)`);
  const pk = chaves.find((k) => k.kind === "p") ?? chaves.find((k) => k.kind === "u");
  const chave = pk ? (pk.def.match(/\(([^)]*)\)/)?.[1] ?? "").split(",").map((s) => s.trim().replace(/"/g, "")) : [];

  const usuarios = op.dono?.length ? await idsUsuarios(ctx.conn) : null;
  const cont = contagemVazia();
  const registros: Record<string, unknown>[] = [];
  for await (const original of linhas(op.origem)) {
    cont.origem++;
    if (usuarios && op.dono!.some((d) => original[d] != null && !usuarios.has(String(original[d])))) {
      cont.orfaos++;
      continue;
    }
    let linha: Record<string, unknown> | null = {};
    // coluna que nem veio na linha fica de fora (o banco usa o padrão dela)
    for (const c of usar) if (c.coluna in original) linha[c.coluna] = converter(original[c.coluna], porNome.get(c.coluna)?.udt_name);
    if (op.transformar) linha = await op.transformar(linha, original);
    if (!linha) {
      cont.pular++;
      continue;
    }
    registros.push(linha);
  }
  if (cont.orfaos) await ctx.log("aviso", `${op.origem}: ${cont.orfaos} linha(s) de usuário que não está nas contas (puladas)`);
  const g = await gravar(ctx, op.destino, registros, chave);
  cont.criar = g.criar;
  cont.atualizar = g.atualizar;
  somar(ctx, op.destino, cont);
  return cont;
}

/** Acumula a contagem no resumo da execução. */
export function somar(ctx: Ctx, destino: string, c: Contagem) {
  const r = (ctx.resumo[destino] ??= contagemVazia());
  for (const k of Object.keys(c) as (keyof Contagem)[]) r[k] += c[k];
}
