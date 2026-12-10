// Missões de quem está logado. GET: o estado (`?resumo=1`: só o resumo leve). POST: `inicio`/`fim` do cronômetro de leitura.
// Sem cache; tudo (prêmio, tempo, limites) é decidido no servidor. Os resgates não passam por aqui (vão pela página /missoes).
import { data } from "react-router";
import { z } from "zod";
import type { Route } from "./+types/api.eu-missoes";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";
import { lerConfig } from "~/server/economia/config.server";
import { sameOrigin } from "~/server/http.server";
import { estadoMissoes, resumoMissoes } from "~/server/missoes/estado.server";
import { concluirCronometro, iniciarCronometro } from "~/server/missoes/progresso.server";
import { exigirSistemaApi } from "~/server/sistemas/sistemas.server";

const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };

// Pedidos por minuto por conta (janela de 60 s, em memória do processo).
const janela = new Map<string, number[]>();
async function estourou(userId: string, agora: number): Promise<boolean> {
  const limite = (await lerConfig())["missoes.limite_minuto"];
  const recentes = (janela.get(userId) ?? []).filter((t) => agora - t < 60_000);
  recentes.push(agora);
  janela.set(userId, recentes);
  if (janela.size > 5000) for (const [k, v] of janela) if (!v.some((t) => agora - t < 60_000)) janela.delete(k);
  return recentes.length > limite;
}

export async function loader({ request }: Route.LoaderArgs) {
  await exigirSistemaApi(request, "missoes");
  const u = await obterUsuarioLogado(request);
  if (!u) return Response.json({ logado: false }, { headers });
  if (await estourou(u.userId, Date.now())) return Response.json({ erro: "Muitos pedidos. Espere um pouco." }, { status: 429, headers });
  const resumo = new URL(request.url).searchParams.get("resumo");
  return Response.json({ logado: true, ...(resumo ? { resumo: await resumoMissoes(u.userId) } : { estado: await estadoMissoes(u.userId) }) }, { headers });
}

const Corpo = z.object({
  intent: z.enum(["inicio", "fim"]),
  tipo: z.literal("ler_materia"),
  ref: z.string().regex(/^[A-Za-z0-9_.:-]{1,64}$/),
});

export async function action({ request }: Route.ActionArgs) {
  await exigirSistemaApi(request, "missoes");
  const u = await obterUsuarioLogado(request);
  if (!u) throw data("Entre para continuar", { status: 401 });
  if (!sameOrigin(request)) throw data("Origem inválida", { status: 403 });
  const p = Corpo.safeParse(await request.json().catch(() => null));
  if (!p.success) return Response.json({ erro: "Pedido inválido." }, { status: 400, headers });
  if (await estourou(u.userId, Date.now())) return Response.json({ erro: "Muitos pedidos. Espere um pouco." }, { status: 429, headers });
  if (p.data.intent === "inicio") return Response.json({ ok: await iniciarCronometro(u.userId, p.data.tipo, p.data.ref) }, { headers });
  return Response.json({ ok: true, ...(await concluirCronometro(u.userId, p.data.tipo, p.data.ref)) }, { headers });
}
