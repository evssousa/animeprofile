// Download das compras do site antigo, com os mesmos filtros da tela Receita. Só admin.
import type { Route } from "./+types/receita-csv";
import { csvCompras, lerFiltros } from "~/server/admin/receita-historico.server";
import { requireAdmin } from "~/server/auth/viewer.server";

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  return new Response(await csvCompras(lerFiltros(new URL(request.url).searchParams)), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="compras-site-antigo.csv"', "Cache-Control": "no-store" },
  });
}
