// "@ disponível?" na tela de cadastro (GET /api/cadastro/usuario?u=). 30 consultas por minuto por rede; só com o cadastro aberto.
import type { Route } from "./+types/api.cadastro-usuario";
import { motivoUsernameInvalido } from "~/lib/username";
import { cadastroAberto, sugerirLivre, usernameOcupado } from "~/server/auth/cadastro.server";
import { hash16 } from "~/server/auth/senha.server";
import { clientIp } from "~/server/http.server";

const recentes = new Map<string, number[]>();
const resposta = (corpo: unknown, status = 200) => Response.json(corpo, { status, headers: { "Cache-Control": "no-store" } });

export async function loader({ request }: Route.LoaderArgs) {
  if (!(await cadastroAberto(request))) return resposta({ ok: false, motivo: "Cadastro fechado." }, 404);
  const chave = hash16(clientIp(request) || "local");
  const agora = Date.now();
  const lista = (recentes.get(chave) ?? []).filter((t) => agora - t < 60_000);
  if (lista.length >= 30) return resposta({ ok: false, motivo: "Muitas consultas. Espere um pouco." }, 429);
  lista.push(agora);
  if (recentes.size > 5000) recentes.clear();
  recentes.set(chave, lista);

  const u = (new URL(request.url).searchParams.get("u") ?? "").trim().replace(/^@/, "").toLowerCase().slice(0, 40);
  const motivo = motivoUsernameInvalido(u);
  if (motivo) return resposta({ ok: false, motivo: `Não vale: ${motivo}.` });
  return resposta((await usernameOcupado(u)) ? { ok: false, motivo: "Esse @ já está em uso.", sugestao: await sugerirLivre(u) } : { ok: true });
}
