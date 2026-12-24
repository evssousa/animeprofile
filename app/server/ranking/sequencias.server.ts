// "Top sequências" do check-in: as 5 maiores sequências vivas, da mesma consulta do Ranking (check-in, geral).
// Segue o sistema Ranking; nunca derruba a página. O navegador recebe o @, nunca o id da conta.
import { filtrarVisual } from "~/lib/loja/recursos";
import { hasDatabase } from "../db.server";
import { recursosAbertos } from "../loja/recursos.server";
import { visuaisDe, type VisualConta } from "../loja/visual.server";
import { sistemaAbertoPara } from "../sistemas/sistemas.server";
import { topRanking } from "./ranking.server";

export type TopSequencia = { username: string; nome: string; avatar: string | null; dias: number; posicao: number; voce: boolean; visual: VisualConta | null };

export async function topSequencias(request: Request, eu: string | null): Promise<TopSequencia[]> {
  try {
    if (!hasDatabase() || !(await sistemaAbertoPara(request, "ranking"))) return [];
    const top = (await topRanking({ metrica: "checkin", periodo: "geral", escopo: "todos" }, eu)).slice(0, 5);
    if (top.length < 5) return []; // com menos de 5 a faixa ficaria com espaço sobrando
    const abertos = await recursosAbertos(request);
    const visuais: Record<string, VisualConta> = abertos.size ? await visuaisDe(top.map((l) => l.id)).catch(() => ({})) : {};
    return top.map((l) => ({ username: l.username, nome: l.nome, avatar: l.avatar, dias: l.valor, posicao: l.posicao, voce: l.id === eu, visual: visuais[l.id] ? filtrarVisual(visuais[l.id], abertos) : null }));
  } catch (e) {
    console.error(`[check-in] top sequências: ${String((e as Error)?.message ?? e).slice(0, 200)}`);
    return [];
  }
}
