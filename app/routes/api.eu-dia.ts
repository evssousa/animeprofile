// "Seu dia" da home: baú do check-in, missões e próximo pacote de quem está logado. Só leitura e sem cache (o HTML da home é igual para todos).
// Sistema fechado para a conta vem como null e o bloco dele não aparece.
import type { Route } from "./+types/api.eu-dia";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";
import { estadoCheckin } from "~/server/economia/checkin.server";
import { resumoMissoes } from "~/server/missoes/estado.server";
import { sistemaAbertoPara } from "~/server/sistemas/sistemas.server";
import { metaPacote } from "~/server/stickers/pacotes.server";

const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };

async function montar(request: Request, userId: string) {
  const [checkin, missoes, figurinhas] = await Promise.all([sistemaAbertoPara(request, "checkin"), sistemaAbertoPara(request, "missoes"), sistemaAbertoPara(request, "figurinhas")]);
  const [c, m, pacote] = await Promise.all([checkin ? estadoCheckin(userId) : null, missoes ? resumoMissoes(userId) : null, figurinhas ? metaPacote(userId) : null]);
  return {
    checkin: c && { feito: c.jaFeito, coins: c.premio.coins, sequencia: c.sequencia, amanha: c.amanha.coins, proxima: c.proxima },
    missoes: m && { prontas: m.prontas, apRestante: m.apRestante, feitas: m.diariasFeitas, total: m.diariasTotal },
    pacote,
  };
}
export type SeuDiaDados = Awaited<ReturnType<typeof montar>>;

export async function loader({ request }: Route.LoaderArgs) {
  const u = await obterUsuarioLogado(request);
  if (!u) return Response.json({ logado: false }, { headers });
  return Response.json({ logado: true, dia: await montar(request, u.userId) }, { headers });
}
