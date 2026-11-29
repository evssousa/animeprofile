// Andamento de uma execução da importação (a tela consulta a cada 1,5 s enquanto roda).
import type { Route } from "./+types/importacao-estado";
import { requireAdmin } from "~/server/auth/viewer.server";
import { estado } from "~/server/importacao/runner.server";

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  const run = Number(new URL(request.url).searchParams.get("run"));
  const e = Number.isInteger(run) && run > 0 ? await estado(run) : null;
  return Response.json(e, { status: e ? 200 : 404, headers: { "Cache-Control": "no-store" } });
}
