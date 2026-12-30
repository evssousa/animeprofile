// Busca de pessoas (barra do topo e /busca). Só dados públicos do perfil (nome, @ e foto) e só de quem apareceria em /u/@usuario:
// conta ativa, sem exclusão pedida e, no modo "lista", já liberada. Fechado ou com o sistema Meu Perfil fora do ar para todos: ninguém.
import { lerAbertura } from "../auth/abertura.server";
import { query } from "../db.server";
import { semBloqueio } from "../social/bloqueio.server";
import { sistemasPublicos } from "../sistemas/sistemas.server";

export type Pessoa = { nome: string; username: string; avatar: string | null; nivel: number };

const curinga = (q: string) => q.replace(/[%_\\]/g, (c) => `\\${c}`);

type Linha = { id: string; username: string; display_name: string | null; avatar_url: string | null; level: number | null };

/** As contas que batem com o texto. `eu`: tira a própria conta e quem tem bloqueio com ela (busca de quem está logado). */
export async function linhasDePessoas(qBruto: string, limite: number, eu?: string): Promise<Linha[]> {
  const q = qBruto.trim().replace(/^@/, "").replace(/\s+/g, " ").slice(0, 60);
  if (q.length < 2) return [];
  const modo = await lerAbertura();
  if (modo === "fechado" || !(await sistemasPublicos()).includes("perfil")) return [];
  const c = curinga(q);
  return query<Linha>(
    `SELECT u.id, p.username, p.display_name, p.avatar_url, w.level
       FROM profiles p JOIN users u ON u.id = p.id LEFT JOIN wallets w ON w.user_id = p.id
      WHERE p.username IS NOT NULL AND u.status = 'ativo' AND u.deletion_requested_at IS NULL ${modo === "lista" ? "AND u.released_at IS NOT NULL" : ""}
        AND (p.username LIKE ? OR p.display_name LIKE ?) ${eu ? `AND u.id <> ? AND ${semBloqueio("u.id")}` : ""}
      ORDER BY (p.username = ?) DESC, (p.username LIKE ?) DESC, COALESCE(w.level, 0) DESC, p.username
      LIMIT ?`,
    [`${c}%`, `%${c}%`, ...(eu ? [eu, eu, eu] : []), q, `${c}%`, limite],
  );
}

export async function buscarPessoas(q: string, limite = 5): Promise<Pessoa[]> {
  return (await linhasDePessoas(q, limite)).map((r) => ({ nome: r.display_name || r.username, username: r.username, avatar: r.avatar_url, nivel: Number(r.level ?? 1) }));
}
