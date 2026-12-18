// Biblioteca de mídias do editor (GET /admin/posts/midias?q=&pagina=&anime=): imagens já usadas nas matérias. Admin, ou autor em /publicacoes/midias.
import type { Route } from "./+types/posts-midias";
import { requireEditor } from "~/server/auth/viewer.server";
import { listarMidias } from "~/server/admin/midias.server";

export async function loader({ request }: Route.LoaderArgs) {
  const { dono } = await requireEditor(request);
  const sp = new URL(request.url).searchParams;
  const cab = { headers: { "Cache-Control": "no-store" } };
  try {
    const r = await listarMidias({ q: sp.get("q") ?? "", pagina: Number(sp.get("pagina")) || 0, anime: Number(sp.get("anime")) || null, dono });
    return Response.json(r, cab);
  } catch {
    return Response.json({ itens: [], mais: false, erro: true }, { ...cab, status: 500 });
  }
}
