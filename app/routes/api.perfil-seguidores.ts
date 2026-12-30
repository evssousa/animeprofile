// Listas de seguidores, seguindo e amigos de um perfil: só para quem está logado, paginadas e sem cache (o HTML do
// perfil não leva lista nenhuma para robôs). GET /api/perfil/:username/seguidores?aba=&pagina=
import type { Route } from "./+types/api.perfil-seguidores";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";
import { recursosAbertos } from "~/server/loja/recursos.server";
import { exigirSistemaApi } from "~/server/sistemas/sistemas.server";
import { ABAS_LISTA, contaPorUsername, listar, type AbaLista } from "~/server/social/seguir.server";

const HEADERS = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };

export async function loader({ request, params }: Route.LoaderArgs) {
  await exigirSistemaApi(request, "amigos");
  const u = await obterUsuarioLogado(request);
  if (!u) return Response.json({ ok: false, erro: "Entre para ver quem segue quem." }, { status: 401, headers: HEADERS });
  const dono = await contaPorUsername(params.username ?? "");
  if (!dono || !dono.ativo) return Response.json({ ok: false, erro: "Não encontramos essa pessoa." }, { status: 404, headers: HEADERS });
  const busca = new URL(request.url).searchParams;
  const aba = ABAS_LISTA.find((a) => a === busca.get("aba")) ?? ("seguidores" satisfies AbaLista);
  return Response.json({ ok: true, ...(await listar(u.userId, dono, aba, Number(busca.get("pagina") ?? 0), await recursosAbertos(request))) }, { headers: HEADERS });
}
