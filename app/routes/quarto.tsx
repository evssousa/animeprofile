// /quarto: o hub do Quarto Otaku (docs/plano-quarto-otaku-social.md). Logado: o meu quarto em destaque, interações
// recebidas (abrir marca como vistas), amigos do quarto, visibilidade e quartos em alta. Sem conta: o convite e a vitrine.
// O editor fica em /quarto/decorar. Sempre noindex e sem cache (server-app.js).
import { data } from "react-router";
import { z } from "zod";
import type { Route } from "./+types/quarto";
import { useSistemas } from "~/components/layout/UserMenu";
import { HubQuarto, HubVisitante } from "~/components/mundo/social/HubQuarto";
import { TopoQuarto } from "~/components/mundo/usuario/TopoQuarto";
import { FaixaFim } from "~/components/news/FaixaFim";
import { exigirUsuario, obterUsuarioLogado } from "~/server/auth/usuario.server";
import { obterBonecoDoUsuario } from "~/server/mundo/avatares.server";
import { vestiveisDoLook } from "~/server/mundo/editor-lugar.server";
import { meusLacos, interacoesRecebidas, marcarVistas } from "~/server/mundo/interacoes.server";
import { lerEmailSocial } from "~/server/social/email-social.server";
import { estadoRodada } from "~/server/mundo/rodada.server";
import { moveisDoTrilho } from "~/server/mundo/loja-quarto.server";
import { maisQuartos, mudarVisibilidade, resumoSocial } from "~/server/mundo/social.server";
import { obterQuartoDoUsuario } from "~/server/mundo/usuario.server";
import { portaoSistema } from "~/server/sistemas/sistemas.server";
import { sameOrigin } from "~/server/http.server";
import { PAGINA_SEM_TOPO } from "~/lib/layout";

export async function loader({ request }: Route.LoaderArgs) {
  await portaoSistema(request, "quarto");
  const u = await obterUsuarioLogado(request);
  if (!u) return { logado: false as const, emAlta: await maisQuartos("", 5).catch(() => []), moveis: await moveisDoTrilho().catch(() => []) };
  const [boneco, quarto, social, recebidas, amigos, emAlta] = await Promise.all([
    obterBonecoDoUsuario(u.userId),
    obterQuartoDoUsuario(u.userId),
    resumoSocial(u.userId),
    interacoesRecebidas(u.userId, 20),
    meusLacos(u.userId, 12),
    maisQuartos(u.username ?? "", 5).catch(() => []),
  ]);
  if (recebidas.some((r) => r.nova)) await marcarVistas(u.userId);
  return {
    logado: true as const,
    d: {
      eu: { nome: u.nome, username: u.username, retrato: boneco.faceUrl, boneco: { look: boneco.look, vestiveis: await vestiveisDoLook(boneco.look) }, bonecoPadrao: boneco.version === 0 },
      foto: quarto?.thumbUrl ?? null,
      social,
      recebidas,
      amigos,
      rodada: await estadoRodada(u.userId),
      moveis: await moveisDoTrilho().catch(() => []),
      emAlta,
      // convite dos avisos por e-mail: só depois do 1º amigo
      convidarEmail: amigos.some((a) => a.relacao === "amigos") && !(await lerEmailSocial(u.userId)),
    },
  };
}

export const meta = () => [{ title: "Quarto Otaku | Anime Profile" }, { name: "robots", content: "noindex" }];

const Pedido = z.object({ intent: z.literal("visibilidade"), visibilidade: z.enum(["publico", "privado"]) });

export async function action({ request }: Route.ActionArgs) {
  await portaoSistema(request, "quarto");
  const u = await exigirUsuario(request);
  if (!sameOrigin(request)) throw data("Origem inválida", { status: 403 });
  const p = Pedido.safeParse(Object.fromEntries(await request.formData()));
  if (!p.success) return data({ ok: false }, { status: 400 });
  return { ok: await mudarVisibilidade(u.userId, p.data.visibilidade) };
}

export default function Quarto({ loaderData }: Route.ComponentProps) {
  const sistema = useSistemas();
  return (
    <>
      <TopoQuarto aba="inicio" />
      <div className={`${PAGINA_SEM_TOPO} flex flex-col gap-10 lg:gap-14`}>
        {loaderData.logado ? <HubQuarto d={loaderData.d} /> : <HubVisitante emAlta={loaderData.emAlta} moveis={loaderData.moveis} loginAberto={sistema("perfil").visivel} />}
        <FaixaFim />
      </div>
    </>
  );
}
