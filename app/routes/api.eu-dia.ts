// "Seu dia" da home: baú do check-in, missões e próximo pacote de quem está logado. Só leitura e sem cache (o HTML da home é igual para todos).
// Sistema fechado para a conta vem como null e o bloco dele não aparece.
import type { Route } from "./+types/api.eu-dia";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";
import { montarDia } from "~/server/economia/dia.server";

const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };

export type { SeuDiaDados } from "~/server/economia/dia.server";

export async function loader({ request }: Route.LoaderArgs) {
  const u = await obterUsuarioLogado(request);
  if (!u) return Response.json({ logado: false }, { headers });
  return Response.json({ logado: true, dia: await montarDia(request, u.userId) }, { headers });
}
