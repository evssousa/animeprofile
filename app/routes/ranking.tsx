// Ranking (/ranking, docs/plano-ranking.md): XP, check-in e poder da coleção, por semana, mês ou geral. Visitante vê o ranking;
// quem tem conta vê também a própria posição. Filtros no endereço; a página é no-store (server-app.js) e noindex.
import type { Route } from "./+types/ranking";
import { RankingTela } from "~/components/ranking/RankingTela";
import { lerFiltros } from "~/lib/ranking";
import { proximaViradaSemana } from "~/lib/missoes/regras";
import { filtrarVisual } from "~/lib/loja/recursos";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";
import { hasDatabase } from "~/server/db.server";
import { lerConfig } from "~/server/economia/config.server";
import { recursosAbertos } from "~/server/loja/recursos.server";
import { visuaisDe, type VisualConta } from "~/server/loja/visual.server";
import { abertoParaConta } from "~/server/missoes/catalogo.server";
import { minhaPosicao, topRanking } from "~/server/ranking/ranking.server";
import { portaoSistema } from "~/server/sistemas/sistemas.server";

export const meta = () => [{ title: "Ranking | Anime Profile" }, { name: "robots", content: "noindex, nofollow" }];

export async function loader({ request }: Route.LoaderArgs) {
  await portaoSistema(request, "ranking");
  const u = await obterUsuarioLogado(request);
  const seguirAberto = u ? await abertoParaConta(u.userId, "amigos").catch(() => false) : false;
  const f = lerFiltros(new URL(request.url).searchParams);
  if (f.escopo === "seguindo" && !seguirAberto) f.escopo = "todos";
  const viradaSemana = proximaViradaSemana(new Date(), hasDatabase() ? (await lerConfig())["checkin.virada_hora"] : 12);
  if (!hasDatabase()) return { f, linhas: [], eu: null, total: 0, visuais: {}, logado: Boolean(u), seguirAberto, viradaSemana };
  const [top, pos] = await Promise.all([topRanking(f, u?.userId ?? null), minhaPosicao(f, u?.userId ?? "")]);
  const abertos = await recursosAbertos(request);
  const brutos = abertos.size && top.length ? await visuaisDe(top.map((l) => l.id)).catch(() => ({}) as Record<string, VisualConta>) : {};
  // O navegador recebe o @, nunca o id da conta.
  const visuais = Object.fromEntries(top.filter((l) => brutos[l.id]).map((l) => [l.username, filtrarVisual(brutos[l.id], abertos)]));
  const linhas = top.map(({ id, ...l }) => ({ ...l, voce: id === u?.userId }));
  return { f, linhas, eu: u ? pos : null, total: pos.total, visuais, logado: Boolean(u), seguirAberto, viradaSemana };
}

export default function Ranking({ loaderData }: Route.ComponentProps) {
  return <RankingTela {...loaderData} />;
}
