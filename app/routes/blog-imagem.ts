// Envio de imagem do editor do blog (POST /blog/imagem): capa e imagens do texto. Usuário logado (ainda fechado) ou admin em prévia
// com ?como=<userId>. Até 5 MB, sem animação, vira WebP 1600 px em /media/blog/<sha1>.webp. Limite de 40 envios por usuário por dia
// (contagem em memória por processo, suficiente para começar). docs/plano-blog-usuarios.md, passo 14.
import { data } from "react-router";
import type { Route } from "./+types/blog-imagem";
import { exigirUsuario } from "~/server/auth/usuario.server";
import { requireAdmin } from "~/server/auth/viewer.server";
import { processarImagem } from "~/server/content/imagem-envio.server";
import { sameOrigin } from "~/server/http.server";
import { usuarioParaPrevia } from "~/server/mundo/usuario.server";
import { exigirSistemaApi } from "~/server/sistemas/sistemas.server";

const MAX_BYTES = 5 * 1024 * 1024;
const POR_DIA = 40;
const usos = new Map<string, { dia: string; n: number }>();

/** Conta um envio do usuário hoje; false se passou do limite. */
export function podeEnviarImagem(userId: string, agora = new Date()): boolean {
  const dia = agora.toISOString().slice(0, 10);
  const u = usos.get(userId);
  if (!u || u.dia !== dia) {
    usos.set(userId, { dia, n: 1 });
    return true;
  }
  if (u.n >= POR_DIA) return false;
  u.n++;
  return true;
}

export const reiniciarLimiteImagens = () => usos.clear();

export async function action({ request }: Route.ActionArgs) {
  await exigirSistemaApi(request, "blog");
  const headers = { "Cache-Control": "no-store" };
  const falha = (erro: string, status = 400) => Response.json({ erro }, { status, headers });
  const como = new URL(request.url).searchParams.get("como");
  let userId: string;
  if (como) {
    await requireAdmin(request);
    if (!sameOrigin(request)) throw new Response("Origem inválida", { status: 403 });
    const alvo = await usuarioParaPrevia(como);
    if (!alvo) throw data("Usuário não encontrado", { status: 404 });
    userId = alvo.id;
  } else {
    userId = (await exigirUsuario(request)).userId;
  }
  if (!podeEnviarImagem(userId)) return falha(`Limite de ${POR_DIA} imagens por dia.`, 429);
  let arquivo: FormDataEntryValue | null;
  try {
    arquivo = (await request.formData()).get("arquivo");
  } catch {
    return falha("Envio inválido.");
  }
  const r = await processarImagem(arquivo, "blog", MAX_BYTES);
  return r.ok ? Response.json({ url: r.url, width: r.width, height: r.height }, { headers }) : falha(r.erro, r.status);
}

// Sem página: só recebe o POST do editor.
export const loader = () => new Response("Método não permitido", { status: 405 });

