// Missões (/missoes): diárias, semanais e únicas que dão AP Coins e XP. Só para quem tem conta (a página é no-store e noindex).
// Tudo é decidido no servidor: o navegador manda só a intenção. docs/plano-missoes.md.
import { data } from "react-router";
import { z } from "zod";
import type { Route } from "./+types/missoes";
import { MissoesTela } from "~/components/missoes/MissoesTela";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";
import { ErroEconomia } from "~/server/economia/carteira.server";
import { sameOrigin } from "~/server/http.server";
import { estadoMissoes, previaMissoes } from "~/server/missoes/estado.server";
import { resgatarBonus, resgatarMissao, resgatarTodas } from "~/server/missoes/resgate.server";
import { metaPacote } from "~/server/stickers/pacotes.server";
import { portaoSistema } from "~/server/sistemas/sistemas.server";

export const meta = () => [{ title: "Missões | Anime Profile" }, { name: "robots", content: "noindex, nofollow" }];

export async function loader({ request }: Route.LoaderArgs) {
  await portaoSistema(request, "missoes");
  const u = await obterUsuarioLogado(request);
  if (!u) return { sessao: false as const, previa: await previaMissoes() };
  return { sessao: true as const, estado: await estadoMissoes(u.userId), pacote: await metaPacote(u.userId) };
}

const Pedido = z.object({
  intent: z.enum(["resgatar", "resgatar-todas", "bonus"]),
  code: z.string().regex(/^[a-z0-9_]{3,40}$/).optional(),
});

export async function action({ request }: Route.ActionArgs) {
  await portaoSistema(request, "missoes");
  const u = await obterUsuarioLogado(request);
  if (!u) throw data("Entre para continuar", { status: 401 });
  if (!sameOrigin(request)) throw data("Origem inválida", { status: 403 });
  const p = Pedido.safeParse(Object.fromEntries(await request.formData()));
  if (!p.success) return data({ erro: "Pedido inválido." }, { status: 400 });
  try {
    if (p.data.intent === "resgatar") {
      if (!p.data.code) return data({ erro: "Pedido inválido." }, { status: 400 });
      const r = await resgatarMissao(u.userId, p.data.code);
      return { ok: true as const, intent: "resgatar" as const, code: p.data.code, coins: r.resultado.coins, xp: r.resultado.xp, cortado: r.resultado.cortado };
    }
    if (p.data.intent === "bonus") {
      const r = await resgatarBonus(u.userId);
      return { ok: true as const, intent: "bonus" as const, coins: r.resultado.coins, xp: r.resultado.xp, cortado: r.resultado.cortado };
    }
    const r = await resgatarTodas(u.userId);
    if (r.feitas.length === 0 && r.erros.length > 0) return data({ erro: r.erros[0].erro }, { status: 409 });
    return { ok: true as const, intent: "resgatar-todas" as const, coins: r.coins, xp: r.xp, cortado: r.feitas.some((f) => f.cortado) };
  } catch (e) {
    if (e instanceof ErroEconomia) return data({ erro: e.message }, { status: e.status });
    console.error(`[missoes] ${String((e as Error)?.message ?? e).slice(0, 200)}`);
    return data({ erro: "Não foi possível resgatar agora. Tente de novo." }, { status: 500 });
  }
}

export default function Missoes({ loaderData }: Route.ComponentProps) {
  return <MissoesTela estado={loaderData.sessao ? loaderData.estado : null} previa={loaderData.sessao ? null : loaderData.previa} pacote={loaderData.sessao ? loaderData.pacote : null} />;
}
