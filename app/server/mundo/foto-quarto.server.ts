// Miolo do POST de foto do quarto (rota do usuário e prévia do painel): valida o arquivo, grava em /media/mundo e guarda no quarto do usuário.
// docs/plano-quarto-otaku.md, entrega 6, passo 100.
import { MediaError } from "~/server/content/media-import.server";
import { processarFotoLugar } from "./foto-lugar.server";
import { salvarFotoDoQuarto } from "./social.server";

export async function receberFotoDoQuarto(request: Request, userId: string): Promise<Response> {
  const json = (corpo: Record<string, unknown>, status = 200) => Response.json(corpo, { status, headers: { "Cache-Control": "no-store" } });
  try {
    const arquivo = (await request.formData()).get("arquivo");
    if (!(arquivo instanceof File)) return json({ erro: "Foto não veio." }, 400);
    const url = await processarFotoLugar(Buffer.from(await arquivo.arrayBuffer()));
    if (!(await salvarFotoDoQuarto(userId, url))) return json({ erro: "Foto recente demais." }, 429);
    return json({ url });
  } catch (e) {
    if (e instanceof MediaError) return json({ erro: e.message }, 422);
    console.error(`[mundo] foto do quarto falhou: ${String((e as Error)?.message ?? e).slice(0, 120)}`);
    return json({ erro: "Não consegui guardar a foto." }, 500);
  }
}
