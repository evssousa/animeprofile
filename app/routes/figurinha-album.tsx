// Um álbum de figurinhas (/figurinhas/:slug). Filtros por raridade e ordem no navegador.
import { PACOTES } from "~/lib/economia/pacotes";
import { BotoesConta } from "~/components/conta/BotoesConta";
import { AdSlot } from "~/components/ads/AdSlot";
import { useMemo, useState } from "react";
import { data, Link } from "react-router";
import type { Route } from "./+types/figurinha-album";
import { useColecao } from "~/lib/use-colecao";
import { useLuzDaLista } from "~/lib/use-inclinar";
import { Barra } from "~/components/base";
import { ChevronLeft, Crown, Gift, Sparkles } from "lucide-react";
import { FigurinhaAmpliada } from "~/components/FigurinhaAmpliada";
import { StickerCard } from "~/components/stickers";
import { BarraAlbum } from "~/components/pacotes/LojaPacotes";
import { MOSTRAR_ABERTAS, RARITIES, RARITY_LABEL, albumPath, rarityCount, type Rarity, type StickerData, type AlbumCard } from "~/lib/stickers";
import { seo } from "~/lib/seo";
import { absoluteUrl } from "~/lib/site";
import { getAlbum } from "~/server/stickers/stickers.server";
import { portaoSistema } from "~/server/sistemas/sistemas.server";
import { CONTEINER, PAGINA_SEM_TOPO } from "~/lib/layout";

export async function loader({ params, request }: Route.LoaderArgs) {
  await portaoSistema(request, "figurinhas");
  const found = await getAlbum(params.slug);
  if (!found) throw data(null, { status: 404 });
  return found;
}

export function meta({ loaderData: d }: Route.MetaArgs) {
  if (!d) return [{ title: "Álbum não encontrado | Anime Profile" }];
  const a = d.album;
  const path = albumPath(a.slug);
  return seo({
    title: `Álbum ${a.name} — Figurinhas`,
    description: a.description || `Colecione as ${a.total} figurinhas do álbum ${a.name} no Anime Profile e procure as lendárias.`,
    path,
    image: a.coverUrl,
    noindex: a.total === 0,
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        { "@type": "CollectionPage", name: `Álbum ${a.name}`, url: absoluteUrl(path), about: a.name, inLanguage: "pt-BR" },
        { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Figurinhas", item: absoluteUrl("/figurinhas") }, { "@type": "ListItem", position: 2, name: a.name, item: absoluteUrl(path) }] },
      ],
    },
  });
}

type Sort = "numero" | "raridade" | "quantidade" | "nome";
type Posse = "todas" | "obtidas" | "faltando";

const RARITY_PILL: Record<Rarity, string> = { comum: "border-line text-ink-soft", raro: "border-[#63e6be]/50 text-[#2fb68f] dark:text-[#63e6be]", epico: "border-[#b197fc]/50 text-[#8e6cf0] dark:text-[#b197fc]", lendario: "border-coin/50 text-coin" };

