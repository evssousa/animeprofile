// Peças da Otaku TV (docs/plano-otaku-tv.md): busca, abas, sala escura (player, título e "A seguir"), cartões, fileiras, a lista de
// músicas e o hook das aberturas e encerramentos (AnimeThemes, carregado no navegador). Nada daqui usa cookie nem conta.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Form, Link } from "react-router";
import { Clapperboard, Music, Newspaper, Play, Search, type LucideIcon } from "lucide-react";
import { SelosStreaming, Streaming } from "~/components/anime";
import { Cabecalho } from "~/components/home/Cabecalho";
import { Compartilhar } from "~/components/news/PartesMateria";
import { currentSeason, SEASON_PT, type StreamerKey } from "~/lib/anime";
import { diaPorExtenso } from "~/lib/format";
import { fetchSeasonThemes, searchThemes, type ThemeItem } from "~/lib/themes";
import type { TvVideo } from "~/server/tv/tv.server";

export const ytThumb = (id: string, size: "mq" | "hq" = "hq") => `https://i.ytimg.com/vi/${id}/${size}default.jpg`;

/** Um item tocável: vídeo do YouTube (`src` = id) ou .webm das aberturas e encerramentos (`src` = endereço). */
export type TvItem = {
  key: string;
  kind: "youtube" | "file";
  src: string;
  title: string;
  /** Linha de baixo no player: data da matéria, gêneros do anime ou "Anime, abertura 1". */
  linha: string;
  /** Nome do anime e tipo da música, separados (lista de músicas). */
  anime?: string;
  tipo?: string;
  thumb: string;
  streamers: StreamerKey[];
  postUrl: string | null;
  animeUrl: string | null;
};

export const fromVideo = (v: TvVideo): TvItem => ({
  key: `yt:${v.id}`,
  kind: "youtube",
  src: v.id,
  title: v.title,
  linha: v.date ? diaPorExtenso(v.date) : v.subtitle,
  thumb: ytThumb(v.id),
  streamers: v.streamers ?? [],
  postUrl: v.postUrl,
  animeUrl: v.animeUrl,
});

export const fromTheme = (t: ThemeItem): TvItem => ({
  key: t.key,
  kind: "file",
  src: t.src,
  title: t.song,
  linha: `${t.anime}, ${t.subtitle.toLowerCase()}`,
  anime: t.anime,
  tipo: t.subtitle,
  thumb: t.thumb,
  streamers: [],
  postUrl: null,
  animeUrl: t.anilistId ? `/animes/${t.anilistId}` : null,
});

/* ---------- topo: busca e abas ---------- */

const CAMPO = "h-12 w-full rounded-full bg-sunken pr-5 pl-12 text-ink placeholder:text-ink-soft";

/** Busca por formulário (matérias e trailers): recarrega a lista com `?q=`. A lupa é o botão. */
export function SearchForm({ tab, q, placeholder }: { tab: string; q: string; placeholder: string }) {
  return (
    <Form method="get" role="search" className="relative">
      {tab !== "materias" && <input type="hidden" name="tab" value={tab} />}
      <input type="search" name="q" key={`${tab}:${q}`} defaultValue={q} aria-label={placeholder} placeholder={placeholder} enterKeyHint="search" className={CAMPO} />
      <button type="submit" aria-label="Buscar" className="absolute inset-y-0 left-1 grid w-11 cursor-pointer place-items-center rounded-full text-ink-soft hover:text-link">
        <Search className="size-5" aria-hidden />
      </button>
    </Form>
  );
}

/** Busca sem formulário (músicas): o texto vai direto para o hook `useThemes`. */
export function SearchInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <form role="search" onSubmit={(e) => e.preventDefault()} className="relative">
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} aria-label={placeholder} placeholder={placeholder} className={CAMPO} />
      <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-soft" aria-hidden />
    </form>
  );
}

export type TvTab = "materias" | "trailers" | "musicas";
const ABAS: { tab: TvTab; to: string; nome: string; icone: LucideIcon }[] = [
  { tab: "materias", to: "/otaku-tv", nome: "Das matérias", icone: Newspaper },
  { tab: "trailers", to: "/otaku-tv?tab=trailers", nome: "Trailers", icone: Clapperboard },
  { tab: "musicas", to: "/otaku-tv?tab=musicas", nome: "Aberturas", icone: Music },
];

