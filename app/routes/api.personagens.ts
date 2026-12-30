// Mais personagens da ficha do anime (GET /api/personagens?anime=&pagina=). Público e igual para todos: a CDN pode guardar.
import type { Route } from "./+types/api.personagens";
import { maisPersonagens } from "~/server/anime/characters.server";
import { canFetchRemote } from "~/server/anime/remote-guard.server";

export async function loader({ request }: Route.LoaderArgs) {
  const sp = new URL(request.url).searchParams;
  const falha = (status: number) => Response.json({ erro: true }, { status, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
  try {
    const r = await maisPersonagens(Number(sp.get("anime")), Number(sp.get("pagina")), () => canFetchRemote(request));
    if (!r) return falha(404);
    return Response.json(r, { headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400", "X-Robots-Tag": "noindex" } });
  } catch (e) {
    console.error(`[personagens] ${String((e as Error)?.message ?? e).slice(0, 120)}`);
    return falha(503);
  }
}
