// Grupos do site antigo, só para leitura e só para quem participava. docs/plano-mensagens.md, "Histórico importado".
import type { GrupoAntigo, GrupoItem } from "~/lib/mensagens";
import { iso, query } from "../db.server";
import { bloqueiosDe } from "../social/bloqueio.server";
import { carregarAnexos, type LinhaComAnexo } from "./anexos.server";
import { pessoaDe } from "./comum.server";

export async function listarGrupos(eu: string): Promise<GrupoItem[]> {
  const linhas = await query<{ id: string; titulo: string | null; pessoas: number; em: string }>(
    `SELECT t.id, t.title AS titulo, (SELECT COUNT(*) FROM chat_participants x WHERE x.thread_id = t.id) AS pessoas, t.last_message_at AS em
     FROM chat_participants p JOIN chat_threads t ON t.id = p.thread_id AND t.is_group = 1 AND t.last_seq > 0
     WHERE p.user_id = ? ORDER BY t.last_message_at DESC LIMIT 50`,
    [eu],
  );
  return linhas.map((l) => ({ id: l.id, titulo: l.titulo?.trim() || "Grupo", pessoas: Number(l.pessoas), em: iso(l.em)! }));
}

type Linha = LinhaComAnexo & {
  sender_id: string; content: string | null; created_at: string; username: string | null; display_name: string | null; avatar_url: string | null;
  pergunta: string | null; opcoes: unknown; poll_id: string | null;
};

/** null: não existe ou eu não participava. De quem eu bloqueei, o texto não aparece. */
export async function lerGrupo(eu: string, id: string): Promise<GrupoAntigo | null> {
  const [g] = await query<{ titulo: string | null; pessoas: number }>(
    `SELECT t.title AS titulo, (SELECT COUNT(*) FROM chat_participants x WHERE x.thread_id = t.id) AS pessoas
     FROM chat_threads t JOIN chat_participants p ON p.thread_id = t.id AND p.user_id = ? WHERE t.id = ? AND t.is_group = 1`,
    [eu, id],
  );
  if (!g) return null;
  const linhas = await query<Linha>(
    `SELECT m.id, m.sender_id, m.content, m.created_at, m.deleted_at, m.attach_type, m.attach_id, m.gif_url, m.gif_preview_url, m.poll_id,
       p.username, p.display_name, p.avatar_url, e.question AS pergunta, e.options AS opcoes
     FROM chat_messages m LEFT JOIN profiles p ON p.id = m.sender_id LEFT JOIN chat_polls e ON e.id = m.poll_id AND e.thread_id = m.thread_id
     WHERE m.thread_id = ? ORDER BY m.seq DESC LIMIT 500`,
    [id],
  );
  linhas.reverse();
  const enquetes = linhas.map((l) => l.poll_id).filter(Boolean);
  const votos = enquetes.length ? await query<{ poll_id: string; option_index: number; n: number }>("SELECT poll_id, option_index, COUNT(*) n FROM chat_poll_votes WHERE poll_id IN (?) GROUP BY poll_id, option_index", [enquetes]) : [];
  const [anexos, bloqueados] = await Promise.all([carregarAnexos(linhas), bloqueiosDe(eu)]);
  return {
    titulo: g.titulo?.trim() || "Grupo",
    pessoas: Number(g.pessoas),
    mensagens: linhas.map((l) => {
      const escondida = bloqueados.has(l.sender_id);
      // O MySQL devolve a coluna JSON pronta; o MariaDB, como texto.
      const opcoes = (typeof l.opcoes === "string" ? JSON.parse(l.opcoes) : l.opcoes) as unknown;
      return {
        id: l.id,
        minha: l.sender_id === eu,
        nome: escondida ? "Pessoa bloqueada" : pessoaDe(l).nome,
        em: iso(l.created_at)!,
        texto: escondida || l.deleted_at ? null : l.content,
        anexo: escondida ? null : (anexos.get(l.id) ?? null),
        apagada: Boolean(l.deleted_at),
        enquete:
          !escondida && l.pergunta && Array.isArray(opcoes)
            ? { pergunta: l.pergunta, opcoes: opcoes.map((o, i) => ({ texto: String(o), votos: Number(votos.find((v) => v.poll_id === l.poll_id && Number(v.option_index) === i)?.n ?? 0) })) }
            : null,
      };
    }),
  };
}
