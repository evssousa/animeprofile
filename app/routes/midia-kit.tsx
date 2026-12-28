// /midia-kit: mídia kit do site (noindex, follow; fora do sitemap e do rodapé, linkado do /anuncie). ?pdf=1 abre e já
// chama a impressão ("Salvar como PDF"). Desligado no painel: o público vai para o /anuncie. Plano: docs/plano-anuncie.md.
import { data, redirect } from "react-router";
import type { Route } from "./+types/midia-kit";
import { SITE } from "~/lib/site";
import { dadosKit } from "~/midia-kit/dados.server";
import { kitAtivo } from "~/midia-kit/manual.server";
import { MidiaKit } from "~/midia-kit/ui/MidiaKit";
import "~/midia-kit/ui/midia-kit.css";
import { autoatendimentoAberto } from "~/patrocinado/autoatendimento.server";
import { carregarPrecos } from "~/patrocinado/precos.server";
import { getViewer, hasRole } from "~/server/auth/viewer.server";
import { paypalConfigurado } from "~/patrocinado/paypal.server";
import { hasDatabase } from "~/server/db.server";
import { portaoSistema } from "~/server/sistemas/sistemas.server";

const SEM_CACHE = { "Cache-Control": "private, no-store" };

export async function loader({ request }: Route.LoaderArgs) {
  const acesso = await portaoSistema(request, "anuncie");
  const ativo = await kitAtivo();
  // Desligado: o admin logado vê a página (com aviso); o resto vai para o /anuncie.
  if (!ativo && !hasRole(await getViewer(request), "admin")) throw redirect("/anuncie", { status: 302, headers: SEM_CACHE });
  const [dados, precos, aberto] = await Promise.all([dadosKit(), carregarPrecos(), hasDatabase() ? autoatendimentoAberto() : false]);
  return data(
    { dados, precos, paypal: paypalConfigurado(), pedirPeloSite: aberto, pdf: new URL(request.url).searchParams.get("pdf") === "1", previa: !ativo },
    { headers: ativo && acesso === "todos" ? { "Cache-Control": "public, max-age=600" } : SEM_CACHE },
  );
}

export function headers({ loaderHeaders }: Route.HeadersArgs) {
  return loaderHeaders;
}

export const meta = () => [{ title: `Mídia kit | ${SITE.name}` }, { name: "robots", content: "noindex, follow" }];

export default function MidiaKitRota({ loaderData }: Route.ComponentProps) {
  return (
    <>
      {loaderData.previa && (
        <p className="mx-auto mt-6 max-w-[1000px] rounded-xl border border-warn/40 bg-warn-soft px-4 py-3 text-sm print:hidden">
          Mídia kit desligado: só você vê esta página; o público é mandado para o /anuncie. Ligue em Painel → Publicidade → Mídia kit.
        </p>
      )}
      <MidiaKit dados={loaderData.dados} precos={loaderData.precos} pdf={loaderData.pdf} paypal={loaderData.paypal} pedirPeloSite={loaderData.pedirPeloSite} />
    </>
  );
}
