// Peças da Busca (/busca): o anime que a pessoa procura em destaque, álbuns, pessoas, buscas recentes e o que descobrir.
import { type ReactNode, useEffect, useState } from "react";
import { Link } from "react-router";
import { ArrowRight, Clock, Newspaper, Sticker } from "lucide-react";
import { AnimePoster, Cover, PosterGrid, SelosStreaming } from "~/components/anime";
import { BOTAO_MARCA } from "~/components/base";
import { Capa, Detalhe, PILULA } from "~/components/news/Pecas";
import { Img } from "~/components/stickers";
import { FORMAT_PT, genrePt, quandoSai } from "~/lib/anime";
import { lerBuscas, limparBuscas } from "~/lib/buscas-recentes";
import { albumPath, type AlbumCard } from "~/lib/stickers";
import type { AnimeAchado } from "~/server/anime/anime.server";
import type { Descobrir } from "~/server/busca.server";
import type { Pessoa } from "~/server/perfil/busca.server";

export const Titulo = ({ id, children, ver }: { id: string; children: ReactNode; ver?: { to: string; texto: string } }) => (
  <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
    <h2 id={id} className="font-display text-xl font-bold sm:text-2xl">{children}</h2>
    {ver && (
      <Link to={ver.to} className="inline-flex min-h-8 items-center gap-1 text-sm font-semibold text-link hover:underline">
        {ver.texto} <ArrowRight className="size-4" aria-hidden />
      </Link>
    )}
  </div>
);

const BOTAO_VIDRO = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-white/15 px-5 text-sm font-semibold text-white transition hover:bg-white/25";

