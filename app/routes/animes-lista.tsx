// /animes/favoritos e /animes/seguindo (docs/plano-animes-favoritos-seguir.md): as listas da própria conta, com o botão de tirar.
// Só com conta e com o sistema "Favoritar e seguir animes" aberto. Página no-store (server-app.js) e noindex.
import { data, Form, Link, redirect, useNavigation } from "react-router";
import { X } from "lucide-react";
import type { Route } from "./+types/animes-lista";
import { PosterGrid, Cover } from "~/components/anime";
import { AnimeTabs } from "~/components/AnimeTabs";
import { FaixaFim } from "~/components/news/FaixaFim";
import { PageHeader } from "~/components/PageHeader";
import { airTime, brDayLabel } from "~/lib/anime";
import { PAGINA_SEM_TOPO } from "~/lib/layout";
import { obterUsuarioLogado } from "~/server/auth/usuario.server";
import { sameOrigin } from "~/server/http.server";
import { alternarFavorito, alternarSeguir, listaFavoritos, listaSeguindo } from "~/server/anime/listas.server";
import { portaoSistema } from "~/server/sistemas/sistemas.server";

type Modo = "favoritos" | "seguindo";
const modoDe = (request: Request): Modo => (new URL(request.url).pathname.includes("/seguindo") ? "seguindo" : "favoritos");

export const meta = ({ loaderData: d }: Route.MetaArgs) => [
  { title: `${d?.modo === "seguindo" ? "Animes que você segue" : "Seus animes favoritos"} | Anime Profile` },
  { name: "robots", content: "noindex, nofollow" },
];

export async function loader({ request }: Route.LoaderArgs) {
  await portaoSistema(request, "animes-listas");
  const modo = modoDe(request);
  const u = await obterUsuarioLogado(request);
  if (!u) throw redirect(`/login?redirect=/animes/${modo}`);
  return { modo, itens: modo === "seguindo" ? await listaSeguindo(u.userId) : await listaFavoritos(u.userId) };
}

export async function action({ request }: Route.ActionArgs) {
  await portaoSistema(request, "animes-listas");
  const modo = modoDe(request);
  const u = await obterUsuarioLogado(request);
  if (!u) throw redirect(`/login?redirect=/animes/${modo}`);
  if (!sameOrigin(request)) throw data("Origem inválida", { status: 403 });
  const id = Number((await request.formData()).get("anime"));
  if (!Number.isInteger(id) || id <= 0) throw data("Anime inválido", { status: 400 });
  await (modo === "seguindo" ? alternarSeguir(u.userId, id, false) : alternarFavorito(u.userId, id, false));
  return { ok: true };
}

const TEXTOS = {
  favoritos: {
    titulo: "Seus animes",
    destaque: "favoritos",
    intro: "Os animes que você favoritou aparecem no seu perfil. Os 5 primeiros formam o seu Top 5: a ordem você muda em Editar perfil.",
    vazio: "Você ainda não favoritou nenhum anime.",
    dica: "Abra a ficha de um anime e toque em “Favoritar”.",
    tirar: "Tirar dos favoritos",
  },
  seguindo: {
    titulo: "Animes que você",
    destaque: "segue",
    intro: "Quando sair episódio novo de um anime desta lista, avisamos no sino. Os que têm episódio marcado aparecem primeiro.",
    vazio: "Você ainda não segue nenhum anime.",
    dica: "Abra a ficha de um anime em exibição e toque em “Seguir”.",
    tirar: "Deixar de seguir",
  },
} as const;

const STATUS: Record<string, string> = { FINISHED: "Terminou", NOT_YET_RELEASED: "Ainda não estreou", CANCELLED: "Cancelado", HIATUS: "Em pausa", RELEASING: "Em exibição" };

export default function AnimesLista({ loaderData: d }: Route.ComponentProps) {
  const t = TEXTOS[d.modo];
  const nav = useNavigation();
  const tirando = nav.state !== "idle" && nav.formData ? Number(nav.formData.get("anime")) : null;
  const itens = d.itens.filter((i) => i.id !== tirando);
  return (
    <>
      <PageHeader label="Animes" title={t.titulo} destaque={t.destaque} intro={t.intro}>
        <AnimeTabs />
      </PageHeader>
      <div className={`${PAGINA_SEM_TOPO} flex flex-col gap-9 sm:gap-11`}>
        {itens.length === 0 ? (
          <div className="rounded-3xl border border-line bg-surface px-4 py-12 text-center">
            <p className="font-display text-xl font-bold">{t.vazio}</p>
            <p className="mt-1 text-[0.9rem] text-ink-soft">{t.dica}</p>
            <Link to="/animes" className="mt-4 inline-flex h-11 items-center rounded-full bg-gradient-brand px-5 font-semibold hover:opacity-90">
              Ver animes da temporada
            </Link>
          </div>
        ) : (
          <div>
            <p className="mb-4 text-[0.9rem] text-ink-soft">
              {itens.length} {itens.length === 1 ? "anime" : "animes"}
            </p>
            <PosterGrid como="ul">
              {itens.map((a) => {
                const info = d.modo === "seguindo" ? (a.proximo ? `Ep. ${a.proximo.episodio}: ${brDayLabel(a.proximo.quando)}, ${airTime(a.proximo.quando)}` : a.status ? (STATUS[a.status] ?? null) : null) : null;
                return (
                  <li key={a.id} className="group relative min-w-0">
                    <div className="relative overflow-hidden rounded-[14px] sm:rounded-[18px]">
                      <Cover src={a.capa} color={a.cor} className="aspect-[2/3] w-full transition-transform duration-300 group-hover:scale-[1.03]" />
                    </div>
                    <h2 className="mt-2 font-sans text-sm leading-snug font-semibold sm:text-[15px]">
                      <Link to={a.url} className="line-clamp-2 after:absolute after:inset-0 hover:underline">
                        {a.titulo}
                      </Link>
                    </h2>
                    {info && <p className="mt-0.5 text-xs text-ink-soft">{info}</p>}
                    <Form method="post" className="absolute top-2 right-2 z-10">
                      <input type="hidden" name="anime" value={a.id} />
                      <button type="submit" aria-label={`${t.tirar}: ${a.titulo}`} title={t.tirar} className="grid size-9 place-items-center rounded-full bg-night/75 text-white hover:bg-night">
                        <X className="size-4" aria-hidden />
                      </button>
                    </Form>
                  </li>
                );
              })}
            </PosterGrid>
          </div>
        )}
        <FaixaFim />
      </div>
    </>
  );
}
