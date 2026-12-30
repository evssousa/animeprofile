// Catálogo de figurinhas (/figurinhas): álbuns e raridades. Só ver; abrir pacotes chega com as contas.
import { PACOTES } from "~/lib/economia/pacotes";
import { BrilhoTopo } from "~/components/BrilhoTopo";
import { BotoesConta } from "~/components/conta/BotoesConta";
import { useSistemas } from "~/components/layout/UserMenu";
import { AdSlot } from "~/components/ads/AdSlot";
import { useMemo, useState } from "react";
import { Link } from "react-router";
import { Album, ChevronRight, Wand2, Circle, CheckCircle2, Clock, Coins, Crown, Flame, Gift, Search, Sparkles, Star, Zap } from "lucide-react";
import type { Route } from "./+types/figurinhas";
import { RARITY_LABEL, RARITY_STYLE, albumPath, type AlbumCard } from "~/lib/stickers";
import { useColecao } from "~/lib/use-colecao";
import { BOTAO_MARCA, Eyebrow, Vazio } from "~/components/base";
import { AlbumTile, Img } from "~/components/stickers";
import { CartaNaLuz } from "~/components/CartaNaLuz";
import { CicloFigurinhas } from "~/components/pacotes/Repetidas";
import { precosVenda } from "~/lib/economia/venda";
import { LojaPacotes } from "~/components/pacotes/LojaPacotes";
import { lerConfig } from "~/server/economia/config.server";
import { seo } from "~/lib/seo";
import { absoluteUrl } from "~/lib/site";
import { listAlbums, rankingPoder, weeklyFeaturedAlbum, type LinhaRanking } from "~/server/stickers/stickers.server";
import { useViewer } from "~/components/layout/UserMenu";
import { figurinhaDoDiaHoje } from "~/server/stickers/pacotes.server";
import { portaoSistema } from "~/server/sistemas/sistemas.server";
import { PAGINA } from "~/lib/layout";

export async function loader({ request }: Route.LoaderArgs) {
  await portaoSistema(request, "figurinhas");
  const [albums, weekly, cfg, ranking, dia] = await Promise.all([listAlbums(), weeklyFeaturedAlbum(), lerConfig().catch(() => null), rankingPoder(5).catch(() => [] as LinhaRanking[]), figurinhaDoDiaHoje().catch(() => null)]);
  // As chances vêm da configuração da economia (o painel Custos edita); sem ela a página só esconde os números.
  const chances = cfg ? { comum: cfg["sorteio.peso_comum"], raro: cfg["sorteio.peso_raro"], epico: cfg["sorteio.peso_epico"], lendario: cfg["sorteio.peso_lendario"], dourado: cfg["sorteio.dourado_bp"] / 100 } : null;
  // "Novo álbum" (cartão grande de Álbuns, como no antigo): o mais recente que não seja o destaque da semana (esse fica no quadro de cima).
  const novo = [...albums].filter((a) => a.total > 0 && a.id !== weekly?.album.id).sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""))[0] ?? null;
  return { albums, featured: novo, semana: weekly ? { album: weekly.album, desconto: weekly.discountPct } : null, dia, chances, ranking, ciclo: cfg ? { precos: precosVenda(cfg), pacote: cfg["pacote.geral5_comum"] } : null };
}

export function meta({ loaderData: d }: Route.MetaArgs) {
  return seo({
    title: "Figurinhas de anime: álbuns e raridades",
    description: "Sorteie figurinhas dos seus animes favoritos, complete álbuns e procure as lendárias.",
    path: "/figurinhas",
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "CollectionPage",
          name: "Figurinhas de anime",
          url: absoluteUrl("/figurinhas"),
          mainEntity: { "@type": "ItemList", itemListElement: (d?.albums ?? []).slice(0, 50).map((a, i) => ({ "@type": "ListItem", position: i + 1, url: absoluteUrl(albumPath(a.slug)), name: a.name })) },
        },
        { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Início", item: absoluteUrl("/") }, { "@type": "ListItem", position: 2, name: "Figurinhas", item: absoluteUrl("/figurinhas") }] },
      ],
    },
  });
}

