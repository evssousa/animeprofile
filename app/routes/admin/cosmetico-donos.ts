// Donos de um item da Loja (GET lista, POST dar/tirar), usado pela janela "Quem tem". Só admin.
import type { Route } from "./+types/cosmetico-donos";
import { darItem, donosDe, ehTipoItem, tirarItem } from "~/server/admin/loja-donos.server";
import { requireAdmin } from "~/server/auth/viewer.server";
import { sameOrigin } from "~/server/http.server";

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  const q = new URL(request.url).searchParams;
  const tipo = q.get("tipo");
  if (!ehTipoItem(tipo)) return { donos: [], mais: false };
  return donosDe(tipo, q.get("id") ?? "", Number(q.get("p")) || 1);
}

export async function action({ request }: Route.ActionArgs) {
  await requireAdmin(request);
  if (!sameOrigin(request)) return { ok: false as const, erro: "Pedido recusado. Recarregue a página." };
  const f = Object.fromEntries(await request.formData());
  if (!ehTipoItem(f.tipo) || (f.intent !== "dar" && f.intent !== "tirar")) return { ok: false as const, erro: "Pedido inválido." };
  try {
    return await (f.intent === "dar" ? darItem : tirarItem)(f.tipo, String(f.id ?? ""), String(f.arroba ?? ""));
  } catch (e) {
    console.error(`[loja] donos: ${String((e as Error)?.message ?? e).slice(0, 200)}`);
    return { ok: false as const, erro: "Não foi possível salvar agora." };
  }
}
