// Foto do quarto do usuário logado (POST /quarto/foto), tirada no navegador depois de salvar. Só de recurso. Com o login fechado, 403.
// docs/plano-quarto-otaku.md, entrega 6, passo 100.
import type { Route } from "./+types/quarto-foto";
import { exigirUsuario } from "~/server/auth/usuario.server";
import { receberFotoDoQuarto } from "~/server/mundo/foto-quarto.server";

export async function action({ request }: Route.ActionArgs) {
  const u = await exigirUsuario(request);
  return receberFotoDoQuarto(request, u.userId);
}