/** O anime que a pessoa quase certamente procura, com os caminhos dele no site. */
export function Destaque({ anime: a, album, materias, agora }: { anime: AnimeAchado; album: AlbumCard | null; materias: { total: number; to: string }; agora: number }) {
  const vem = a.nextAiringAt && Date.parse(a.nextAiringAt) > agora ? a.nextAiringAt : null;
  const linha = [a.format && (FORMAT_PT[a.format] ?? a.format), a.status === "RELEASING" ? a.seasonYear && `desde ${a.seasonYear}` : a.seasonYear, a.episodes && a.episodes > 1 && `${a.episodes} episódios`, a.score != null && `nota ${a.score}%`].filter(Boolean).join(", ");
  return (
    <article aria-labelledby="destaque-t" className="relative -mx-4 overflow-hidden bg-night text-white sm:mx-0 sm:rounded-[28px]">
      {a.banner && <img src={a.banner} alt="" decoding="async" className="absolute inset-0 size-full object-cover object-[50%_30%]" />}
      <div className="absolute inset-0 bg-[linear-gradient(rgb(10_5_6/.62),rgb(10_5_6/.94))] sm:bg-[linear-gradient(90deg,rgb(10_5_6/.95),rgb(10_5_6/.72)_52%,rgb(10_5_6/.2))]" aria-hidden />
      <div className="relative grid grid-cols-[104px_minmax(0,1fr)] items-center gap-x-4 gap-y-5 p-4 sm:grid-cols-[168px_minmax(0,1fr)] sm:gap-x-7 sm:p-7">
        <Cover src={a.cover} color={a.color} className="aspect-[2/3] w-full rounded-2xl shadow-card sm:row-span-2" />
        <div className="min-w-0 sm:self-end">
          <h2 id="destaque-t" className="line-clamp-3 font-display text-2xl leading-tight font-bold text-balance sm:text-4xl">{a.title}</h2>
          {a.titleEnglish && a.titleEnglish.toLowerCase() !== a.title.toLowerCase() && <p className="mt-1 line-clamp-2 text-sm text-[#e6dcdc]">{a.titleEnglish}</p>}
          <p className="mt-2 text-sm text-[#e6dcdc] sm:text-base">{linha}</p>
          {a.genres.length > 0 && <p className="text-sm text-[#e6dcdc]">{a.genres.slice(0, 3).map(genrePt).join(", ")}</p>}
          {vem && <p className="mt-1.5 text-sm font-semibold sm:text-base">Episódio {a.nextEpisode}: {quandoSai(vem, agora)}</p>}
          <SelosStreaming em={a.streamers} className="mt-3 max-sm:hidden" />
        </div>
        <div className="col-span-2 flex flex-wrap gap-2.5 sm:col-span-1 sm:col-start-2 sm:self-start">
          <Link to={a.url} className={`${BOTAO_MARCA} max-sm:w-full`}>Abrir a ficha do anime</Link>
          {album && (
            <Link to={albumPath(album.slug)} className={`${BOTAO_VIDRO} max-sm:flex-1`}>
              <Sticker className="size-4 shrink-0" aria-hidden /> Figurinhas
            </Link>
          )}
          {materias.total > 0 && (
            <Link to={materias.to} className={`${BOTAO_VIDRO} max-sm:flex-1`}>
              <Newspaper className="size-4 shrink-0" aria-hidden /> {materias.total === 1 ? "1 notícia" : `${materias.total.toLocaleString("pt-BR")} notícias`}
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

const CARTAO = "group flex items-center gap-3.5 rounded-2xl bg-surface p-3 shadow-card transition-colors hover:bg-sunken";

export const Albuns = ({ albuns, className }: { albuns: AlbumCard[]; className: string }) => (
  <ul className={`grid gap-3 ${className}`}>
    {albuns.map((a) => (
      <li key={a.id} className="min-w-0">
        <Link to={albumPath(a.slug)} className={CARTAO}>
          <Img src={a.coverUrl} name={a.name} className="size-16 shrink-0 rounded-xl" />
          <span className="min-w-0">
            <span className="line-clamp-2 leading-snug font-semibold group-hover:underline">{a.name}</span>
            <span className="block text-[0.82rem] text-ink-soft">{a.total === 1 ? "1 figurinha" : `${a.total} figurinhas`} para colecionar</span>
          </span>
        </Link>
      </li>
    ))}
  </ul>
);

export const Pessoas = ({ pessoas, className }: { pessoas: Pessoa[]; className: string }) => (
  <ul className={`grid gap-3 ${className}`}>
    {pessoas.map((u) => (
      <li key={u.username} className="min-w-0">
        <Link to={`/u/${u.username}`} className={CARTAO}>
          {u.avatar ? <img src={u.avatar} alt="" width={48} height={48} loading="lazy" className="size-12 shrink-0 rounded-full object-cover" /> : <span className="grid size-12 shrink-0 place-items-center rounded-full bg-brand font-bold text-brand-ink">{u.nome[0]?.toUpperCase()}</span>}
          <span className="min-w-0">
            <span className="block truncate font-semibold group-hover:underline">{u.nome}</span>
            <span className="block truncate text-[0.82rem] text-ink-soft">@{u.username}, nível {u.nivel}</span>
          </span>
        </Link>
      </li>
    ))}
  </ul>
);

/** O que a pessoa já buscou neste aparelho. */
function Recentes() {
  const [termos, setTermos] = useState<string[]>([]);
  useEffect(() => setTermos(lerBuscas()), []);
  if (!termos.length) return null;
  return (
    <section aria-labelledby="recentes-t">
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <h2 id="recentes-t" className="font-display text-xl font-bold sm:text-2xl">Suas buscas recentes</h2>
        <button type="button" onClick={() => setTermos(limparBuscas())} className="min-h-8 text-sm font-semibold text-link hover:underline">Limpar</button>
      </div>
      <ul className="flex flex-wrap gap-2">
        {termos.map((t) => (
          <li key={t} className="max-w-full">
            <Link to={`/busca?q=${encodeURIComponent(t)}`} className={`${PILULA} max-w-full gap-2`}>
              <Clock className="size-4 shrink-0 text-ink-soft" aria-hidden /> <span className="truncate">{t}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Sem busca, ou quando ela não acha nada: assuntos em alta, animes da semana e as mais lidas. */
export function Descubra({ d }: { d: Descobrir }) {
  return (
    <>
      <Recentes />
      {d.emAlta.length > 0 && (
        <section aria-labelledby="alta-t">
          <Titulo id="alta-t">Assuntos em alta</Titulo>
          <ul className="flex flex-wrap gap-2">
            {d.emAlta.map((t) => (
              <li key={t.slug}>
                <Link to={`/tag/${t.slug}`} className={PILULA}>{t.nome}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {d.animes.length > 0 && (
        <section aria-labelledby="semana-t">
          <Titulo id="semana-t" ver={{ to: "/animes", texto: "Ver todos os animes" }}>Animes em alta na semana</Titulo>
          <PosterGrid>{d.animes.map((a) => <AnimePoster key={a.id} anime={a} />)}</PosterGrid>
        </section>
      )}
      {d.lidas.length > 0 && (
        <section aria-labelledby="lidas-t">
          <Titulo id="lidas-t" ver={{ to: "/noticias", texto: "Ver todas as notícias" }}>Mais lidas da semana</Titulo>
          <ul className="grid grid-cols-1 gap-x-7 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
            {d.lidas.map((p) => (
              <li key={p.id} className="group relative grid grid-cols-[112px_minmax(0,1fr)] items-center gap-3.5">
                <Capa src={p.image} largura={320} className="aspect-[4/3] w-full rounded-xl" />
                <div className="min-w-0">
                  <h3 className="font-sans text-[15px] leading-snug font-semibold">
                    <Link to={p.url} className="line-clamp-3 after:absolute after:inset-0 group-hover:underline">{p.title}</Link>
                  </h3>
                  <Detalhe p={p} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
