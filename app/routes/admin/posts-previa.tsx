// Prévia de uma matéria (e de uma versão antiga) dentro do painel.
// Nunca é uma página pública que dependa de sessão (o cache da CDN): fica em /admin, que é sempre no-store e noindex.
import { data } from "react-router";
import type { Route } from "./+types/posts-previa";
import { PreviaMateria } from "~/components/admin/PreviaMateria";
import { adminMeta } from "~/lib/admin-meta";
import { dadosPrevia } from "~/server/admin/posts-previa.server";
import { requireAdmin } from "~/server/auth/viewer.server";

export const meta = () => adminMeta("Prévia");

export async function loader({ request, params }: Route.LoaderArgs) {
  await requireAdmin(request);
  const p = await dadosPrevia(params.id, new URL(request.url).searchParams.get("versao"));
  if (!p) throw data("Post não encontrado", { status: 404 });
  return p;
}

export default function PreviaPost({ loaderData }: Route.ComponentProps) {
  return <PreviaMateria p={loaderData} />;
}
