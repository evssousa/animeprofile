// Ficha do personagem: /animes/personagem/<id do AniList>, o mesmo endereço do site antigo.
import { data } from "react-router";
import type { Route } from "./+types/personagem";
import { AdSlot } from "~/components/ads/AdSlot";
import { AnimePoster, CartaoFicha, PosterGrid, TopoFicha } from "~/components/anime";
import { Cabecalho } from "~/components/home/Cabecalho";
import { FaixaFim } from "~/components/news/FaixaFim";
import { seo } from "~/lib/seo";
import { getCharacter } from "~/server/anime/characters.server";
import { canFetchRemote } from "~/server/anime/remote-guard.server";
import { PAGINA } from "~/lib/layout";

export async function loader({ params, request }: Route.LoaderArgs) {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) throw data(null, { status: 404 });
  let character;
  try {
    character = await getCharacter(id, { remote: canFetchRemote(request) });
  } catch {
    // AniList fora do ar, ou ficha ainda não guardada e sem cota para buscar agora: "volte daqui a pouco".
    throw data(null, { status: 503, headers: { "Retry-After": "120" } });
  }
  if (!character) throw data(null, { status: 404 });
  return { character };
}

export function meta({ loaderData: d }: Route.MetaArgs) {
  if (!d) return [{ title: "Personagem não encontrado | Anime Profile" }];
  const c = d.character;
  const firstAnime = c.appearances[0]?.title;
  // Sem os trechos de spoiler na descrição que vai para o Google.
  const about = c.about.filter((s) => !s.spoiler).map((s) => s.text).join(" ").replace(/\s+/g, " ").slice(0, 150);
  return seo({
    title: firstAnime ? `${c.name} (${firstAnime})` : c.name,
    description: about || `${c.name}: quem é, em quais animes aparece e quem dubla.`,
    path: `/animes/personagem/${c.id}`,
    image: c.image,
  });
}

export default function Personagem({ loaderData }: Route.ComponentProps) {
  const { character: c } = loaderData;
  const origem = c.appearances[0];
  return (
    <article className={`${PAGINA} flex flex-col gap-9 pt-0! sm:gap-11 sm:pt-8!`}>
      <TopoFicha
        arte={null}
        retrato={c.image}
        alt={`Imagem de ${c.name}`}
        voltar={origem ? { to: origem.url, nome: origem.title } : { to: "/animes", nome: "Animes" }}
        titulo={c.name}
        linhas={[c.native, c.alternative.length > 0 && `Também: ${c.alternative.join(", ")}`]}
      />

      <div className="grid grid-cols-1 gap-9 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-10 xl:grid-cols-[minmax(0,1fr)_320px] xl:gap-13">
        <div className="flex min-w-0 flex-col gap-9 sm:gap-11">
          {c.about.length > 0 && (
            <section aria-labelledby="sobre">
              <Cabecalho id="sobre" titulo="Sobre" />
              <p className="text-sm text-ink-soft">Texto original do AniList, em inglês. Os spoilers ficam escondidos.</p>
              <div lang="en" className="mt-3 space-y-3 text-[1.05rem] leading-[1.7]">
                {c.about.map((s, i) =>
                  s.spoiler ? (
                    <details key={i} className="rounded-2xl bg-sunken px-4">
                      <summary lang="pt-BR" className="flex min-h-11 cursor-pointer items-center text-sm font-bold text-link">
                        Mostrar spoiler
                      </summary>
                      <p className="pb-4 whitespace-pre-line">{s.text}</p>
                    </details>
                  ) : (
                    <p key={i} className="whitespace-pre-line">
                      {s.text}
                    </p>
                  ),
                )}
              </div>
            </section>
          )}
          {c.appearances.length > 0 && (
            <section aria-labelledby="aparece">
              <Cabecalho id="aparece" titulo="Aparece em" />
              <PosterGrid estreita>
                {c.appearances.map((a) => (
                  <AnimePoster key={a.id} anime={{ ...a, score: null, format: null, genres: [], streamers: [] }} detail={[a.role, a.detail.replaceAll(" · ", ", ")].filter(Boolean).join(", ")} />
                ))}
              </PosterGrid>
            </section>
          )}
        </div>

        <aside className="flex flex-col gap-6">
          <CartaoFicha fatos={c.facts} fonte={`https://anilist.co/character/${c.id}`} />
          {c.voices.length > 0 && (
            <section aria-labelledby="dubladores" className="rounded-3xl border border-line bg-surface p-5 shadow-card">
              <h2 id="dubladores" className="font-display text-xl font-bold">
                Dublagem japonesa
              </h2>
              <ul className="mt-3 flex flex-col gap-3">
                {c.voices.map((v) => (
                  <li key={v.id} className="flex items-center gap-3">
                    {v.image ? <img src={v.image} alt="" loading="lazy" className="size-12 shrink-0 rounded-full object-cover" /> : <span className="size-12 shrink-0 rounded-full bg-sunken" />}
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{v.name}</p>
                      {v.native && <p className="text-[0.8rem] text-ink-soft">{v.native}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <AdSlot slot="sidebar" className="hidden lg:block" />
        </aside>
      </div>
      <FaixaFim />
    </article>
  );
}
