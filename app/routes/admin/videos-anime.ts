// Miniatura do anime no painel de vídeos: manda para a arte do catálogo (banner ou capa).
import { redirect } from "react-router";
import { requireAdmin } from "~/server/auth/viewer.server";
import { imagensSteamParaPainel } from "~/video/fontes/steam.server";
import type { Route } from "./+types/videos-anime";

export async function loader({ request, params }: Route.LoaderArgs) {
  await requireAdmin(request);
  const a = await imagensSteamParaPainel(Number(params.id));
  if (!a?.arte) throw new Response("Sem arte", { status: 404 });
  return redirect(a.arte, { headers: { "Cache-Control": "private, max-age=3600" } });
}