export default function Album({ loaderData }: Route.ComponentProps) {
  const { album, stickers } = loaderData;
  const [rarity, setRarity] = useState<Rarity | "todas">("todas");
  const [posse, setPosse] = useState<Posse>("todas");
  const [sort, setSort] = useState<Sort>("numero");
  const [asc, setAsc] = useState(true);
  const col = useColecao();
  const meus = stickers.filter((x) => (col.figurinhas[x.id] ?? 0) > 0).length;
  const pct = album.total ? Math.round((meus / album.total) * 100) : 0;
  const [open, setOpen] = useState<StickerData | null>(null);
  const faltam = useMemo(() => {
    const n: Partial<Record<Rarity, number>> = {};
    for (const s of stickers) if (!(col.figurinhas[s.id] ?? 0)) n[s.rarity] = (n[s.rarity] ?? 0) + 1;
    return [...RARITIES].reverse().filter((r) => n[r]).map((r) => [r, n[r]!] as const);
  }, [stickers, col.figurinhas]);
  const shown = useMemo(() => {
    const tem = (s: StickerData) => col.figurinhas[s.id] ?? 0;
    const dir = asc ? 1 : -1;
    const list = stickers.filter((s) => (rarity === "todas" || s.rarity === rarity) && (posse === "todas" || (posse === "obtidas" ? tem(s) > 0 : tem(s) === 0)));
    list.sort((a, b) => {
      if (sort === "raridade") return (RARITIES.indexOf(a.rarity) - RARITIES.indexOf(b.rarity) || a.number - b.number) * dir;
      if (sort === "quantidade") return (tem(a) - tem(b) || a.number - b.number) * dir;
      if (sort === "nome") return (a.name ?? "").localeCompare(b.name ?? "", "pt-BR") * dir;
      return (a.number - b.number) * dir;
    });
    return list;
  }, [stickers, rarity, posse, sort, asc, col.figurinhas]);
  // Os cartões abertos mudam com o filtro e quando a coleção de quem está logado chega.
  const luz = useLuzDaLista<HTMLDivElement>(`${shown.map((x) => x.id).join()}|${Object.keys(col.figurinhas).length}`);
  const chip = (on: boolean) => `shrink-0 min-h-9 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition ${on ? "border-transparent bg-gradient-brand shadow-glow" : "border-line bg-surface text-ink-soft hover:border-brand/40 hover:text-ink"}`;
  const sel = "h-9 rounded-md border border-line bg-paper/60 px-2 text-xs font-medium";
  const counts = RARITIES.filter((r) => album.byRarity[r] > 0)
    .reverse()
    .map((r) => rarityCount(r, album.byRarity[r]))
    .join(" · ");
  const completo = col.logado && album.total > 0 && meus >= album.total;
  return (
    <>
      <div className={`${CONTEINER} pt-6`}>
        <Link to="/figurinhas" className="inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-ink-soft transition hover:text-brand">
          <ChevronLeft className="size-3.5" aria-hidden /> Voltar para figurinhas
        </Link>
      </div>
      <div className={`${PAGINA_SEM_TOPO} pt-3`}>
        <div className="rounded-2xl border border-line bg-surface p-4 shadow-card sm:p-6">
          <p className="text-[11px] font-bold tracking-[0.22em] text-brand uppercase dark:text-glow">Álbum de figurinhas</p>
          <h1 className="mt-1 flex flex-wrap items-center gap-3 font-display text-2xl font-bold md:text-3xl">
            {album.name}
            {completo && (
              <span className="inline-flex items-center gap-1 rounded border border-coin/40 bg-coin-soft px-2 py-0.5 text-[11px] font-bold tracking-wider text-coin uppercase">
                <Crown className="size-3" aria-hidden /> Completo
              </span>
            )}
          </h1>
          {album.description && <p className="mt-1 max-w-2xl text-sm text-ink-soft">{album.description}</p>}
          <p className="mt-1 text-sm text-ink-soft">
            {col.logado ? `${meus} de ${album.total} figurinhas coletadas · ${pct}% completo` : `${album.total} ${album.total === 1 ? "figurinha" : "figurinhas"}`}
            {counts && ` · ${counts}`}
            {album.inactive > 0 && ` · ${album.inactive} não ${album.inactive === 1 ? "sai" : "saem"} mais no sorteio`}
            {album.anilistId && (
              <>
                {" · "}
                <Link to={`/animes/${album.anilistId}`} className="font-semibold text-brand hover:underline dark:text-glow">
                  Ver o anime
                </Link>
              </>
            )}
          </p>
          {col.logado && <Barra valor={meus} max={album.total} rotulo={`Progresso do álbum ${album.name}`} fina className="mt-3" />}

          {col.logado && !completo && album.total > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-ink-soft">Faltam:</span>
              {faltam.map(([r, n]) => (
                <span key={r} className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${RARITY_PILL[r]}`}>
                  {rarityCount(r, n)}
                </span>
              ))}
            </div>
          )}

          {!col.logado && (
            <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-brand/30 bg-gradient-to-r from-brand/10 via-surface to-surface p-4">
              <Gift className="size-6 shrink-0 text-brand dark:text-glow" aria-hidden />
              <div className="min-w-0 flex-1 max-sm:basis-[70%]">
                <p className="font-display font-bold">Comece a sua coleção</p>
                <p className="text-xs text-ink-soft">Com uma conta, o primeiro pacote de {PACOTES.gratis.quantas} figurinhas é por nossa conta. As que você ainda não tem aparecem em silhueta.</p>
              </div>
              <BotoesConta
                className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-gradient-brand px-4 py-2 text-xs font-bold shadow-glow"
                criar={<><Sparkles className="size-3.5" aria-hidden /> Criar conta e sortear grátis</>}
                entrar={<><Sparkles className="size-3.5" aria-hidden /> Entrar e sortear grátis</>}
              />
            </div>
          )}

          <div className="mt-4">
            <BarraAlbum album={album} />
          </div>

          {album.total === 0 ? (
            <p className="mt-4 text-ink-soft">Este álbum ainda não tem figurinhas.</p>
          ) : (
            <>
              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <div className="-mx-1 flex items-center gap-1.5 overflow-x-auto px-1 [scrollbar-width:none]" role="group" aria-label="Raridade">
                  <button type="button" className={chip(rarity === "todas")} aria-pressed={rarity === "todas"} onClick={() => setRarity("todas")}>
                    Todas
                  </button>
                  {RARITIES.map((r) => (
                    <button key={r} type="button" className={chip(rarity === r)} aria-pressed={rarity === r} onClick={() => setRarity(r)}>
                      {RARITY_LABEL[r]}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
                  {col.logado && (
                    <label>
                      <span className="sr-only">Posse</span>
                      <select value={posse} onChange={(e) => setPosse(e.target.value as Posse)} className={sel}>
                        <option value="todas">Todas</option>
                        <option value="obtidas">Só obtidas</option>
                        <option value="faltando">Só faltando</option>
                      </select>
                    </label>
                  )}
                  <label>
                    <span className="sr-only">Ordem</span>
                    <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className={sel}>
                      <option value="numero">Ordenar: Número</option>
                      <option value="raridade">Ordenar: Raridade</option>
                      {col.logado && <option value="quantidade">Ordenar: Quantidade</option>}
                      <option value="nome">Ordenar: Nome</option>
                    </select>
                  </label>
                  <button type="button" onClick={() => setAsc((v) => !v)} className="h-9 rounded-md border border-line bg-paper/60 px-2.5 text-xs font-bold hover:border-brand/40" aria-label={asc ? "Ordem crescente" : "Ordem decrescente"}>
                    {asc ? "↑ Asc" : "↓ Desc"}
                  </button>
                </div>
              </div>
              <p className="mt-3 text-[11px] text-ink-soft">
                Mostrando {shown.length} de {album.total}
              </p>
              {shown.length === 0 ? (
                <p className="mt-4 rounded-2xl border border-dashed border-line py-10 text-center text-sm text-ink-soft">Nenhuma figurinha com esses filtros.</p>
              ) : (
                <div ref={luz} className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-5">
                  {shown.map((s) => (
                    <StickerCard key={s.id} sticker={s} anime={album.name} onOpen={setOpen} />
                  ))}
                </div>
              )}
            </>
          )}
        </div>
        <AdSlot slot="list" />
      </div>
      {open && <FigurinhaAmpliada sticker={open} lista={shown.filter((s) => MOSTRAR_ABERTAS || (col.figurinhas[s.id] ?? 0) > 0)} anime={album.name} onTrocar={setOpen} onClose={() => setOpen(null)} />}
    </>
  );
}
