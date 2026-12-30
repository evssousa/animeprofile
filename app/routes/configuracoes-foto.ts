// Envio da foto e da capa do perfil (POST /configuracoes/foto, campo `tipo` = avatar|capa, `arquivo` com `corte`, ou `remover`).
import type { Route } from "./+types/configuracoes-foto";
import { lerCorte } from "~/lib/encaixe";
import { exigirUsuario } from "~/server/auth/usuario.server";
import { salvarFoto } from "~/server/perfil/perfil.server";

export async function action({ request }: Route.ActionArgs) {
  const u = await exigirUsuario(request);
  const f = await request.formData();
  const tipo = f.get("tipo") === "capa" ? "capa" : "avatar";
  const r = await salvarFoto(u.userId, tipo, f.get("remover") ? "remover" : f.get("arquivo"), lerCorte(f.get("corte")));
  return Response.json(r.ok ? { url: r.url } : { erro: r.erro }, { status: r.ok ? 200 : 400, headers: { "Cache-Control": "no-store" } });
}

export const loader = () => new Response("Método não permitido", { status: 405 });
