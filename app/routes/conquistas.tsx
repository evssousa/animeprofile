// Conquistas (/conquistas): as medalhas em trilhas, o que falta para cada uma e os emblemas de data. Só leitura; no-store e noindex.
// docs/plano-conquistas.md.
import type { Route } from "./+types/conquistas";
import { ConquistasTela } from "~/components/conquistas/ConquistasTela";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";
import { paginaConquistas } from "~/server/perfil/pagina-conquistas.server";
import { portaoSistema } from "~/server/sistemas/sistemas.server";

export const meta = () => [{ title: "Conquistas | Anime Profile" }, { name: "robots", content: "noindex, nofollow" }];

export async function loader({ request }: Route.LoaderArgs) {
  await portaoSistema(request, "missoes");
  const u = await obterUsuarioLogado(request);
  return { sessao: Boolean(u), pagina: await paginaConquistas(u?.userId ?? null) };
}

export default function Conquistas({ loaderData }: Route.ComponentProps) {
  return <ConquistasTela sessao={loaderData.sessao} p={loaderData.pagina} />;
}
