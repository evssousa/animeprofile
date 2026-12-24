// /u/:username/quarto: visitar o quarto otaku de alguém (docs/plano-quarto-otaku-social.md). O quarto em 3D com o boneco do
// dono acenando, curtir e as interações estilo Buddypoke; mais quartos embaixo. Lê a sessão (o dono vê o próprio quarto
// privado), então é no-store (server-app.js). Quarto privado, escondido ou inexistente: a mesma página "não está aberto".
import { data, Link } from "react-router";
import { ChevronLeft, EyeOff } from "lucide-react";
import type { Route } from "./+types/quarto-visita";
import { CARTAO, Eyebrow, Vazio } from "~/components/base";
import { Rosto } from "~/components/mundo/social/apoio";
import { CartaoQuarto } from "~/components/mundo/social/CartaoQuarto";
import { BotaoCurtir, PainelInteragir } from "~/components/mundo/social/PainelInteragir";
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
    <div className={`${PAGINA} flex flex-col gap-8`}>
      <div>
        <Link to={`/u/${v.dono.username}`} className="inline-flex min-h-8 items-center gap-1 text-[0.85rem] font-semibold text-ink-soft hover:text-ink">
          <ChevronLeft className="size-4" aria-hidden /> Perfil de {v.dono.nome}
        </Link>
        <div className="mt-2 flex items-center gap-3">
          <Rosto url={v.dono.retrato} nome={v.dono.nome} tamanho="size-14" />
          <div>
            <Eyebrow>Quarto Otaku</Eyebrow>
            <h1 className="font-display text-3xl font-bold md:text-4xl">
              Quarto de <span className="text-gradient-brand">{v.dono.nome}</span>
            </h1>
          </div>
        </div>
      </div>

      {v.ehDono && (v.visibility === "privado" || v.escondido) && (
        <p className="flex items-start gap-2 rounded-2xl border border-warn/40 bg-warn-soft px-4 py-3 text-[0.88rem]">
          <EyeOff className="mt-0.5 size-4 shrink-0" aria-hidden />
          {v.escondido ? `A equipe escondeu este quarto das visitas: ${v.escondido.motivo}` : "Seu quarto está como \"Só eu\": só você vê esta página. Mude em Quarto Otaku."}
        </p>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <PalcoVisita v={v} />
        <aside className={`${CARTAO} flex flex-col gap-4 p-5 lg:sticky lg:top-20`}>
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="rounded-xl bg-sunken/60 py-2">
              <p className="font-display text-xl font-bold tabular-nums">{v.curtidas}</p>
              <p className="text-[0.7rem] text-ink-soft">curtidas</p>
            </div>
            <div className="rounded-xl bg-sunken/60 py-2">
              <p className="font-display text-xl font-bold tabular-nums">{v.pecas}</p>
              <p className="text-[0.7rem] text-ink-soft">peças</p>
            </div>
          </div>
          {v.ehDono ? (
            <Link to="/quarto/decorar" className="inline-flex h-11 items-center justify-center rounded-full bg-gradient-brand text-[0.88rem] font-bold text-white shadow-glow">
              Decorar meu quarto
            </Link>
          ) : (
            <BotaoCurtir dono={v.dono.username} curtidas={v.curtidas} curtiuInicial={v.curtiu} logado={logado} />
          )}
          <PainelInteragir dono={{ nome: v.dono.nome, username: v.dono.username, boneco: v.boneco }} />
        </aside>
      </div>

      <section aria-labelledby="h-mais">
        <h2 id="h-mais" className="mb-3 font-display text-xl font-bold">
          Mais quartos para visitar
        </h2>
        {mais.length === 0 ? (
          <Vazio>Os quartos da comunidade aparecem aqui assim que tiverem foto e 5 peças.</Vazio>
        ) : (
          <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {mais.map((m) => (
              <CartaoQuarto key={m.username} q={m} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
