// O que depende da conta no perfil público, que é cacheável: GET /api/eu/perfil devolve os ids dos meus animes favoritos (para
// "favoritos iguais aos seus"); POST intent=conquistas&ids=<a,b> guarda as conquistas que mostro. docs/plano-coluna-perfil.md.
import { z } from "zod";
import type { Route } from "./+types/api.eu-perfil";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";
import { sameOrigin } from "~/server/http.server";
import { fixarConquistas, meusFavoritos } from "~/server/perfil/conquistas.server";
import { exigirSistemaApi } from "~/server/sistemas/sistemas.server";

const HEADERS = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };
const erro = (msg: string, status: number) => Response.json({ ok: false, erro: msg }, { status, headers: HEADERS });

export async function loader({ request }: Route.LoaderArgs) {
  await exigirSistemaApi(request, "perfil");
  const u = await obterUsuarioLogado(request);
  return Response.json({ ok: true, logado: !!u, favoritos: u ? await meusFavoritos(u.userId) : [] }, { headers: HEADERS });
}

const Pedido = z.object({ intent: z.literal("conquistas"), ids: z.string().max(400) });

export async function action({ request }: Route.ActionArgs) {
  await exigirSistemaApi(request, "perfil");
  if (!sameOrigin(request)) return erro("Origem inválida.", 403);
  const u = await obterUsuarioLogado(request);
  if (!u) return erro("Entre na sua conta para continuar.", 401);
  const p = Pedido.safeParse(Object.fromEntries(await request.formData()));
  if (!p.success) return erro("Pedido inválido.", 400);
  try {
    const r = await fixarConquistas(u.userId, p.data.ids.split(",").filter(Boolean));
    return Response.json(r, { status: r.ok ? 200 : 409, headers: HEADERS });
  } catch (e) {
    console.error(`[perfil] /api/eu/perfil: ${String((e as Error)?.message ?? e).slice(0, 160)}`);
    return erro("Não deu agora. Tente de novo.", 500);
  }
}
