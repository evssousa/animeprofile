// O dia de quem está logado: check-in, missões e próximo pacote. Sistema fechado para a conta vem como null.
import { estadoCheckin } from "./checkin.server";
import { resumoMissoes } from "../missoes/estado.server";
import { sistemaAbertoPara } from "../sistemas/sistemas.server";
import { metaPacote } from "../stickers/pacotes.server";

export async function montarDia(request: Request, userId: string) {
  const [checkin, missoes, figurinhas] = await Promise.all([sistemaAbertoPara(request, "checkin"), sistemaAbertoPara(request, "missoes"), sistemaAbertoPara(request, "figurinhas")]);
  const [c, m, pacote] = await Promise.all([checkin ? estadoCheckin(userId) : null, missoes ? resumoMissoes(userId) : null, figurinhas ? metaPacote(userId) : null]);
  return {
    checkin: c && { feito: c.jaFeito, coins: c.premio.coins, sequencia: c.sequencia, amanha: c.amanha.coins, proxima: c.proxima },
    missoes: m && { prontas: m.prontas, apRestante: m.apRestante, feitas: m.diariasFeitas, total: m.diariasTotal },
    pacote,
  };
}
export type SeuDiaDados = Awaited<ReturnType<typeof montarDia>>;
