// Endereços que dependem de conta (login, perfil, ranking, feed...) enquanto as contas não voltam.
// Responde 200 com noindex: ninguém cai num beco, e o Google não indexa uma página vazia.
// Sem formulário de aviso (decisão do dono, 2026-11-17): a pessoa só precisa voltar mais tarde.
import type { Route } from "./+types/contas-em-breve";
import { ContasEmBreveConteudo } from "~/components/ContasEmBreveConteudo";
import { NAV, USER_MENU_ITENS } from "~/lib/nav";
import { routePath } from "~/lib/route-path";
import { sistemaDaRota } from "~/lib/sistemas";
import { portaoSistema } from "~/server/sistemas/sistemas.server";

export async function loader({ request }: Route.LoaderArgs) {
  const path = routePath(request);
  const sid = sistemaDaRota(path);
  if (sid) await portaoSistema(request, sid); // sistema fechado: 404 "volta em breve" (root ErrorBoundary)
  const label = path === "/cadastro" ? "Cadastro" : ([...NAV.flatMap((g) => g.items), ...USER_MENU_ITENS].find((i) => i.to === path)?.label ?? null);
  const invite = /^\/(convite|w)\//.test(path);
  const recurso = !/^\/(cadastro|convite|w)(\/|$)/.test(path);
  return { label, invite, recurso };
}

export function meta({ loaderData: d }: Route.MetaArgs) {
  return [{ title: `${d?.label ? `${d.label} volta em breve` : "Volta em breve"} | Anime Profile` }, { name: "robots", content: "noindex" }];
}

export default function ContasEmBreve({ loaderData }: Route.ComponentProps) {
  return <ContasEmBreveConteudo label={loaderData.label} invite={loaderData.invite} recurso={loaderData.recurso} />;
}
