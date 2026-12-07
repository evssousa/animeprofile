// Prévia do "Sobre mim" (POST /configuracoes/previa, corpo `texto`): o mesmo Markdown→HTML do perfil público, montado no servidor.
import type { Route } from "./+types/configuracoes-previa";
import { markdownToHtml } from "~/server/blog/markdown.server";
import { exigirUsuario } from "~/server/auth/usuario.server";
import { LIMITES } from "~/lib/perfil/validar";

export async function action({ request }: Route.ActionArgs) {
  await exigirUsuario(request);
  const f = await request.formData();
  const texto = String(f.get("texto") ?? "").replace(/\r\n/g, "\n").trim();
  if (texto.length > LIMITES.sobre) return Response.json({ erro: "Texto grande demais." }, { status: 400, headers: { "Cache-Control": "no-store" } });
  return Response.json({ html: texto ? markdownToHtml(texto) : "" }, { headers: { "Cache-Control": "no-store" } });
}

export const loader = () => new Response("Método não permitido", { status: 405 });
