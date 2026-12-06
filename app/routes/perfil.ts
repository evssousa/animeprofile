// /perfil: leva ao perfil público de quem está logado (ou às configurações, se ainda não tem @).
import { redirect } from "react-router";
import type { Route } from "./+types/perfil";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";

export async function loader({ request }: Route.LoaderArgs) {
  const u = await obterUsuarioLogado(request);
  if (!u) throw redirect("/login?redirect=/perfil");
  throw redirect(u.username ? `/u/${u.username}` : "/configuracoes");
}
