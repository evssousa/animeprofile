// Miniatura de uma imagem do pedido para o próprio cliente (só com o token certo). Privada: nunca em cache público.
import type { Route } from "./+types/patrocinado-imagem";
import { lerImagem } from "~/patrocinado/arquivos.server";
import { pedidoPorToken } from "~/patrocinado/pedidos.server";
import { hasDatabase } from "~/server/db.server";

const naoAchou = () => new Response("Não encontrado", { status: 404 });

export async function loader({ params }: Route.LoaderArgs) {
  const p = hasDatabase() ? await pedidoPorToken(params.token) : null;
  if (!p || !p.images.some((i) => i.file === params.file)) return naoAchou();
  const buf = await lerImagem(p.id, params.file);
  if (!buf) return naoAchou();
  return new Response(new Uint8Array(buf), {
    headers: { "Content-Type": "image/webp", "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" },
  });
}
