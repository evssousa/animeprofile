// Prévia "ver como" do avatar de um usuário (/admin/users/:id/avatar): a tela "Meu avatar" com as roupas dele, gravando
// no boneco dele (com a regra de posse) e o retrato do rosto. O usuário vem só da URL. docs/plano-quarto-otaku.md,
// entrega 5, passo 82.
import { data } from "react-router";
import type { Route } from "./+types/usuario-avatar";
import { FaixaPrevia } from "~/components/admin/FaixaPrevia";
import { AvatarDoUsuario } from "~/components/mundo/usuario/AvatarDoUsuario";
import type { Roupa } from "~/components/mundo/Provador";
import { adminMeta } from "~/lib/admin-meta";
import { requireAdmin } from "~/server/auth/viewer.server";
import { obterBonecoDoUsuario, salvarBonecoDoUsuario } from "~/server/mundo/avatares.server";
import { itensParaUsuario, obterItem, type ItemMundo } from "~/server/mundo/catalogo.server";
import { usuarioParaPrevia } from "~/server/mundo/usuario.server";

export const meta = ({ loaderData: d }: Route.MetaArgs) => adminMeta(d ? `Avatar de ${d.alvo.nome} · prévia` : "Prévia do avatar");

const paraRoupa = (i: ItemMundo): Roupa => ({ id: i.id, name: i.name, slot: i.slot, freeColors: i.freeColors, model: i.model, thumbUrl: i.thumbUrl, status: i.status });

export async function loader({ request, params }: Route.LoaderArgs) {
  await requireAdmin(request);
  const alvo = await usuarioParaPrevia(params.id);
  if (!alvo) throw data("Usuário não encontrado", { status: 404 });
  const [roupas, boneco] = await Promise.all([itensParaUsuario("vestivel", alvo.id), obterBonecoDoUsuario(alvo.id)]);
  // o que já está vestido e saiu da lista (escondido, fora do inventário) continua aparecendo no boneco
  const faltam = Object.values(boneco.look.slots).flatMap((p) => (p && !roupas.some((r) => r.id === p.item) ? [p.item] : []));
  const extras = (await Promise.all(faltam.map((id) => obterItem(id)))).filter((i): i is ItemMundo => i !== null && i.kind === "vestivel");
  return { alvo, roupas: [...roupas, ...extras].map(paraRoupa), boneco };
}

type Resp = { ok: boolean; msg: string; version?: number; conflito?: boolean };

export async function action({ request, params }: Route.ActionArgs): Promise<Resp | Response> {
  await requireAdmin(request);
  const alvo = await usuarioParaPrevia(params.id);
  if (!alvo) throw data("Usuário não encontrado", { status: 404 });
  const f = await request.formData();
  const intent = String(f.get("intent") ?? "");
  try {
    if (intent === "salvar") {
      const r = await salvarBonecoDoUsuario(alvo.id, JSON.parse(String(f.get("look") ?? "")), Number(f.get("version")));
      if (r.ok) console.log(`[mundo] admin salvou o boneco de ${alvo.id}`);
      return r.ok ? { ok: true, msg: "Boneco salvo.", version: r.version } : { ok: false, msg: r.erro, conflito: r.conflito };
    }
    throw data("Ação desconhecida", { status: 400 });
  } catch (e) {
    if (e instanceof Response) throw e;
    console.error(`[mundo] prévia do avatar ${intent} falhou: ${String((e as Error)?.message ?? e).slice(0, 120)}`);
    return { ok: false, msg: "Não deu para salvar agora. Tente de novo." };
  }
}

export default function UsuarioAvatar({ loaderData: d }: Route.ComponentProps) {
  const base = `/admin/users/${d.alvo.id}`;
  return (
    <div className="flex flex-col gap-4">
      <FaixaPrevia usuario={d.alvo} atual="avatar" />
      <AvatarDoUsuario roupas={d.roupas} boneco={d.boneco} acao={`${base}/avatar`} rostoAcao={`${base}/avatar/rosto`} linkQuarto={`${base}/quarto`} linkAvatar={`${base}/avatar`} emPainel />
    </div>
  );
}
