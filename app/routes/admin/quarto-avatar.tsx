// Provador (/admin/quarto/avatar): o boneco de teste do painel com o corpo, as roupas e as animações. Palco grande com o
// boneco num pedestal e a lateral "Vestir" (base grátis + um item por slot). Salva com controle de versão (outra aba).
// docs/plano-quarto-otaku.md, Tela 3.
import { data } from "react-router";
import type { Route } from "./+types/quarto-avatar";
import { Provador, type Roupa } from "~/components/mundo/Provador";
import { lookPadrao } from "~/lib/mundo/avatar";
import { adminMeta } from "~/lib/admin-meta";
import { requireAdmin } from "~/server/auth/viewer.server";
import { obterBonecoTeste, salvarBonecoTeste } from "~/server/mundo/avatares.server";
import { itensParaTeste } from "~/server/mundo/catalogo.server";

export const meta = () => adminMeta("Provador · Quarto otaku");

export async function loader({ request }: Route.LoaderArgs) {
  await requireAdmin(request);
  try {
    const [itens, boneco] = await Promise.all([itensParaTeste("vestivel"), obterBonecoTeste()]);
    const roupas: Roupa[] = itens.map((i) => ({ id: i.id, name: i.name, slot: i.slot, freeColors: i.freeColors, model: i.model, thumbUrl: i.thumbUrl, status: i.status }));
    return { erro: false, roupas, boneco };
  } catch (e) {
    console.error(`[quarto] provador não carregou: ${String((e as Error)?.message ?? e).slice(0, 120)}`);
    return { erro: true, roupas: [] as Roupa[], boneco: { look: lookPadrao(), version: 0 } };
  }
}

type Resp = { ok: boolean; msg: string; version?: number; conflito?: boolean };

export async function action({ request }: Route.ActionArgs): Promise<Resp> {
  await requireAdmin(request);
  const f = await request.formData();
  if (f.get("intent") !== "salvar") throw data("Ação desconhecida", { status: 400 });
  try {
    const r = await salvarBonecoTeste(JSON.parse(String(f.get("look") ?? "")), Number(f.get("version")));
    return r.ok ? { ok: true, msg: "Boneco salvo.", version: r.version } : { ok: false, msg: r.erro, conflito: r.conflito };
  } catch (e) {
    console.error(`[quarto] salvar boneco falhou: ${String((e as Error)?.message ?? e).slice(0, 120)}`);
    return { ok: false, msg: "Não deu para salvar agora. Tente de novo." };
  }
}

export default function QuartoAvatar({ loaderData: d }: Route.ComponentProps) {
  return <Provador dados={d} />;
}
