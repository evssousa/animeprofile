// Favoritar e seguir um anime (GET ?anime=<id> diz o estado; POST anime=<id>&acao=favorito|seguir&ligar=1|0). Só com conta.
// A ficha do anime é igual para todos (fica no cache da CDN): os botões perguntam aqui no navegador.
import type { Route } from "./+types/api.eu-anime";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";
import { sameOrigin } from "~/server/http.server";
import { alternarFavorito, alternarSeguir, estadoAnime } from "~/server/anime/listas.server";
import { exigirSistemaApi } from "~/server/sistemas/sistemas.server";

const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };

function idDe(v: unknown): number | null {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 && n < 2_000_000_000 ? n : null;
}

export async function loader({ request }: Route.LoaderArgs) {
  await exigirSistemaApi(request, "animes-listas");
  const u = await obterUsuarioLogado(request);
  const id = idDe(new URL(request.url).searchParams.get("anime"));
  if (!u || !id) return Response.json({ logado: !!u, favorito: false, seguindo: false }, { headers });
  return Response.json({ logado: true, ...(await estadoAnime(u.userId, id)) }, { headers });
}

export async function action({ request }: Route.ActionArgs) {
  await exigirSistemaApi(request, "animes-listas");
  const u = await obterUsuarioLogado(request);
  if (!u) return Response.json({ ok: false, erro: "Entre na sua conta para continuar." }, { status: 401, headers });
  if (!sameOrigin(request)) return Response.json({ ok: false, erro: "Origem inválida." }, { status: 403, headers });
  const f = await request.formData();
  const id = idDe(f.get("anime"));
  const acao = String(f.get("acao") ?? "");
  if (!id || (acao !== "favorito" && acao !== "seguir")) return Response.json({ ok: false, erro: "Pedido inválido." }, { status: 400, headers });
  const ligar = f.get("ligar") !== "0";
  const r = acao === "favorito" ? await alternarFavorito(u.userId, id, ligar) : await alternarSeguir(u.userId, id, ligar);
  return Response.json(r, { status: r.ok ? 200 : 400, headers });
}
