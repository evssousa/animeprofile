// Envio de imagem do editor de posts (POST /admin/posts/imagem). Admin, ou autor em /publicacoes/imagem. Até 8 MB; vira WebP (1600 px) + miniatura (640 px)
// em /media/painel/<sha1>.webp. O nome vem do conteúdo, então enviar a mesma imagem de novo não duplica.
import type { Route } from "./+types/posts-imagem";
import { processarImagem } from "~/server/content/imagem-envio.server";
import { requireEditor } from "~/server/auth/viewer.server";

const MAX_BYTES = 8 * 1024 * 1024;

export async function action({ request }: Route.ActionArgs) {
  await requireEditor(request);
  const headers = { "Cache-Control": "no-store" };
  let arquivo: FormDataEntryValue | null;
  try {
    arquivo = (await request.formData()).get("arquivo");
  } catch {
    return Response.json({ erro: "Envio inválido." }, { status: 400, headers });
  }
  const r = await processarImagem(arquivo, "painel", MAX_BYTES);
  return r.ok ? Response.json({ url: r.url, width: r.width, height: r.height }, { headers }) : Response.json({ erro: r.erro }, { status: r.status, headers });
}
