// /quarto/decorar: o editor do quarto otaku do usuário logado (antes ficava em /quarto, que virou o hub). Sem sessão: o
// "volta em breve" de recurso. Sempre noindex e sem cache (server-app.js). docs/plano-quarto-otaku-social.md.
import { data, redirect } from "react-router";
import type { Route } from "./+types/quarto-decorar";
import { TopoQuarto } from "~/components/mundo/usuario/TopoQuarto";
import { Fechado } from "~/components/mundo/usuario/Fechado";
import { QuartoDoUsuario } from "~/components/mundo/usuario/QuartoDoUsuario";
import { exigirUsuario, obterUsuarioLogado } from "~/server/auth/usuario.server";
import { getViewer, hasRole } from "~/server/auth/viewer.server";
import { obterBonecoDoUsuario } from "~/server/mundo/avatares.server";
import { dadosDoQuartoUsuario } from "~/server/mundo/editor-lugar.server";
import { criarQuartoDoUsuario, obterQuartoDoUsuario, opcoesIniciais, salvarQuartoDoUsuario } from "~/server/mundo/usuario.server";
import { comprarConjunto, comprarEstilo, estilosDoUsuario, lojaDeEstilos } from "~/server/mundo/estilos.server";
import { portaoSistema } from "~/server/sistemas/sistemas.server";
import { comprarMovel, saldoAp, venderMovel, vitrineDaLoja } from "~/server/mundo/loja-quarto.server";
import { sameOrigin } from "~/server/http.server";
import { PAGINA_SEM_TOPO } from "~/lib/layout";

export async function loader({ request }: Route.LoaderArgs) {
  await portaoSistema(request, "quarto");
  const u = await obterUsuarioLogado(request);
  if (!u) return { fechado: true as const, admin: hasRole(await getViewer(request), "admin") };
  let quarto = await obterQuartoDoUsuario(u.userId);
  const opcoes = quarto ? [] : await opcoesIniciais();
  if (!quarto && !opcoes.length) {
    await criarQuartoDoUsuario(u.userId, null);
    quarto = await obterQuartoDoUsuario(u.userId);
  }
  const [boneco, loja, saldo, estilos, lojaEstilos] = await Promise.all([obterBonecoDoUsuario(u.userId), vitrineDaLoja(), saldoAp(u.userId), estilosDoUsuario(u.userId), lojaDeEstilos()]);
  return {
    fechado: false as const,
    dados: quarto ? await dadosDoQuartoUsuario(u.userId, quarto) : null,
    loja,
    saldo,
    estilos,
    lojaEstilos,
    opcoes: opcoes.map((o) => ({ id: o.id, name: o.name, description: o.description, thumbUrl: o.thumbUrl })),
    bonecoPadrao: boneco.version === 0,
  };
}

export function meta({ loaderData: d }: Route.MetaArgs) {
  return [{ title: `${d?.fechado ? "Quarto Otaku volta em breve" : "Decorar meu quarto"} | Anime Profile` }, { name: "robots", content: "noindex" }];
}

type Resp = { ok: boolean; msg: string; version?: number; conflito?: boolean; loja?: "comprar" | "vender" | "estilo" | "conjunto"; item?: number; qtd?: number; saldo?: number; estilos?: string[]; qtds?: Record<number, number> };

export async function action({ request }: Route.ActionArgs): Promise<Resp | Response> {
  await portaoSistema(request, "quarto");
  const u = await exigirUsuario(request);
  const f = await request.formData();
  const intent = String(f.get("intent") ?? "");
  try {
    if (intent === "criar") {
      const m = String(f.get("modelo") ?? "");
      const r = await criarQuartoDoUsuario(u.userId, m ? Number(m) : null);
      return r.ok ? redirect("/quarto/decorar") : { ok: false, msg: r.erro };
    }
    if (intent === "comprar" || intent === "vender") {
      if (!sameOrigin(request)) throw data("Origem inválida", { status: 403 });
      const item = Number(f.get("item"));
      const pedido = String(f.get("pedido") ?? "");
      if (!Number.isInteger(item) || item <= 0) return { ok: false, msg: "Móvel inválido." };
      const r = intent === "comprar" ? await comprarMovel(u.userId, item, pedido, Number(f.get("preco"))) : await venderMovel(u.userId, item, pedido);
      return { ...r, loja: intent, item };
    }
    if (intent === "estilo" || intent === "conjunto") {
      if (!sameOrigin(request)) throw data("Origem inválida", { status: 403 });
      const comprar = intent === "estilo" ? comprarEstilo : comprarConjunto;
      return { ...(await comprar(u.userId, String(f.get("codigo") ?? ""), String(f.get("pedido") ?? ""), Number(f.get("preco")))), loja: intent };
    }
    if (intent === "salvar") {
      const r = await salvarQuartoDoUsuario(u.userId, JSON.parse(String(f.get("layout") ?? "")), Number(f.get("version")));
      return r.ok ? { ok: true, msg: "Quarto salvo.", version: r.version } : { ok: false, msg: r.erro, conflito: r.conflito };
    }
    throw data("Ação desconhecida", { status: 400 });
  } catch (e) {
    if (e instanceof Response) throw e;
    console.error(`[mundo] /quarto/decorar ${intent} falhou: ${String((e as Error)?.message ?? e).slice(0, 120)}`);
    return { ok: false, msg: "Não deu para salvar agora. Tente de novo." };
  }
}

export default function QuartoDecorar({ loaderData: d }: Route.ComponentProps) {
  if (d.fechado) return <Fechado label="Quarto Otaku" admin={d.admin} />;
  return (
    <>
      <TopoQuarto aba="decorar" />
      <div className={PAGINA_SEM_TOPO}>
      <QuartoDoUsuario dados={d.dados} opcoes={d.opcoes} acao="/quarto/decorar" fotoAcao="/quarto/foto" linkQuarto="/quarto/decorar" linkAvatar="/quarto/avatar" bonecoPadrao={d.bonecoPadrao} loja={d.loja} saldo={d.saldo} estilos={d.estilos} lojaEstilos={d.lojaEstilos} />
      </div>
    </>
  );
}
