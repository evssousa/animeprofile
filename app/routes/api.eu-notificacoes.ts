// Avisos de quem está logado. GET: lista (`?limite=8`, `?naoLidas=1`, `?tipo=pessoas|animes|premios`, `?antesDe=ISO`) ou só a contagem (`?contagem=1`).
// POST: marcar como lidos (`ids` ou `todas`). Sem cache; só a própria conta.
import { data } from "react-router";
import { z } from "zod";
import type { Route } from "./+types/api.eu-notificacoes";
import { ehCategoria } from "~/lib/notificacoes";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";
import { sameOrigin } from "~/server/http.server";
import { contarMensagens } from "~/server/mensagens/leitura.server";
import { abertoParaConta } from "~/server/missoes/catalogo.server";
import { contarNaoLidas, listarAvisos, marcarLidas } from "~/server/notificacoes/notificacoes.server";

const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };

export async function loader({ request }: Route.LoaderArgs) {
  const u = await obterUsuarioLogado(request);
  if (!u) return Response.json({ logado: false }, { headers });
  const q = new URL(request.url).searchParams;
  if (q.get("contagem")) {
    const mensagens = (await abertoParaConta(u.userId, "mensagens")) ? await contarMensagens(u.userId).catch(() => undefined) : undefined;
    return Response.json({ logado: true, naoLidas: await contarNaoLidas(u.userId), mensagens }, { headers });
  }
  const tipo = q.get("tipo");
  const r = await listarAvisos(u.userId, { naoLidas: q.get("naoLidas") === "1", categoria: ehCategoria(tipo) ? tipo : null, antesDe: q.get("antesDe") ?? undefined, limite: Number(q.get("limite")) || 30 });
  return Response.json({ logado: true, naoLidas: await contarNaoLidas(u.userId), ...r }, { headers });
}

const Corpo = z.object({ ids: z.array(z.string().max(40)).max(100).optional(), todas: z.boolean().optional() });

export async function action({ request }: Route.ActionArgs) {
  const u = await obterUsuarioLogado(request);
  if (!u) throw data("Entre para continuar", { status: 401 });
  if (!sameOrigin(request)) throw data("Origem inválida", { status: 403 });
  const p = Corpo.safeParse(await request.json().catch(() => null));
  if (!p.success) throw data("Pedido inválido", { status: 400 });
  await marcarLidas(u.userId, p.data.todas ? "todas" : (p.data.ids ?? []));
  return Response.json({ ok: true, naoLidas: await contarNaoLidas(u.userId) }, { headers });
}
