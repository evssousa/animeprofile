// Leitura pública dos comentários de uma matéria. O autor vem AO VIVO da conta e do perfil (nome, foto, @ e nível atuais; "Conta excluída"
// quando a conta foi anonimizada); a cópia em post_authors só serve de reserva para quem não foi importado. Nunca sai author_id, ip nem e-mail.
import { filtrarVisual, type Recurso } from "~/lib/loja/recursos";
import { lerAbertura } from "../auth/abertura.server";
import { hasDatabase, iso, query } from "../db.server";
import { semBloqueio } from "../social/bloqueio.server";
import { sistemasPublicos } from "../sistemas/sistemas.server";
import { visuaisDe, type VisualConta } from "../loja/visual.server";
import { autorExibido, montarArvore, type AutorExibido, type EstadoComentario, type LinhaAutor } from "~/lib/comentarios-regras";

export type ComentarioItem = {
  id: string;
  parentId: string | null;
  texto: string; // vazio quando apagado ou oculto
  criadoEm: string;
  editado: boolean;
  curtidas: number;
  estado: EstadoComentario;
  autor: AutorExibido | null; // null quando apagado ou oculto (só o aviso aparece)
};
export type ListaComentarios = { total: number; raizes: (ComentarioItem & { respostas: ComentarioItem[] })[] };

/** Autor com as datas que `regraPerfilPublico` olha (colunas de COLUNAS_AUTOR). */
export type LinhaDoAutor = LinhaAutor & { deletion_requested_at: string | null; released_at: string | null };
type Linha = LinhaDoAutor & {
  id: string;
  author_id: string | null;
  parent_id: string | null;
  content: string;
  created_at: string;
  edited_at: string | null;
  deleted_at: string | null;
  hidden_at: string | null;
  likes_count: number;
};

export const COLUNAS_AUTOR = `u.status, pf.username, pf.display_name, pf.avatar_url, w.level, a.name AS a_name, a.slug AS a_slug, a.avatar_url AS a_avatar,
            u.deletion_requested_at, u.released_at`;
export const JOINS_AUTOR = `LEFT JOIN users u ON u.id = c.author_id LEFT JOIN profiles pf ON pf.id = c.author_id
            LEFT JOIN wallets w ON w.user_id = c.author_id LEFT JOIN post_authors a ON a.id = c.author_id`;

/** O perfil dessa pessoa abriria em /u/@? Mesma regra da busca de pessoas: lida uma vez por chamada, igual para todos (cabe no HTML em cache). */
export async function regraPerfilPublico(): Promise<(l: LinhaAutor & { deletion_requested_at?: string | null; released_at?: string | null }) => boolean> {
  const [modo, publicos] = await Promise.all([lerAbertura(), sistemasPublicos()]);
  const aberto = modo !== "fechado" && publicos.includes("perfil");
  return (l) => aberto && l.status === "ativo" && !l.deletion_requested_at && (modo !== "lista" || !!l.released_at);
}

/** Moldura, cor, emblemas, título e estilo. Sem visual equipado, o autor fica como estava. */
export function comVisualDe(a: AutorExibido, v?: VisualConta): AutorExibido {
  if (!v || (!v.moldura && !v.cor && !v.emblema && !v.titulo && !v.comentario && !v.especiais.length)) return a;
  return { ...a, visual: { moldura: v.moldura, cor: v.cor, emblema: v.emblema, titulo: v.titulo, comentario: v.comentario, especiais: v.especiais } };
}

export const estadoDe = (r: { deleted_at: string | null; hidden_at: string | null }): EstadoComentario => (r.deleted_at ? "apagado" : r.hidden_at ? "oculto" : "ok");

/** `abertos`: recursos da Loja que quem pede enxerga (`recursosAbertos(request)`); vazio = sem visual nos autores. `leitor`: tira quem está bloqueado. */
export async function comentariosDaMateria(postId: string, abertos: ReadonlySet<Recurso> = new Set(), leitor: string | null = null): Promise<ListaComentarios> {
  if (!hasDatabase()) return { total: 0, raizes: [] };
  const [rows, perfilPublico] = await Promise.all([
    query<Linha>(
      `SELECT c.id, c.parent_id, c.content, c.created_at, c.edited_at, c.deleted_at, c.hidden_at, c.likes_count, c.author_id, ${COLUNAS_AUTOR}
         FROM post_comments c ${JOINS_AUTOR}
        WHERE c.post_id = ? ${leitor ? `AND ${semBloqueio("c.author_id")}` : ""} ORDER BY c.created_at LIMIT 500`,
      leitor ? [postId, leitor, leitor] : [postId],
    ),
    regraPerfilPublico(),
  ]);
  const visuais = abertos.size ? await visuaisDe(rows.filter((r) => estadoDe(r) === "ok" && r.author_id && r.status === "ativo").map((r) => r.author_id!)).catch(() => ({})) as Record<string, VisualConta> : {};
  for (const id of Object.keys(visuais)) visuais[id] = filtrarVisual(visuais[id], abertos);
  const itens: ComentarioItem[] = rows.map((r) => {
    const estado = estadoDe(r);
    return {
      id: r.id,
      parentId: r.parent_id,
      texto: estado === "ok" ? r.content : "",
      criadoEm: iso(r.created_at)!,
      editado: !!r.edited_at && estado === "ok",
      curtidas: estado === "ok" ? Number(r.likes_count) : 0,
      estado,
      autor: estado === "ok" ? comVisualDe(autorExibido(r, perfilPublico), r.author_id ? visuais[r.author_id] : undefined) : null,
    };
  });
  const raizes = montarArvore(itens);
  return { total: raizes.reduce((n, r) => n + (r.estado === "ok" ? 1 : 0) + r.respostas.length, 0), raizes };
}

/** Um comentário já no formato da tela (depois de publicar ou editar). Sem estado "apagado" ou "oculto": devolve null. */
export async function comentarioPorId(id: string, abertos: ReadonlySet<Recurso> = new Set()): Promise<ComentarioItem | null> {
  if (!hasDatabase()) return null;
  const [r] = await query<Linha>(
    `SELECT c.id, c.parent_id, c.content, c.created_at, c.edited_at, c.deleted_at, c.hidden_at, c.likes_count, c.author_id, ${COLUNAS_AUTOR}
       FROM post_comments c ${JOINS_AUTOR} WHERE c.id = ?`,
    [id],
  );
  if (!r || estadoDe(r) !== "ok") return null;
  const perfilPublico = await regraPerfilPublico();
  let visual: VisualConta | undefined;
  if (abertos.size && r.author_id && r.status === "ativo") {
    const v = (await visuaisDe([r.author_id]).catch(() => ({}))) as Record<string, VisualConta>;
    if (v[r.author_id]) visual = filtrarVisual(v[r.author_id], abertos);
  }
  return { id: r.id, parentId: r.parent_id, texto: r.content, criadoEm: iso(r.created_at)!, editado: !!r.edited_at, curtidas: Number(r.likes_count), estado: "ok", autor: comVisualDe(autorExibido(r, perfilPublico), visual) };
}