/** No celular as três dividem a largura, sem ícone; assim nenhuma fica cortada. */
export function AbasTv({ atual }: { atual: TvTab }) {
  return (
    <nav aria-label="Seções da Otaku TV" className="mt-5 -mb-2 sm:mt-6">
      <ul className="flex gap-1.5 sm:gap-2">
        {ABAS.map(({ tab, to, nome, icone: Icone }) => (
          <li key={tab} className="flex-auto sm:flex-none">
            <Link
              to={to}
              aria-current={tab === atual ? "page" : undefined}
              className={`flex h-11 items-center justify-center gap-2 rounded-full px-1.5 text-[0.9rem] font-semibold whitespace-nowrap transition-colors sm:px-4 ${tab === atual ? "bg-gradient-brand" : "bg-sunken hover:text-link"}`}
            >
              <Icone className="size-4 max-sm:hidden" aria-hidden />
              {nome}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/* ---------- sala escura ---------- */

/** Fundo sempre escuro, nos dois temas, com o brilho da capa do que está no player. O brilho fica numa camada própria: o menu de compartilhar pode passar da borda. */
export function Sala({ brilho, children }: { brilho?: string; children: ReactNode }) {
  return (
    <section data-theme="dark" aria-label="Player" className="relative isolate z-10 -mx-4 bg-[#0b0809] text-ink sm:mx-0 sm:rounded-[32px]">
      <div aria-hidden className="absolute inset-0 -z-1 overflow-hidden sm:rounded-[32px]">
        {brilho && <img src={brilho} alt="" className="absolute -top-1/4 -left-1/4 size-[150%] object-cover opacity-30 blur-[60px] saturate-150" />}
        <span className="absolute inset-0 bg-[linear-gradient(transparent_55%,#0b0809)]" />
      </div>
      {children}
    </section>
  );
}

/** Player, título com as ações embaixo e a fila ao lado (no celular, a fila rola para o lado). */
export function Palco({ item, playing, onPlay, shareUrl, fila }: { item: TvItem; playing: boolean; onPlay: () => void; shareUrl: string | null; fila: ReactNode }) {
  return (
    <Sala brilho={item.kind === "youtube" ? ytThumb(item.src, "mq") : item.thumb}>
      <div className={`grid grid-cols-1 gap-x-6 gap-y-5 pb-6 sm:p-6 ${fila ? "lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_330px]" : ""}`}>
        <Player item={item} playing={playing} onPlay={onPlay} />
        <Info item={item} shareUrl={shareUrl} />
        {fila && <div className="relative min-w-0 lg:col-start-2 lg:row-start-1">{fila}</div>}
      </div>
    </Sala>
  );
}

/** Capa grande: começa na de 480 px e troca pela de 1280 px em telas largas, quando o vídeo tem (a capa que falta vem com 120 px). */
function CapaPlayer({ id }: { id: string }) {
  const [grande, setGrande] = useState<string | null>(null);
  useEffect(() => {
    setGrande(null);
    if (window.innerWidth < 640) return;
    const img = new Image();
    img.onload = () => img.naturalWidth > 200 && setGrande(img.src);
    img.src = `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`;
    return () => {
      img.onload = null;
    };
  }, [id]);
  return <img src={grande ?? ytThumb(id)} alt="" fetchPriority="high" width={480} height={360} className="absolute inset-0 size-full object-cover" />;
}

/** Player 16:9. O iframe do YouTube (sem cookies) e o <video> só existem depois do clique: a página abre leve. */
export function Player({ item, playing, onPlay }: { item: TvItem; playing: boolean; onPlay: () => void }) {
  return (
    <div id="player" className="relative aspect-video scroll-mt-[84px] self-start overflow-hidden bg-black sm:rounded-[20px]">
      {playing && item.kind === "youtube" ? (
        <iframe
          key={item.key}
          src={`https://www.youtube-nocookie.com/embed/${item.src}?rel=0&modestbranding=1&playsinline=1&autoplay=1`}
          title={item.title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="absolute inset-0 size-full"
        />
      ) : playing ? (
        <video key={item.key} src={item.src} controls autoPlay playsInline preload="none" poster={item.thumb || undefined} className="absolute inset-0 size-full bg-black object-contain" />
      ) : (
        <button type="button" onClick={onPlay} aria-label={`Assistir: ${item.title}`} className="group absolute inset-0 cursor-pointer">
          {item.kind === "youtube" ? (
            <CapaPlayer id={item.src} />
          ) : (
            item.thumb && (
              <>
                <img src={item.thumb} alt="" className="absolute inset-0 size-full scale-125 object-cover brightness-50 blur-2xl" />
                <img src={item.thumb} alt="" fetchPriority="high" className="absolute top-[10%] left-1/2 aspect-[2/3] h-4/5 -translate-x-1/2 rounded-[14px] object-cover shadow-[0_18px_44px_rgb(0_0_0/.6)]" />
              </>
            )
          )}
          <span className="absolute top-1/2 left-1/2 grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-[#111] shadow-[0_8px_30px_rgb(0_0_0/.5)] motion-safe:transition-transform group-hover:scale-105 sm:size-21">
            <Play className="ml-1 size-7 fill-current sm:size-8" aria-hidden />
          </span>
        </button>
      )}
    </div>
  );
}

/** Título, linha de baixo, onde assistir e as duas ações. */
function Info({ item, shareUrl }: { item: TvItem; shareUrl: string | null }) {
  const acao = item.postUrl ? { to: item.postUrl, nome: "Ler a matéria" } : item.animeUrl ? { to: item.animeUrl, nome: "Ver o anime" } : null;
  return (
    <div className="flex flex-col items-start gap-x-8 gap-y-4 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-1 lg:col-span-full">
      <div className="min-w-0">
        <h2 className="line-clamp-3 font-display text-[1.4rem] leading-tight font-bold text-balance sm:text-[1.75rem]">{item.title}</h2>
        {item.linha && <p className="mt-1.5 text-sm text-[#d3c8c8] sm:text-[15px]">{item.linha}</p>}
        <SelosStreaming em={item.streamers} className="mt-3" />
      </div>
      {(acao || shareUrl) && (
        <div className="flex shrink-0 gap-2">
          {acao && (
            <Link to={acao.to} className="inline-flex h-11 items-center justify-center rounded-full bg-gradient-brand px-5 font-semibold transition hover:opacity-90">
              {acao.nome}
            </Link>
          )}
          {shareUrl && <Compartilhar url={shareUrl} title={item.title} />}
        </div>
      )}
    </div>
  );
}

/** Lista vazia ou busca sem resultado: uma frase e uma ação no lugar do player. */
export function EmptyStage({ text, detalhe, action }: { text: string; detalhe?: string; action?: ReactNode }) {
  return (
    <Sala>
      <div className="grid min-h-64 place-items-center px-4 py-10 text-center sm:min-h-80">
        <div>
          <p className="font-display text-xl font-bold text-balance">{text}</p>
          {detalhe && <p className="mx-auto mt-2 max-w-[52ch] text-[15px] text-[#d3c8c8]">{detalhe}</p>}
          {action && <div className="mt-5">{action}</div>}
        </div>
      </div>
    </Sala>
  );
}

/** Enquanto o AnimeThemes responde. */
export function PlayerSkeleton({ text }: { text: string }) {
  return (
    <Sala>
      <div className="grid grid-cols-1 gap-5 pb-6 sm:p-6">
        <div className="grid aspect-video place-items-center bg-white/5 px-6 motion-safe:animate-pulse sm:rounded-[20px]">
          <p role="status" className="max-w-[40ch] text-center text-[15px] text-[#d3c8c8]">
            {text}
          </p>
        </div>
      </div>
    </Sala>
  );
}

/* ---------- itens clicáveis ---------- */

type Clique = { href: string | null; onPick: (i: TvItem) => void; active?: boolean };

/** Link (o vídeo entra no endereço) ou botão (músicas, que não têm endereço próprio). Cobre o item inteiro. */
function Alvo({ item, href, onPick, active, className, children }: Clique & { item: TvItem; className: string; children: ReactNode }) {
  const atual = active ? "true" : undefined;
  return href ? (
    <Link to={href} preventScrollReset onClick={() => onPick(item)} aria-current={atual} className={className}>
      {children}
    </Link>
  ) : (
    <button type="button" onClick={() => onPick(item)} aria-current={atual} className={`cursor-pointer text-left ${className}`}>
      {children}
    </button>
  );
}

const Tocar = () => (
  <span aria-hidden className="absolute right-1.5 bottom-1.5 grid size-7 place-items-center rounded-full bg-[rgb(10_6_6/.78)] text-white transition-colors group-hover:bg-brand">
    <Play className="ml-0.5 size-3 fill-current" />
  </span>
);

/** "A seguir": ao lado do player (≥ 1024 px, com a altura dele e rolagem por dentro) ou numa faixa que rola para o lado. */
export function UpNext({ items, titulo = "A seguir", hrefFor, onPick }: { items: TvItem[]; titulo?: string; hrefFor: ((i: TvItem) => string) | null; onPick: (i: TvItem) => void }) {
  if (items.length === 0) return null;
  const emPe = items[0].kind === "file";
  return (
    <div className="lg:absolute lg:inset-0 lg:flex lg:flex-col">
      <h2 className="px-4 font-display text-lg font-bold sm:px-0">{titulo}</h2>
      <ol className="mt-2.5 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 [scrollbar-width:none] sm:px-0 lg:min-h-0 lg:flex-1 lg:snap-none lg:flex-col lg:gap-3.5 lg:overflow-x-hidden lg:overflow-y-auto lg:pb-8 lg:[mask-image:linear-gradient(#000_calc(100%-2.5rem),transparent)] lg:[scrollbar-color:rgb(255_255_255/.25)_transparent] lg:[scrollbar-width:thin] [&::-webkit-scrollbar]:hidden">
        {items.map((i) => (
          <li key={i.key} className={`shrink-0 snap-start lg:w-auto ${emPe ? "w-26" : "w-43"}`}>
            <Alvo item={i} href={hrefFor ? hrefFor(i) : null} onPick={onPick} className="group block w-full rounded-xl lg:flex lg:items-center lg:gap-3">
              <span className={`relative block shrink-0 overflow-hidden bg-white/5 ${emPe ? "aspect-[2/3] rounded-xl lg:w-12 lg:rounded-lg" : "aspect-video rounded-xl lg:w-31"}`}>
                {i.thumb && <img src={i.thumb} alt="" loading="lazy" className="size-full object-cover" />}
                {!emPe && <Tocar />}
              </span>
              <span className="mt-1.5 block min-w-0 lg:mt-0">
                <span className={`line-clamp-2 leading-snug font-semibold text-[#e9e0e0] group-hover:underline lg:line-clamp-3 ${emPe ? "text-sm" : "text-[13px]"}`}>{i.title}</span>
                {i.anime && <span className="mt-0.5 line-clamp-1 text-xs text-[#d3c8c8]">{i.anime}</span>}
              </span>
            </Alvo>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Cartão de vídeo. `active`: é o que está no player. */
export function VideoCard({ item, href, onPick, active }: Clique & { item: TvItem }) {
  return (
    <Alvo item={item} href={href} onPick={onPick} active={active} className="group block rounded-[14px]">
      <span className={`relative block aspect-video overflow-hidden rounded-[14px] bg-sunken sm:rounded-[18px] ${active ? "ring-2 ring-brand ring-offset-2 ring-offset-paper" : ""}`}>
        <img src={item.thumb} alt="" loading="lazy" decoding="async" width={480} height={360} className="size-full object-cover motion-safe:transition-transform motion-safe:duration-300 group-hover:scale-[1.03]" />
        <Tocar />
      </span>
      <span className={`mt-2 line-clamp-3 text-sm leading-snug font-semibold group-hover:underline sm:text-[15px] ${active ? "text-link" : ""}`}>{item.title}</span>
      {item.linha && <span className="mt-1 block text-xs text-ink-soft">{item.linha}</span>}
      <Streaming em={item.streamers} />
    </Alvo>
  );
}

type Lista = { items: TvItem[]; hrefFor: (i: TvItem) => string; onPick: (i: TvItem) => void; activeKey: string | null };

export function GradeVideos({ items, hrefFor, onPick, activeKey }: Lista) {
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-5.5 sm:gap-x-5 sm:gap-y-8 md:grid-cols-4">
      {items.map((i) => (
        <li key={i.key} className="min-w-0">
          <VideoCard item={i} href={hrefFor(i)} onPick={onPick} active={i.key === activeKey} />
        </li>
      ))}
    </ul>
  );
}

/** Vídeos de outra categoria, numa fileira que rola para o lado (4 à vista no computador). */
export function Fileira({ slug, nome, items, hrefFor, onPick, activeKey }: Lista & { slug: string; nome: string }) {
  return (
    <section aria-labelledby={`fileira-${slug}`}>
      <Cabecalho id={`fileira-${slug}`} titulo={nome} to={`/categoria/${slug}`} link="Ver notícias" />
      <ul className="-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pt-1 pb-2 [scrollbar-width:none] sm:-mx-1 sm:scroll-px-1 sm:gap-5 sm:px-1 md:[scrollbar-width:thin] [&::-webkit-scrollbar]:hidden">
        {items.map((i) => (
          <li key={i.key} className="w-52 shrink-0 snap-start md:w-[calc((100%-3.75rem)/4)]">
            <VideoCard item={i} href={hrefFor(i)} onPick={onPick} active={i.key === activeKey} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Lista de músicas: capa, nome da música, anime e o tipo. */
export function ListaMusicas({ items, onPick, activeKey }: { items: TvItem[]; onPick: (i: TvItem) => void; activeKey: string | null }) {
  return (
    <ul className="grid grid-cols-1 gap-x-12 lg:grid-cols-2">
      {items.map((i) => {
        const on = i.key === activeKey;
        return (
          <li key={i.key} className="min-w-0 border-b border-line">
            <Alvo item={i} href={null} onPick={onPick} active={on} className="group grid w-full grid-cols-[52px_minmax(0,1fr)_40px] items-center gap-3.5 py-2.5">
              <span className="block h-17 overflow-hidden rounded-[10px] bg-sunken">{i.thumb && <img src={i.thumb} alt="" loading="lazy" decoding="async" className="size-full object-cover" />}</span>
              <span className="min-w-0">
                <span className={`line-clamp-2 leading-snug font-semibold group-hover:underline ${on ? "text-link" : ""}`}>{i.title}</span>
                <span className="mt-0.5 line-clamp-1 text-sm text-ink-soft">{i.anime}</span>
                <span className="block text-xs text-ink-soft">{i.tipo}</span>
              </span>
              <span aria-hidden className={`grid size-10 place-items-center rounded-full ${on ? "bg-gradient-brand" : "bg-sunken group-hover:text-link"}`}>
                <Play className="ml-0.5 size-4 fill-current" />
              </span>
            </Alvo>
          </li>
        );
      })}
    </ul>
  );
}

/* ---------- aberturas e encerramentos (AnimeThemes, no navegador) ---------- */

type Load = { state: "loading" } | { state: "error" } | { state: "ok"; items: ThemeItem[]; hasMore: boolean };

/** Estado da aba das músicas: busca (450 ms de espera), "Carregar mais", "Tentar de novo" e o filtro Abertura/Encerramento. */
export function useThemes() {
  const season = currentSeason();
  const [q, setQ] = useState("");
  const [type, setType] = useState<"ALL" | "OP" | "ED">("ALL");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Load>({ state: "loading" });
  const [retry, setRetry] = useState(0);
  const term = q.trim();
  const seen = useRef(new Map<string, ThemeItem>());

  useEffect(() => {
    const ctl = new AbortController();
    const timer = setTimeout(
      () => {
        setData((d) => (d.state === "ok" && page > 1 ? d : { state: "loading" }));
        const job = term.length >= 2 ? searchThemes(term, ctl.signal).then((items) => ({ items, hasMore: false })) : fetchSeasonThemes(season.season, season.year, page, ctl.signal);
        job
          .then(({ items, hasMore }) => {
            if (term.length < 2 && page === 1) seen.current.clear();
            const merged = term.length < 2 ? [...seen.current.values()] : [];
            for (const it of items) seen.current.set(it.key, it);
            setData({ state: "ok", items: term.length >= 2 ? items : [...merged.filter((m) => !items.some((i) => i.key === m.key)), ...items], hasMore });
          })
          .catch((e) => e?.name !== "AbortError" && setData({ state: "error" }));
      },
      term.length >= 2 ? 450 : 0,
    );
    return () => {
      clearTimeout(timer);
      ctl.abort();
    };
  }, [term, page, retry, season.season, season.year]);

  const items = data.state === "ok" ? data.items.filter((i) => type === "ALL" || i.type === type) : [];
  return {
    state: data.state,
    items,
    hasMore: data.state === "ok" && data.hasMore,
    loadMore: () => setPage((p) => p + 1),
    retry: () => setRetry((n) => n + 1),
    q,
    term,
    setQ: (v: string) => {
      setQ(v);
      setPage(1);
    },
    type,
    setType,
    label: `${SEASON_PT[season.season]} ${season.year}`,
  };
}

/** Seletor Tudo / Aberturas / Encerramentos, em pílulas. */
export function TypeSwitch({ value, onChange }: { value: "ALL" | "OP" | "ED"; onChange: (v: "ALL" | "OP" | "ED") => void }) {
  return (
    <div role="group" aria-label="Tipo de música" className="flex gap-1.5 sm:gap-2">
      {(["ALL", "OP", "ED"] as const).map((t) => (
        <button
          key={t}
          type="button"
          aria-pressed={value === t}
          onClick={() => onChange(t)}
          className={`min-h-10 cursor-pointer rounded-full px-3 text-sm font-semibold min-[360px]:px-4 ${value === t ? "bg-gradient-brand" : "bg-sunken hover:text-link"}`}
        >
          {t === "ALL" ? "Tudo" : t === "OP" ? "Aberturas" : "Encerramentos"}
        </button>
      ))}
    </div>
  );
}
