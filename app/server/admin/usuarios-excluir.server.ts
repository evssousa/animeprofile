// Exclusão em massa de contas pelo painel (apaga de verdade, com cascata). Só para contas "vazias": nunca entraram ou são nível 1.
// Todas as chaves estrangeiras que apontam para users são ON DELETE CASCADE (conferido nas migrations), então apagar a linha limpa o resto.
import { exec, query } from "~/server/db.server";
import { log } from "./log.server";

export const LIMITE_EXCLUIR = 500;

export type Protegida = { id: string; motivo: string };

const PROTECOES: { motivo: string; sql: string }[] = [
  { motivo: "equipe", sql: "SELECT user_id id FROM user_roles WHERE user_id IN (?)" },
  { motivo: "premium ativo", sql: "SELECT user_id id FROM wallets WHERE premium_until > UTC_TIMESTAMP(3) AND user_id IN (?)" },
  { motivo: "tem compras", sql: "SELECT DISTINCT user_id id FROM rubi_purchases WHERE user_id IN (?)" },
  { motivo: "tem comentários", sql: "SELECT DISTINCT author_id id FROM post_comments WHERE author_id IN (?)" },
  { motivo: "tem comentários no blog", sql: "SELECT DISTINCT author_id id FROM blog_post_comments WHERE author_id IN (?)" },
  { motivo: "tem posts no blog", sql: "SELECT DISTINCT author_id id FROM blog_posts WHERE author_id IN (?)" },
  { motivo: "tem publicações no Feed", sql: "SELECT DISTINCT author_id id FROM feed_posts WHERE author_id IN (?)" },
  { motivo: "já excluída", sql: "SELECT id FROM users WHERE status = 'excluido' AND id IN (?)" },
];

/** Separa os ids em excluíveis e protegidos (com o motivo). */
export async function conferir(ids: string[]): Promise<{ excluiveis: string[]; protegidas: Protegida[] }> {
  const unicos = [...new Set(ids)].slice(0, LIMITE_EXCLUIR);
  if (!unicos.length) return { excluiveis: [], protegidas: [] };
  const motivo = new Map<string, string>();
  for (const p of PROTECOES) {
    for (const r of await query<{ id: string }>(p.sql, [unicos])) if (!motivo.has(r.id)) motivo.set(r.id, p.motivo);
  }
  const existentes = new Set((await query<{ id: string }>("SELECT id FROM users WHERE id IN (?)", [unicos])).map((r) => r.id));
  return {
    excluiveis: unicos.filter((id) => existentes.has(id) && !motivo.has(id)),
    protegidas: unicos.filter((id) => motivo.has(id)).map((id) => ({ id, motivo: motivo.get(id)! })),
  };
}

/** Exclui as contas escolhidas (as protegidas ficam de fora). Registra no log do admin sem dados pessoais. */
export async function excluirContas(ids: string[], motivo: string): Promise<{ excluidas: number; protegidas: Protegida[] }> {
  const { excluiveis, protegidas } = await conferir(ids);
  let excluidas = 0;
  if (excluiveis.length) excluidas = (await exec("DELETE FROM users WHERE id IN (?)", [excluiveis])).affected;
  await log(null, "exclusao_em_massa", { excluidas, protegidas: protegidas.length }, motivo);
  return { excluidas, protegidas };
}
