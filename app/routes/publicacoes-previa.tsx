// Prévia de uma publicação do autor (/publicacoes/:id/previa), com ?versao= para uma versão antiga. Só as da conta logada; noindex e sem cache.
import { data } from "react-router";
import type { Route } from "./+types/publicacoes-previa";
import { PreviaMateria } from "~/components/admin/PreviaMateria";
import { Pagina } from "~/components/layout/Pagina";
import { dadosPrevia } from "~/server/admin/posts-previa.server";
import { requireAutor } from "~/server/auth/viewer.server";

export const meta = () => [{ title: "Prévia | Anime Profile" }, { name: "robots", content: "noindex, nofollow" }];

export async function loader({ request, params }: Route.LoaderArgs) {
  const v = await requireAutor(request);
  const p = await dadosPrevia(params.id, new URL(request.url).searchParams.get("versao"), v.id);
  if (!p) throw data("Publicação não encontrada", { status: 404 });
  return p;
}

export default function PreviaPublicacao({ loaderData }: Route.ComponentProps) {
  return (
    <Pagina>
      <PreviaMateria p={loaderData} base="/publicacoes" />
    </Pagina>
  );
}
