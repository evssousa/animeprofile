// "@ disponível?" enquanto a pessoa digita (GET /configuracoes/username?u=). Só para quem está logado; 30 consultas por minuto por conta.
import type { Route } from "./+types/configuracoes-username";
import { exigirUsuario } from "~/server/auth/usuario.server";
import { conferirUsername } from "~/server/perfil/perfil.server";

const recentes = new Map<string, number[]>();

export async function loader({ request }: Route.LoaderArgs) {
  const u = await exigirUsuario(request);
  const agora = Date.now();
  const lista = (recentes.get(u.userId) ?? []).filter((t) => agora - t < 60_000);
  if (lista.length >= 30) return Response.json({ ok: false, motivo: "Muitas consultas. Espere um pouco." }, { status: 429, headers: { "Cache-Control": "no-store" } });
  lista.push(agora);
  recentes.set(u.userId, lista);
  const q = new URL(request.url).searchParams.get("u") ?? "";
  return Response.json(await conferirUsername(u.userId, q.slice(0, 40)), { headers: { "Cache-Control": "no-store" } });
}
