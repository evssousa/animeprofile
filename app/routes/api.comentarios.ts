// API dos comentários das matérias (/api/comentarios). Provisória (fatia 1): só o portão do sistema; a escrita entra nas próximas fatias.
import type { Route } from "./+types/api.comentarios";
import { exigirSistemaApi } from "~/server/sistemas/sistemas.server";

const emBreve = () => Response.json({ ok: false, erro: "Em breve." }, { status: 404, headers: { "Cache-Control": "no-store" } });

export async function loader({ request }: Route.LoaderArgs) {
  await exigirSistemaApi(request, "comentarios");
  return emBreve();
}

export async function action({ request }: Route.ActionArgs) {
  await exigirSistemaApi(request, "comentarios");
  return emBreve();
}
