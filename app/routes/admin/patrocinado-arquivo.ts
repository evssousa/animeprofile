// Imagem privada de um pedido de matéria patrocinada (só o admin; usada no painel e na prévia do rascunho).
import type { Route } from "./+types/patrocinado-arquivo";
import { lerImagem } from "~/patrocinado/arquivos.server";
import { requireAdmin } from "~/server/auth/viewer.server";

export async function loader({ request, params }: Route.LoaderArgs) {
  await requireAdmin(request);
  const buf = /^\d{1,9}$/.test(params.id) ? await lerImagem(Number(params.id), params.file) : null;
  if (!buf) return new Response("Não encontrado", { status: 404 });
  return new Response(new Uint8Array(buf), { headers: { "Content-Type": "image/webp", "Cache-Control": "private, no-store" } });
}
