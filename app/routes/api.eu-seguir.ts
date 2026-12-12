// Minha relação com um @ (para o perfil, que é cacheável): GET /api/eu/seguir?de=<@>. POST: seguir, deixar, remover
// (seguidor), bloquear, desbloquear; devolve a relação nova. docs/plano-quarto-amizades-retorno.md.
import { z } from "zod";
import type { Route } from "./+types/api.eu-seguir";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";
import { sameOrigin } from "~/server/http.server";
import { exigirSistemaApi } from "~/server/sistemas/sistemas.server";
import { bloquear, desbloquear } from "~/server/social/bloqueio.server";
import { contaPorUsername, deixarDeSeguir, estadoDaRelacao, removerSeguidor, seguir } from "~/server/social/seguir.server";

const HEADERS = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };
const erro = (msg: string, status: number) => Response.json({ ok: false, erro: msg }, { status, headers: HEADERS });

export async function loader({ request }: Route.LoaderArgs) {
  await exigirSistemaApi(request, "amigos");
  const u = await obterUsuarioLogado(request);
  if (!u) return Response.json({ ok: true, logado: false }, { headers: HEADERS });
  const alvo = await contaPorUsername(new URL(request.url).searchParams.get("de") ?? "");
  if (!alvo || !alvo.ativo) return erro("Não encontramos essa pessoa.", 404);
  return Response.json({ ok: true, logado: true, estado: await estadoDaRelacao(u.userId, alvo) }, { headers: HEADERS });
}

const Pedido = z.object({ intent: z.enum(["seguir", "deixar", "remover", "bloquear", "desbloquear"]), para: z.string().max(40) });

export async function action({ request }: Route.ActionArgs) {
  await exigirSistemaApi(request, "amigos");
  if (!sameOrigin(request)) return erro("Origem inválida.", 403);
  const u = await obterUsuarioLogado(request);
  if (!u) return erro("Entre para seguir.", 401);
  const p = Pedido.safeParse(Object.fromEntries(await request.formData()));
  if (!p.success) return erro("Pedido inválido.", 400);
  try {
    const alvo = await contaPorUsername(p.data.para);
    if (!alvo || alvo.id === u.userId) return erro("Não encontramos essa pessoa.", 404);
    let virouAmigo = false;
    if (p.data.intent === "seguir") {
      const r = await seguir(u.userId, alvo.username);
      if (!r.ok) return erro(r.erro, 409);
      virouAmigo = r.virouAmigo;
    } else if (p.data.intent === "deixar") await deixarDeSeguir(u.userId, alvo.id);
    else if (p.data.intent === "remover") await removerSeguidor(u.userId, alvo.id);
    else if (p.data.intent === "bloquear") await bloquear(u.userId, alvo.id);
    else await desbloquear(u.userId, alvo.id);
    return Response.json({ ok: true, virouAmigo, estado: await estadoDaRelacao(u.userId, alvo) }, { headers: HEADERS });
  } catch (e) {
    console.error(`[amigos] /api/eu/seguir ${p.data.intent}: ${String((e as Error)?.message ?? e).slice(0, 160)}`);
    return erro("Não deu agora. Tente de novo.", 500);
  }
}
