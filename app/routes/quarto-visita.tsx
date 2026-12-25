// /u/:username/quarto: visitar o quarto otaku de alguém (docs/plano-quarto-otaku-social.md). O quarto em 3D com o boneco do
// dono acenando, curtir e as interações estilo Buddypoke; mais quartos embaixo. Lê a sessão (o dono vê o próprio quarto
// privado), então é no-store (server-app.js). Quarto privado, escondido ou inexistente: a mesma página "não está aberto".
import { data, Link } from "react-router";
import { ChevronLeft, EyeOff } from "lucide-react";
import type { Route } from "./+types/quarto-visita";
import { Cabecalho } from "~/components/home/Cabecalho";
import { FaixaFim } from "~/components/news/FaixaFim";
import { Rosto } from "~/components/mundo/social/apoio";
import { GradeQuartos } from "~/components/mundo/social/CartaoQuarto";
import { PalcoVisita } from "~/components/mundo/social/PalcoVisita";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";
import { dadosDaVisita, maisQuartos } from "~/server/mundo/social.server";
import { portaoSistema } from "~/server/sistemas/sistemas.server";
import { PAGINA } from "~/lib/layout";

export async function loader({ request, params }: Route.LoaderArgs) {
  await portaoSistema(request, "quarto");
  const u = await obterUsuarioLogado(request);
  const v = await dadosDaVisita(params.username, u?.userId ?? null);
  if (!v) throw data("Este quarto não está aberto para visitas.", { status: 404, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
  return { v, logado: Boolean(u), mais: await maisQuartos(v.dono.username, 4).catch(() => []) };
}

export function meta({ loaderData: d }: Route.MetaArgs) {
  if (!d) return [{ title: "Quarto não encontrado | Anime Profile" }, { name: "robots", content: "noindex" }];
  return [
    { title: `Quarto de ${d.v.dono.nome} | Anime Profile` },
    { name: "robots", content: "noindex" },
    { property: "og:title", content: `Quarto de ${d.v.dono.nome} | Anime Profile` },
    { property: "og:description", content: `Visite o quarto otaku de ${d.v.dono.nome} e mande um abraço pelo seu boneco.` },
    ...(d.v.fotoUrl ? [{ property: "og:image", content: d.v.fotoUrl }] : []),
  ];
}

export default function QuartoVisita({ loaderData: { v, logado, mais } }: Route.ComponentProps) {
  return (
    <div className={`${PAGINA} flex flex-col gap-10 max-lg:!pt-4 lg:gap-14`}>
      <div className="flex flex-col gap-4 lg:gap-6">
        <div>
          <Link to="/quartos" className="inline-flex min-h-9 items-center gap-1 text-sm font-semibold text-ink-soft hover:text-ink">
            <ChevronLeft className="size-4" aria-hidden /> Quartos
          </Link>
          <div className="mt-1 flex items-center gap-3">
            <Link to={`/u/${v.dono.username}`} aria-label={`Perfil de ${v.dono.nome}`} className="shrink-0"><Rosto url={v.dono.retrato} nome={v.dono.nome} tamanho="size-[58px]" className="!ring-0" /></Link>
            <h1 className="min-w-0 font-display text-[1.75rem] leading-tight font-bold text-balance break-words lg:text-[2.5rem]">Quarto de {v.dono.nome}</h1>
          </div>
        </div>
        {v.ehDono && (v.visibility === "privado" || v.escondido) && (
          <p className="flex items-start gap-2 rounded-2xl bg-warn-soft px-4 py-3 text-[0.9rem]">
            <EyeOff className="mt-0.5 size-4 shrink-0" aria-hidden />
            {v.escondido ? `A equipe escondeu este quarto das visitas: ${v.escondido.motivo}` : "Só você vê este quarto. Para receber visitas, abra o quarto no Início."}
          </p>
        )}
        <PalcoVisita key={v.dono.username} v={v} logado={logado} />
      </div>
      {mais.length > 0 && (
        <section aria-labelledby="h-mais">
          <Cabecalho id="h-mais" titulo="Mais quartos" to="/quartos" link="Ver todos" />
          <GradeQuartos quartos={mais} />
        </section>
      )}
      <FaixaFim />
    </div>
  );
}
