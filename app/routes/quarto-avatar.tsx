// /quarto/avatar ("Meu avatar"): o boneco do usuário logado. Com o login fechado, o "volta em breve" (e o aviso ao admin).
// Sempre noindex e sem cache (server-app.js). docs/plano-quarto-otaku.md, entrega 5, passo 87.
import { data } from "react-router";
import type { Route } from "./+types/quarto-avatar";
import { AvatarDoUsuario } from "~/components/mundo/usuario/AvatarDoUsuario";
import { exigirUsuario, obterUsuarioLogado } from "~/server/auth/usuario.server";
import { getViewer, hasRole } from "~/server/auth/viewer.server";
import { obterBonecoDoUsuario, salvarBonecoDoUsuario } from "~/server/mundo/avatares.server";
import { itensParaUsuario, obterItens } from "~/server/mundo/catalogo.server";
import { comprarRoupas, paraRoupa, roupasDaLoja, saldoAp } from "~/server/mundo/loja-quarto.server";
import { sameOrigin } from "~/server/http.server";
import { TopoQuarto } from "~/components/mundo/usuario/TopoQuarto";
import { Fechado } from "~/components/mundo/usuario/Fechado";
import { portaoSistema } from "~/server/sistemas/sistemas.server";
import { PAGINA_SEM_TOPO } from "~/lib/layout";

export async function loader({ request }: Route.LoaderArgs) {
  await portaoSistema(request, "quarto");
  const u = await obterUsuarioLogado(request);
  if (!u) return { fechado: true as const, admin: hasRole(await getViewer(request), "admin") };
  const [roupas, boneco, loja, saldo] = await Promise.all([itensParaUsuario("vestivel", u.userId), obterBonecoDoUsuario(u.userId), roupasDaLoja(), saldoAp(u.userId)]);
  const faltam = Object.values(boneco.look.slots).flatMap((p) => (p && !roupas.some((r) => r.id === p.item) ? [p.item] : []));
  const extras = (await obterItens(faltam)).filter((i) => i.kind === "vestivel");
  return { fechado: false as const, roupas: [...roupas, ...extras].map(paraRoupa), boneco, loja, saldo };
}

export function meta({ loaderData: d }: Route.MetaArgs) {
  return [{ title: `${d?.fechado ? "Meu avatar volta em breve" : "Meu avatar"} | Anime Profile` }, { name: "robots", content: "noindex" }];
}

export async function action({ request }: Route.ActionArgs) {
  await portaoSistema(request, "quarto");
  const u = await exigirUsuario(request);
  const f = await request.formData();
  if (f.get("intent") !== "salvar") throw data("Ação desconhecida", { status: 400 });
  let compra: { comprados?: number[]; saldo?: number } = {};
  try {
    const ids = String(f.get("comprar") ?? "").split(",").filter(Boolean).map(Number);
    if (ids.length) {
      if (!sameOrigin(request)) throw data("Origem inválida", { status: 403 });
      if (ids.some((i) => !Number.isInteger(i) || i <= 0)) return { ok: false, msg: "Peça inválida." };
      const c = await comprarRoupas(u.userId, ids, String(f.get("pedido") ?? ""), Number(f.get("total")));
      if (!c.ok) return { ok: false, msg: c.msg };
      compra = { comprados: c.comprados, saldo: c.saldo };
    }
    const r = await salvarBonecoDoUsuario(u.userId, JSON.parse(String(f.get("look") ?? "")), Number(f.get("version")));
    return r.ok ? { ok: true, msg: "Boneco salvo.", version: r.version, ...compra } : { ok: false, msg: r.erro, conflito: r.conflito, ...compra };
  } catch (e) {
    if (e && typeof e === "object" && "init" in e) throw e;
    console.error(`[mundo] /quarto/avatar salvar falhou: ${String((e as Error)?.message ?? e).slice(0, 120)}`);
    return { ok: false, msg: "Não deu para salvar agora. Tente de novo.", ...compra };
  }
}

export default function QuartoAvatar({ loaderData: d }: Route.ComponentProps) {
  if (d.fechado) return <Fechado label="Meu avatar" admin={d.admin} />;
  return (
    <>
      <TopoQuarto aba="avatar" />
      <div className={PAGINA_SEM_TOPO}>
      <AvatarDoUsuario roupas={d.roupas} boneco={d.boneco} acao="/quarto/avatar" rostoAcao="/quarto/avatar/rosto" linkQuarto="/quarto/decorar" linkAvatar="/quarto/avatar" loja={d.loja} saldo={d.saldo} />
      </div>
    </>
  );
}
