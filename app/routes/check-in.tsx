// Check-in diário (/check-in): resgate uma vez por dia, sequência, saves e o calendário do ciclo de 30 dias.
// Só para quem tem conta (a página é no-store e noindex). Tudo é decidido no servidor: o navegador manda só a intenção.
import { data } from "react-router";
import { z } from "zod";
import type { Route } from "./+types/check-in";
import { CheckinTela } from "~/components/economia/CheckinTela";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";
import { invalidar } from "~/server/cache.server";
import { ErroEconomia } from "~/server/economia/carteira.server";
import { comprarSave, estadoCheckin, fazerCheckin, previaCheckin } from "~/server/economia/checkin.server";
import { sameOrigin } from "~/server/http.server";
import { topSequencias } from "~/server/ranking/sequencias.server";
import { portaoSistema } from "~/server/sistemas/sistemas.server";

export const meta = () => [{ title: "Check-in diário | Anime Profile" }, { name: "robots", content: "noindex, nofollow" }];

export async function loader({ request }: Route.LoaderArgs) {
  await portaoSistema(request, "checkin");
  const u = await obterUsuarioLogado(request);
  const top = await topSequencias(request, u?.userId ?? null);
  if (!u) return { sessao: false as const, previa: await previaCheckin(), top };
  return { sessao: true as const, estado: await estadoCheckin(u.userId), top };
}

const Pedido = z.object({ intent: z.enum(["resgatar", "comprar-save"]), pedido: z.string().uuid().optional() });

export async function action({ request }: Route.ActionArgs) {
  await portaoSistema(request, "checkin");
  const u = await obterUsuarioLogado(request);
  if (!u) throw data("Entre para continuar", { status: 401 });
  if (!sameOrigin(request)) throw data("Origem inválida", { status: 403 });
  const p = Pedido.safeParse(Object.fromEntries(await request.formData()));
  if (!p.success) return data({ erro: "Pedido inválido." }, { status: 400 });
  try {
    if (p.data.intent === "resgatar") {
      const r = await fazerCheckin(u.userId);
      invalidar("ranking:checkin:geral"); // o Top sequências da própria tela já sai com o dia de hoje
      return { ok: true as const, intent: "resgatar" as const, resultado: r.resultado, estado: await estadoCheckin(u.userId) };
    }
    if (!p.data.pedido) return data({ erro: "Pedido inválido." }, { status: 400 });
    await comprarSave(u.userId, p.data.pedido);
    return { ok: true as const, intent: "comprar-save" as const, estado: await estadoCheckin(u.userId) };
  } catch (e) {
    if (e instanceof ErroEconomia) return data({ erro: e.message }, { status: e.status });
    console.error(`[check-in] ${String((e as Error)?.message ?? e).slice(0, 200)}`);
    return data({ erro: "Não foi possível registrar o check-in. Tente de novo." }, { status: 500 });
  }
}

export default function CheckIn({ loaderData }: Route.ComponentProps) {
  return <CheckinTela inicial={loaderData.sessao ? loaderData.estado : null} previa={loaderData.sessao ? null : loaderData.previa} top={loaderData.top} />;
}