type Status = "todos" | "completos" | "em-andamento" | "nao-iniciados";
type Sort = "padrao" | "recentes" | "progresso" | "alfabetico" | "tamanho";

const STATUS: { id: Status; label: string; icone: typeof Album }[] = [
  { id: "todos", label: "Todos", icone: Album },
  { id: "completos", label: "Completos", icone: CheckCircle2 },
  { id: "em-andamento", label: "Em andamento", icone: Clock },
  { id: "nao-iniciados", label: "Não iniciados", icone: Circle },
];

const nf = new Intl.NumberFormat("pt-BR");

/** Busca, filtros e ordem dos álbuns (a barra lateral do antigo; no celular fica logo abaixo do título "Álbuns"). */
function Filtros({ q, setQ, status, setStatus, sort, setSort, counts, logado }: { q: string; setQ: (v: string) => void; status: Status; setStatus: (v: Status) => void; sort: Sort; setSort: (v: Sort) => void; counts: Record<Status, number>; logado: boolean }) {
  const rotulo = "mb-2 text-[11px] font-bold tracking-widest text-ink-soft uppercase";
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-line bg-surface p-4">
        <p className={rotulo}>Buscar</p>
        <label className="relative block">
          <span className="sr-only">Buscar álbum</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar anime…" className="h-10 w-full rounded-md border border-line bg-paper/60 pr-3 pl-9 text-sm focus:border-ink-soft focus:outline-none" />
        </label>
      </div>
      <div className="space-y-3 rounded-2xl border border-line bg-surface p-4">
        <p className="text-[11px] font-bold tracking-widest text-ink-soft uppercase">Filtros</p>
        {logado && (
          <div className="grid grid-cols-2 gap-1.5">
            {STATUS.map((t) => {
              const on = status === t.id;
              return (
                <button key={t.id} type="button" onClick={() => setStatus(t.id)} aria-pressed={on} className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-2.5 py-2 text-[11px] font-semibold transition ${on ? "border-transparent bg-gradient-brand shadow-glow" : "border-line bg-paper/40 text-ink-soft hover:border-brand/40 hover:text-ink"}`}>
                  <t.icone className="size-3" aria-hidden />
                  <span className="truncate">{t.label}</span>
                  <span className={`ml-auto rounded px-1 text-[11px] ${on ? "bg-black/20" : "bg-sunken"}`}>{counts[t.id]}</span>
                </button>
              );
            })}
          </div>
        )}
        <label className="block">
          <span className="sr-only">Ordem</span>
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="h-9 w-full rounded-md border border-line bg-paper/60 px-3 text-xs font-medium">
            <option value="padrao">Ordenar: Destaques</option>
            <option value="recentes">Ordenar: Mais recentes</option>
            {logado && <option value="progresso">Ordenar: Progresso</option>}
            <option value="alfabetico">Ordenar: A → Z</option>
            <option value="tamanho">Ordenar: Tamanho do álbum</option>
          </select>
        </label>
      </div>
    </div>
  );
}

/** "Poder da coleção": como a conta funciona (texto do antigo). */
function ComoFunciona() {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <p className="mb-2 flex items-center gap-2 text-[11px] font-bold tracking-widest text-ink-soft uppercase">
        <Zap className="size-4 text-brand dark:text-glow" aria-hidden /> Poder da coleção
      </p>
      <p className="mb-2 text-xs leading-relaxed text-ink-soft">
        Soma o valor de cada figurinha <strong className="text-ink">única</strong>, com base na raridade e nas estrelas.
      </p>
      <ul className="list-inside list-disc space-y-1 text-[11px] text-ink-soft marker:text-brand">
        <li>
          Sobe com figurinhas <strong className="text-ink">inéditas</strong>.
        </li>
        <li>
          Sobe ao <strong className="text-ink">evoluir estrelas</strong>.
        </li>
        <li>
          Cópias viram <strong className="text-ink">fragmentos</strong> ou <strong className="text-ink">AP Coins</strong>.
        </li>
      </ul>
    </div>
  );
}

function Numero({ icone: Icone, tom, valor, rotulo }: { icone: typeof Star; tom: string; valor: string; rotulo: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-line bg-sunken/50 px-3 py-2.5">
      <Icone className={`size-5 shrink-0 ${tom}`} aria-hidden />
      <span className="min-w-0">
        <span className="block font-display text-lg leading-tight font-bold tabular-nums">{valor}</span>
        <span className="block text-[11px] leading-tight text-ink-soft">{rotulo}</span>
      </span>
    </div>
  );
}

type Semana = { album: AlbumCard; desconto: number } | null;
type Dia = { id: string; nome: string | null; thumb: string | null; rarity: string; albumSlug: string | null; pct: number } | null;

/** Destaque da semana: capa grande, desconto no AP, progresso e "Sortear deste álbum" (troca o cartão de sorteio para ele). */
function CartaoSemana({ semana, onSortear }: { semana: NonNullable<Semana>; onSortear: () => void }) {
  const col = useColecao();
  const { album, desconto } = semana;
  const owned = col.logado ? Math.min(col.albuns[album.id] ?? 0, album.total) : 0;
  const pct = album.total ? Math.round((owned / album.total) * 100) : 0;
  return (
    <article className="group relative isolate flex min-h-[240px] flex-col justify-end overflow-hidden rounded-2xl border border-coin/40 p-4 text-white">
      <Img src={album.coverUrl} name={album.name} className="absolute inset-0 -z-20 size-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-black/95 via-black/55 to-black/10" />
      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
        <span className="rounded-md bg-coin px-2 py-0.5 text-[11px] font-bold tracking-widest text-white uppercase dark:text-black">Destaque da semana</span>
        {desconto > 0 && <span className="rounded-md bg-gradient-brand px-2 py-0.5 text-[11px] font-bold tracking-wider">−{desconto}% no AP</span>}
      </div>
      <h3 className="line-clamp-2 font-display text-xl leading-tight font-bold">{album.name}</h3>
      <p className="mt-0.5 text-xs text-white/70">{col.logado ? `${owned}/${album.total} figurinhas · ${pct}%` : `${album.total} figurinhas`}</p>
      {col.logado && (
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/20">
          <div className="h-full bg-gradient-brand" style={{ width: `${pct}%` }} />
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        {col.logado && (
          <button type="button" onClick={onSortear} className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-gradient-brand px-3.5 py-1.5 text-xs font-bold shadow-glow hover:opacity-90">
            <Wand2 className="size-3.5" aria-hidden /> Sortear deste álbum
          </button>
        )}
        <Link to={albumPath(album.slug)} className="inline-flex min-h-9 items-center gap-1 rounded-full border border-white/30 px-3.5 py-1.5 text-xs font-bold hover:bg-white/10">
          Ver álbum <ChevronRight className="size-3.5" aria-hidden />
        </Link>
      </div>
    </article>
  );
}

/** Figurinha do dia: a carta com moldura e brilho, e a chance de sair hoje. */
function CartaoDia({ dia }: { dia: NonNullable<Dia> }) {
  const r = (dia.rarity === "lendario" ? "lendario" : "epico") as "lendario" | "epico";
  const corpo = (
    <>
      <div className="w-[104px] shrink-0">
        <CartaNaLuz raridade={r} nome={dia.nome ?? "Figurinha"} src={dia.thumb} />
      </div>
      <div className="min-w-0">
        <p className="text-[11px] font-bold tracking-widest text-coin uppercase">Figurinha do dia</p>
        <p className="mt-1 line-clamp-2 font-display text-lg leading-tight font-bold">{dia.nome ?? "Figurinha"}</p>
        <p className={`mt-0.5 text-[11px] font-bold tracking-widest uppercase ${r === "lendario" ? "text-coin" : "text-[#8e6cf0] dark:text-[#c8b6ff]"}`}>{RARITY_LABEL[r]}</p>
        <p className="mt-2 text-xs leading-snug text-ink-soft">
          Se sair uma {r === "lendario" ? "lendária" : "épica"} no sorteio geral, {dia.pct}% de chance de ser ela hoje.
        </p>
      </div>
    </>
  );
  const cls = "flex min-h-[240px] items-center gap-4 rounded-2xl border border-coin/40 bg-gradient-to-br from-coin-soft via-surface to-surface p-4";
  return dia.albumSlug ? (
    <Link to={albumPath(dia.albumSlug)} className={`${cls} transition hover:border-coin/70`}>
      {corpo}
    </Link>
  ) : (
    <div className={cls}>{corpo}</div>
  );
}

/** "Sua coleção agora": os destaques do dia (álbum da semana e figurinha do dia), os números da pessoa e as últimas sorteadas. */
function PainelColecao({ albums, semana, dia, onSortearAlbum }: { albums: AlbumCard[]; semana: Semana; dia: Dia; onSortearAlbum: (id: string) => void }) {
  const col = useColecao();
  const v = useViewer();
  const eu = v.fase === "pronto" ? v.username ?? null : null;
  const unicas = Object.keys(col.figurinhas).length;
  const completos = albums.filter((a) => a.total > 0 && (col.albuns[a.id] ?? 0) >= a.total).length;
  const frag = Object.values(col.detalhes).reduce((n, d) => n + d.fragmentos, 0);
  return (
    <div className="flex h-full flex-col gap-5 rounded-3xl border border-line bg-surface p-6 shadow-card">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <Eyebrow>Sua coleção agora</Eyebrow>
          <h2 className="mt-1 font-display text-xl font-bold">Destaques de hoje</h2>
        </div>
        {col.logado && eu && (
          <Link to={`/u/${eu}`} className="inline-flex shrink-0 items-center gap-1 py-1.5 text-xs font-semibold text-brand hover:underline dark:text-glow">
            Ver coleção completa <ChevronRight className="size-3.5" aria-hidden />
          </Link>
        )}
      </div>

      {(semana || dia) && (
        <div className={`grid grid-cols-1 gap-4 ${semana && dia ? "sm:grid-cols-2" : ""}`}>
          {semana && <CartaoSemana semana={semana} onSortear={() => onSortearAlbum(semana.album.id)} />}
          {dia && <CartaoDia dia={dia} />}
        </div>
      )}

      {col.logado ? (
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <Numero icone={Zap} tom="text-coin" valor={nf.format(col.poder)} rotulo="Poder da coleção" />
          <Numero icone={Album} tom="text-brand dark:text-glow" valor={nf.format(unicas)} rotulo="Figurinhas" />
          <Numero icone={Crown} tom="text-coin" valor={nf.format(completos)} rotulo="Álbuns completos" />
          <Numero icone={Sparkles} tom="text-[#2fb68f] dark:text-[#63e6be]" valor={nf.format(frag)} rotulo="Fragmentos" />
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-dashed border-line p-4">
          <Gift className="size-6 shrink-0 text-brand dark:text-glow" aria-hidden />
          <p className="min-w-0 flex-1 text-sm text-ink-soft">
            <b className="text-ink">Comece a sua coleção:</b> o primeiro pacote de {PACOTES.gratis.quantas} figurinhas é por nossa conta.
          </p>
          <BotoesConta className={BOTAO_MARCA} criar="Criar conta e sortear grátis" entrar="Entrar e sortear grátis" />
        </div>
      )}

      {col.logado && col.recentes.length > 0 && (
        <div className="border-t border-line pt-4">
          <p className="mb-2 text-[11px] font-bold tracking-widest text-ink-soft uppercase">Últimas figurinhas sorteadas</p>
          <ul className="flex flex-wrap gap-2">
            {col.recentes.map((r) => (
              <li key={r.id} title={`${r.name ?? "Figurinha"} · ${RARITY_LABEL[r.rarity]}`} className={`size-14 shrink-0 overflow-hidden rounded-lg border-2 bg-sunken ${RARITY_STYLE[r.rarity].border}`}>
                <Img src={r.thumb} name={r.name ?? "?"} className="size-full" />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** Álbum em destaque ("Novo álbum": o mais recente), no formato do antigo: capa à direita com fade, degradê da marca e barra de progresso. */
function AlbumDestaque({ album }: { album: AlbumCard }) {
  const col = useColecao();
  const owned = col.logado ? Math.min(col.albuns[album.id] ?? 0, album.total) : 0;
  const pct = album.total ? Math.round((owned / album.total) * 100) : 0;
  const missing = album.total - owned;
  const complete = col.logado && album.total > 0 && missing === 0;
  const almost = col.logado && !complete && missing > 0 && missing <= 3;
  const mask = "linear-gradient(to left, black 30%, transparent 100%)";
  return (
    <Link to={albumPath(album.slug)} className="group relative block overflow-hidden rounded-3xl border border-brand/30 bg-surface shadow-card transition hover:border-brand/50 hover:shadow-glow">
      {album.coverUrl && (
        <div className="pointer-events-none absolute inset-y-0 right-0 w-3/5 opacity-70 transition group-hover:opacity-90 sm:w-1/2" style={{ maskImage: mask, WebkitMaskImage: mask }}>
          <Img src={album.coverUrl} name={album.name} className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none" />
        </div>
      )}
      <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-brand/40 via-brand/10 to-transparent" />
      <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-paper/80 via-paper/30 to-transparent" />
      <div className="relative flex min-h-[200px] max-w-[60%] flex-col justify-between p-6 sm:min-h-[220px] sm:max-w-[55%] sm:p-8 lg:p-10">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-md bg-gradient-brand px-2.5 py-1 text-[11px] font-bold tracking-widest uppercase">
            {almost ? <Flame className="size-3" aria-hidden /> : <Sparkles className="size-3" aria-hidden />}
            {almost ? "Quase lá!" : "Novo álbum"}
          </span>
          <h3 className="mt-3 line-clamp-2 font-display text-2xl leading-tight font-bold sm:text-3xl">{album.name}</h3>
          <p className="mt-2 text-xs text-ink-soft sm:text-sm">{!col.logado ? `${album.total} figurinhas` : complete ? `Álbum completo · ${album.total} figurinhas` : `Faltam ${missing} pra completar · ${owned}/${album.total}`}</p>
          {col.logado && (
            <div className="mt-3 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-sunken">
              <div className="h-full bg-gradient-brand" style={{ width: `${pct}%` }} />
            </div>
          )}
        </div>
        <span className="mt-5 inline-flex items-center gap-2 text-xs font-bold tracking-wider text-brand uppercase transition group-hover:gap-3 dark:text-glow">
          Explorar álbum <ChevronRight className="size-3.5" aria-hidden />
        </span>
      </div>
      {complete && (
        <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded bg-coin px-2 py-0.5 text-[11px] font-bold tracking-wider text-white uppercase shadow dark:text-black">
          <Crown className="size-3" aria-hidden /> 100%
        </span>
      )}
    </Link>
  );
}

/** Ranking de Poder da Coleção (público; o 1º lugar ganha destaque dourado), como no antigo. */
function RankingPoder({ linhas }: { linhas: LinhaRanking[] }) {
  if (!linhas.length) return null;
  return (
    <section aria-labelledby="ranking-poder" className="rounded-2xl border border-line bg-surface p-6 shadow-card">
      <h2 id="ranking-poder" className="mb-4 flex items-center gap-2 font-display text-xl font-bold">
        <Zap className="size-5 text-coin" aria-hidden /> Ranking de Poder da Coleção
      </h2>
      <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
        {linhas.map((l, i) => (
          <li key={l.username} className={i === 0 ? "col-span-2 sm:col-span-1" : ""}>
            <Link to={`/u/${l.username}`} className={`flex h-full flex-col items-center rounded-xl border p-3 text-center transition hover:border-brand/40 ${i === 0 ? "border-coin/50 bg-gradient-to-br from-coin/10 to-surface" : "border-line bg-paper/40"}`}>
              <span className="relative size-12">
                {l.avatar ? <img src={l.avatar} alt="" loading="lazy" className="size-full rounded-full object-cover" /> : <span className="grid size-full place-items-center rounded-full bg-gradient-brand font-display text-sm font-bold">{l.nome.slice(0, 1).toUpperCase()}</span>}
                {i === 0 && <Crown className="absolute -top-2 -right-1 size-4 text-coin drop-shadow" aria-hidden />}
              </span>
              <span className="mt-2 w-full truncate text-xs font-semibold">{l.nome}</span>
              <span className="text-[11px] text-ink-soft">#{i + 1}</span>
              <span className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-coin">
                <Zap className="size-3" aria-hidden /> {nf.format(l.poder)}
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** "Próximo passo": uma sugestão só, a que faz sentido agora (como no antigo). */
function ProximoPasso({ albums }: { albums: AlbumCard[] }) {
  const col = useColecao();
  let titulo = "Comece a sua coleção";
  let texto = `Entre na sua conta: o primeiro pacote de ${PACOTES.gratis.quantas} figurinhas é por nossa conta.`;
  let to = "/login";
  let rotulo = "Entrar e sortear grátis";
  const cadastro = useSistemas()("cadastro").visivel;
  if (!col.logado && cadastro) [texto, to, rotulo] = [`Crie sua conta: o primeiro pacote de ${PACOTES.gratis.quantas} figurinhas é por nossa conta.`, "/cadastro?redirect=%2Ffigurinhas", "Criar conta e sortear grátis"];
  if (col.logado) {
    const quase = albums
      .map((a) => ({ a, falta: a.total - (col.albuns[a.id] ?? 0) }))
      .filter((x) => x.falta > 0 && (col.albuns[x.a.id] ?? 0) > 0)
      .sort((x, y) => x.falta - y.falta)[0];
    const frag = Object.values(col.detalhes).some((d) => d.fragmentos >= (col.evolucao[d.estrelas] ?? Infinity));
    if (frag) [titulo, texto, to, rotulo] = ["Evolua uma figurinha", "Você já tem fragmentos para subir as estrelas de uma figurinha. Abra o álbum e toque nela.", quase ? albumPath(quase.a.slug) : "/figurinhas", "Ver álbum"];
    else if (quase) [titulo, texto, to, rotulo] = [`Faltam ${quase.falta} em ${quase.a.name}`, "Sorteie deste álbum para completar e ganhar a recompensa.", albumPath(quase.a.slug), "Ver álbum"];
    else [titulo, texto, to, rotulo] = ["Ganhe AP para sortear", "Faça o check-in do dia e complete missões para juntar AP Coins.", "/check-in", "Fazer check-in"];
  }
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-brand/30 bg-gradient-to-r from-brand/10 via-surface to-surface p-5">
      <Sparkles className="size-7 shrink-0 text-brand dark:text-glow" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-bold tracking-[0.22em] text-brand uppercase dark:text-glow">Próximo passo</p>
        <p className="font-display text-lg font-bold">{titulo}</p>
        <p className="text-xs text-ink-soft">{texto}</p>
      </div>
      <Link to={to} className="inline-flex min-h-10 items-center gap-1 rounded-full bg-gradient-brand px-4 py-2 text-sm font-bold shadow-glow hover:opacity-90">
        {rotulo} <ChevronRight className="size-4" aria-hidden />
      </Link>
    </div>
  );
}

export default function Figurinhas({ loaderData }: Route.ComponentProps) {
  const { albums, featured, semana, dia, chances, ranking, ciclo } = loaderData;
  const [albumSorteio, setAlbumSorteio] = useState<string | null>(null);
  const col = useColecao();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<Status>("todos");
  const [sort, setSort] = useState<Sort>("padrao");
  const pctDe = (a: AlbumCard) => (a.total ? (col.albuns[a.id] ?? 0) / a.total : 0);
  const counts = useMemo(() => {
    const completo = (a: AlbumCard) => a.total > 0 && (col.albuns[a.id] ?? 0) >= a.total;
    const nenhuma = (a: AlbumCard) => !(col.albuns[a.id] ?? 0);
    return { todos: albums.length, completos: albums.filter(completo).length, "em-andamento": albums.filter((a) => !completo(a) && !nenhuma(a)).length, "nao-iniciados": albums.filter(nenhuma).length };
  }, [albums, col.albuns]);
  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    let list = albums.filter((a) => !term || a.name.toLowerCase().includes(term));
    if (col.logado && status !== "todos") {
      list = list.filter((a) => {
        const n = col.albuns[a.id] ?? 0;
        return status === "completos" ? a.total > 0 && n >= a.total : status === "em-andamento" ? n > 0 && n < a.total : n === 0;
      });
    }
    list = [...list];
    if (sort === "recentes") list.sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
    if (sort === "progresso") list.sort((a, b) => pctDe(b) - pctDe(a) || a.name.localeCompare(b.name, "pt-BR"));
    if (sort === "alfabetico") list.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
    if (sort === "tamanho") list.sort((a, b) => b.total - a.total);
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [albums, q, status, sort, col.albuns, col.logado]);
  const semFiltro = !q.trim() && status === "todos" && sort === "padrao";
  const grade = featured && semFiltro ? shown.filter((a) => a.id !== featured.id) : shown;
  const filtros = <Filtros q={q} setQ={setQ} status={status} setStatus={setStatus} sort={sort} setSort={setSort} counts={counts} logado={col.logado} />;
  return (
    <>
      <div className={`${PAGINA} relative flex flex-col gap-10`}>
        <BrilhoTopo />
        <header className="relative">
          <Eyebrow>Gacha de Figurinhas</Eyebrow>
          <h1 className="mt-1 font-display text-3xl font-bold md:text-4xl">
            Sorteie. Colecione. <span className="text-gradient-brand">Lendárias esperam.</span>
          </h1>
          <p className="mt-2 max-w-2xl text-ink-soft">Todo dia tem {PACOTES.diario.quantas} figurinhas grátis. Complete álbuns por anime, ganhe prêmios e troque as repetidas por mais pacotes.</p>
        </header>
        <section aria-label="Sorteio e coleção" className="grid grid-cols-1 gap-6 lg:grid-cols-[360px_1fr]">
          <LojaPacotes chances={chances} albums={albums} albumId={albumSorteio} onAlbum={setAlbumSorteio} />
          <PainelColecao
            albums={albums}
            semana={semana}
            dia={dia}
            onSortearAlbum={(id) => {
              setAlbumSorteio(id);
              document.getElementById("sortear")?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
          />
        </section>

        {ciclo && <CicloFigurinhas {...ciclo} />}

        <RankingPoder linhas={ranking} />

        <section aria-labelledby="albuns">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="order-1 min-w-0 space-y-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <Eyebrow>Sua coleção</Eyebrow>
                  <h2 id="albuns" className="mt-1 font-display text-2xl font-bold">
                    Álbuns
                  </h2>
                </div>
              </div>
              <div className="lg:hidden">{filtros}</div>
              {featured && semFiltro && <AlbumDestaque album={featured} />}
              {shown.length === 0 ? (
                <Vazio icone={Album}>{albums.length ? "Nenhum álbum encontrado." : "Os álbuns estão chegando. Volte em breve!"}</Vazio>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                  {grade.map((a) => (
                    <AlbumTile key={a.id} album={a} />
                  ))}
                </div>
              )}
            </div>
            <aside className="order-2 hidden space-y-4 lg:sticky lg:top-4 lg:block lg:self-start">
              {filtros}
              <ComoFunciona />
            </aside>
          </div>
          <div className="mt-6 lg:hidden">
            <ComoFunciona />
          </div>
          <div className="mt-6">
            <ProximoPasso albums={albums} />
          </div>
        </section>
        <AdSlot slot="list" />
      </div>
    </>
  );
}
