// /quarto/avatar ("Meu avatar"): o boneco do usuário logado. Com o login fechado, o "volta em breve" (e o aviso ao admin).
// Sempre noindex e sem cache (server-app.js). docs/plano-quarto-otaku.md, entrega 5, passo 87.
import { data } from "react-router";
import type { Route } from "./+types/quarto-avatar";
import { AvatarDoUsuario } from "~/components/mundo/usuario/AvatarDoUsuario";
import type { Roupa } from "~/components/mundo/Provador";
import { exigirUsuario, obterUsuarioLogado } from "~/server/auth/usuario.server";
import { getViewer, hasRole } from "~/server/auth/viewer.server";
import { obterBonecoDoUsuario, salvarBonecoDoUsuario } from "~/server/mundo/avatares.server";
import { itensParaUsuario, obterItem, type ItemMundo } from "~/server/mundo/catalogo.server";
import { TopoQuarto } from "~/components/mundo/usuario/TopoQuarto";
import { Fechado } from "~/components/mundo/usuario/Fechado";
import { portaoSistema } from "~/server/sistemas/sistemas.server";
import { PAGINA_SEM_TOPO } from "~/lib/layout";

const paraRoupa = (i: ItemMundo): Roupa => ({ id: i.id, name: i.name, slot: i.slot, freeColors: i.freeColors, model: i.model, thumbUrl: i.thumbUrl, status: i.status });

export async function loader({ request }: Route.LoaderArgs) {
  await portaoSistema(request, "quarto");
  const u = await obterUsuarioLogado(request);
  if (!u) return { fechado: true as const, admin: hasRole(await getViewer(request), "admin") };
  const [roupas, boneco] = await Promise.all([itensParaUsuario("vestivel", u.userId), obterBonecoDoUsuario(u.userId)]);
  const faltam = Object.values(boneco.look.slots).flatMap((p) => (p && !roupas.some((r) => r.id === p.item) ? [p.item] : []));
  const extras = (await Promise.all(faltam.map((id) => obterItem(id)))).filter((i): i is ItemMundo => i !== null && i.kind === "vestivel");
  return { fechado: false as const, roupas: [...roupas, ...extras].map(paraRoupa), boneco };
}

export function meta({ loaderData: d }: Route.MetaArgs) {
  return [{ title: `${d?.fechado ? "Meu avatar volta em breve" : "Meu avatar"} | Anime Profile` }, { name: "robots", content: "noindex" }];
}

export async function action({ request }: Route.ActionArgs) {
  await portaoSistema(request, "quarto");
  const u = await exigirUsuario(request);
  const f = await request.formData();
  if (f.get("intent") !== "salvar") throw data("Ação desconhecida", { status: 400 });
  try {
    const r = await salvarBonecoDoUsuario(u.userId, JSON.parse(String(f.get("look") ?? "")), Number(f.get("version")));
    return r.ok ? { ok: true, msg: "Boneco salvo.", version: r.version } : { ok: false, msg: r.erro, conflito: r.conflito };
  } catch (e) {
    console.error(`[mundo] /quarto/avatar salvar falhou: ${String((e as Error)?.message ?? e).slice(0, 120)}`);
    return { ok: false, msg: "Não deu para salvar agora. Tente de novo." };
  }
}

export default function QuartoAvatar({ loaderData: d }: Route.ComponentProps) {
  if (d.fechado) return <Fechado label="Meu avatar" admin={d.admin} />;
  return (
    <>
      <TopoQuarto aba="avatar" />
      <div className={PAGINA_SEM_TOPO}>
      <AvatarDoUsuario roupas={d.roupas} boneco={d.boneco} acao="/quarto/avatar" rostoAcao="/quarto/avatar/rosto" linkQuarto="/quarto/decorar" linkAvatar="/quarto/avatar" />
      </div>
    </>
  );
}
