// Salvar uma notícia ou artigo (GET ?post=<id> diz se está salvo; POST post=<id>&ligar=1|0 salva ou tira). Só para quem está logado.
import type { Route } from "./+types/api.salvar";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";
import { sameOrigin } from "~/server/http.server";
import { alternarMateria, materiaSalva } from "~/server/perfil/salvos.server";
import { exigirSistemaApi } from "~/server/sistemas/sistemas.server";

const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };
const ID = /^[0-9a-f-]{36}$/;

export async function loader({ request }: Route.LoaderArgs) {
  await exigirSistemaApi(request, "salvos");
  const u = await obterUsuarioLogado(request);
  const id = new URL(request.url).searchParams.get("post") ?? "";
  if (!u || !ID.test(id)) return Response.json({ logado: !!u, salvo: false }, { headers });
  return Response.json({ logado: true, salvo: await materiaSalva(u.userId, id) }, { headers });
}

export async function action({ request }: Route.ActionArgs) {
  await exigirSistemaApi(request, "salvos");
  const u = await obterUsuarioLogado(request);
  if (!u) return Response.json({ ok: false, erro: "Entre na sua conta para salvar." }, { status: 401, headers });
  if (!sameOrigin(request)) return Response.json({ ok: false, erro: "Origem inválida." }, { status: 403, headers });
  const f = await request.formData();
  const id = String(f.get("post") ?? "");
  if (!ID.test(id)) return Response.json({ ok: false, erro: "Matéria inválida." }, { status: 400, headers });
  const salvo = await alternarMateria(u.userId, id, f.get("ligar") !== "0");
  return salvo === null ? Response.json({ ok: false, erro: "Matéria não encontrada." }, { status: 404, headers }) : Response.json({ ok: true, salvo }, { headers });
}
