// Dados da janela de boas-vindas (docs/plano-pessoas.md). Só com conta.
// GET: animes para escolher e os já favoritos · ?q= busca no catálogo · ?pessoas=1 quem combina e quem acabou de chegar.
import type { Route } from "./+types/api.eu-boas-vindas";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";
import { animesParaEscolher, pessoasDaChegada, procurarParaEscolher } from "~/server/social/chegada.server";
import { recursosAbertos } from "~/server/loja/recursos.server";
import { abertoParaConta } from "~/server/missoes/catalogo.server";

const HEADERS = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };

export async function loader({ request }: Route.LoaderArgs) {
  const u = await obterUsuarioLogado(request);
  if (!u) return Response.json({ logado: false }, { headers: HEADERS });
  const sp = new URL(request.url).searchParams;
  if (sp.has("q")) return Response.json({ logado: true, animes: await procurarParaEscolher((sp.get("q") ?? "").trim().slice(0, 80)) }, { headers: HEADERS });
  if (sp.has("pessoas")) {
    const pessoas = (await abertoParaConta(u.userId, "amigos")) ? await pessoasDaChegada(u.userId, await recursosAbertos(request)) : [];
    return Response.json({ logado: true, pessoas }, { headers: HEADERS });
  }
  return Response.json({ logado: true, nome: u.nome || u.username, username: u.username, ...(await animesParaEscolher(u.userId)) }, { headers: HEADERS });
}
