// Baixar meus dados (GET /configuracoes/dados): JSON com o que o site guarda da conta, sem o hash da senha.
import type { Route } from "./+types/configuracoes-dados";
import { exigirUsuario } from "~/server/auth/usuario.server";
import { exportarDados } from "~/server/perfil/perfil.server";

export async function loader({ request }: Route.LoaderArgs) {
  const u = await exigirUsuario(request);
  return new Response(JSON.stringify(await exportarDados(u.userId), null, 2), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": 'attachment; filename="meus-dados-animeprofile.json"', "Cache-Control": "no-store" },
  });
}
