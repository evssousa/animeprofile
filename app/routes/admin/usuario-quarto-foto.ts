// Foto do quarto de um usuário na prévia do painel (POST /admin/users/:id/quarto/foto): a mesma da rota do usuário, mas do admin e do usuário da URL.
// docs/plano-quarto-otaku.md, entrega 6, passo 100.
import { data } from "react-router";
import type { Route } from "./+types/usuario-quarto-foto";
import { receberFotoDoQuarto } from "~/server/mundo/foto-quarto.server";
import { requireAdmin } from "~/server/auth/viewer.server";
import { usuarioParaPrevia } from "~/server/mundo/usuario.server";

export async function action({ request, params }: Route.ActionArgs) {
  await requireAdmin(request);
  const alvo = await usuarioParaPrevia(params.id);
  if (!alvo) throw data("Usuário não encontrado", { status: 404 });
  return receberFotoDoQuarto(request, alvo.id);
}
