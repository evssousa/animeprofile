// Dados da prévia de uma matéria. Com `dono`, só as dessa conta.
import { sanitizePostHtml } from "../content/sanitize.server";
import { carregarPost, lerVersao } from "./posts-edit.server";

export async function dadosPrevia(id: string, versao: string | null, dono?: string) {
  const r = await carregarPost(id, dono);
  if (!r) return null;
  const versaoId = Number(versao);
  const v = Number.isInteger(versaoId) && versaoId > 0 ? await lerVersao(id, versaoId) : null;
  return {
    id: r.post.id,
    daVersao: !!v,
    titulo: v?.titulo ?? r.post.titulo,
    capa: v?.capa ?? r.post.capa,
    html: sanitizePostHtml(v?.html ?? r.post.html),
    tipo: r.post.tipo,
    status: r.post.status,
  };
}
export type DadosPrevia = NonNullable<Awaited<ReturnType<typeof dadosPrevia>>>;
