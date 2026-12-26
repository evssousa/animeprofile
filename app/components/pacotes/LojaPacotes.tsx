// Loja de pacotes em /figurinhas (só no navegador de quem está logado) e a barra de pacotes na página do álbum.
// Geral: 6 figurinhas com raridade mínima. Álbum: também 6 (app/lib/economia/pacotes.ts).
import { useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router";
import { Clock, Coins, Gift, Repeat, Search, Sparkles, X } from "lucide-react";
import { BOTAO_MARCA, BotaoMarca, Esqueleto } from "~/components/base";
import { PACOTES, TIPOS_GERAIS, chancesDoPacote, type TipoPacote } from "~/lib/economia/pacotes";
import { RARITIES, RARITY_LABEL, type AlbumCard, type Rarity } from "~/lib/stickers";
import { Img } from "~/components/stickers";
import { useColecao } from "~/lib/use-colecao";
import { abrirPacoteApi, usePacotes, type Oferta } from "~/lib/use-pacotes";
import type { ResultadoPacote } from "~/server/stickers/pacotes.server";
import { ChancesDialog } from "./ChancesDialog";
import { Estante, ItemEstante } from "./Estante";
import { MiniPacote, paraPacote } from "./PelePacote";
import { RevelacaoPacote } from "./RevelacaoPacote";

const nf = new Intl.NumberFormat("pt-BR");
/** "3 h 20 min" até o próximo pacote do dia (só no navegador de quem está logado). */
function faltaPara(iso: string) {
  const min = Math.max(1, Math.ceil((Date.parse(iso) - Date.now()) / 60_000));
  return [min >= 60 && `${Math.floor(min / 60)} h`, min % 60 > 0 && `${min % 60} min`].filter(Boolean).join(" ");
}
const pct = (n: number) => `${String(n).replace(".", ",")}%`;

/** Janelas vão direto para o <body>: dentro do cartão de sorteio (que tem `isolate`) elas ficavam atrás do quadro da direita. */
const noBody = (n: ReactNode) => (typeof document === "undefined" ? null : createPortal(n, document.body));

type Escolha = { tipo: TipoPacote; albumId?: string | null; precoVisto?: { ap: number } };
type AlbumDaLoja = Pick<AlbumCard, "id" | "slug" | "name" | "coverUrl">;

/** Pacote de um álbum sai com o tema dele no pacotinho; os gerais têm o desenho do tipo. */
const albumDoPacote = (r: ResultadoPacote, a: AlbumDaLoja | null) => (a && r.tipo === "album5" ? paraPacote(a) : null);

/** Cuida de abrir (com `pedido` novo a cada tentativa), do erro e da revelação. */
function useAbrir(recarregar: () => void, setOferta: (o: Oferta) => void) {
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [resultado, setResultado] = useState<ResultadoPacote | null>(null);
  const [ultima, setUltima] = useState<Escolha | null>(null);
  async function abrir(e: Escolha) {
    if (ocupado) return;
    setOcupado(true);
    setErro(null);
    setUltima(e);
    const r = await abrirPacoteApi({ ...e, pedido: crypto.randomUUID() });
    setOcupado(false);
    if (!r.ok) {
      setErro(r.erro);
      if (r.codigo === "preco_mudou") recarregar();
      return;
    }
    setOferta(r.oferta);
    setResultado(r);
  }
  const fechar = () => setResultado(null);
  // Os grátis não têm "Abrir outro".
  const outro =
    ultima && ultima.tipo !== "gratis" && ultima.tipo !== "diario"
      ? () => {
          setResultado(null);
          void abrir(ultima);
        }
      : undefined;
  return { ocupado, erro, resultado, fechar, abrir, outro };
}

type ChancesPagina = { comum: number; raro: number; epico: number; lendario: number; dourado: number } | null;

/** O botão de abrir: quantas vêm, quanto custa e, sem saldo, quanto falta. */
function BotaoAbrir({ tipo, preco, riscado, saldo, livre, volta, ocupado, onClick }: { tipo: TipoPacote; /** Quando o pacote do dia volta; só depois de aberto. */ volta?: string; preco: number; riscado?: number; saldo: number; livre: boolean; ocupado: boolean; onClick: () => void }) {
  const falta = preco - saldo;
  return (
    <div>
      {riscado ? (
        <p className="mb-2 text-center text-xs text-ink-soft">
          De <s>{nf.format(riscado)}</s> por <b className="text-coin">{nf.format(preco)} AP</b>
        </p>
      ) : null}
      <BotaoMarca carregando={ocupado} disabled={!livre || falta > 0} onClick={onClick} className="w-full whitespace-nowrap max-[359px]:px-2 max-[359px]:text-sm">
        {volta ? (
          <>
            <Clock className="size-4 shrink-0" aria-hidden /> Volta em {faltaPara(volta)}
          </>
        ) : tipo === "gratis" || tipo === "diario" ? (
          <>
            <Gift className="size-4" aria-hidden /> Abrir {PACOTES[tipo].quantas} grátis
          </>
        ) : (
          <>
            <Coins className="size-4 shrink-0 max-[359px]:hidden" aria-hidden /> Abrir {PACOTES[tipo].quantas} · {nf.format(preco)} AP
          </>
        )}
      </BotaoMarca>
      <p className="mt-2 text-center text-xs text-ink-soft">
        Saldo: <span className="font-bold text-coin">{nf.format(saldo)} AP</span>
        {falta > 0 && (
          <span className="text-warn">
            {" "}
            · faltam {nf.format(falta)}.{" "}
            <Link to="/check-in" className="font-semibold underline">
              Ganhe no check-in
            </Link>
          </span>
        )}
      </p>
    </div>
  );
}

const LARGURA_ALBUM = 146;
const LARGURA_TIPO = 126;

/** "De onde sortear?": os pacotinhos lado a lado, o geral e um por anime. */
function EscolherAlbum({ albums, ativo, destaqueId, onEscolher, onFechar }: { albums: AlbumCard[]; ativo: string | null; destaqueId: string | null; onEscolher: (id: string | null) => void; onFechar: () => void }) {
  const col = useColecao();
  const [q, setQ] = useState("");
  const lista = albums.filter((a) => a.total > 0 && a.name.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div role="dialog" aria-modal="true" aria-label="De onde sortear?" className="fixed inset-0 z-50 grid grid-cols-1 place-items-center bg-black/70 p-4" onClick={onFechar}>
      <div className="max-h-[calc(100dvh-2rem)] w-full max-w-2xl overflow-x-hidden overflow-y-auto rounded-2xl bg-surface py-5 text-ink" onClick={(e) => e.stopPropagation()}>
        <div className="px-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">De onde sortear?</h2>
            <button type="button" onClick={onFechar} aria-label="Fechar" className="grid size-10 place-items-center rounded-full hover:bg-sunken">
              <X className="size-5" aria-hidden />
            </button>
          </div>
          <p className="mt-1 text-sm text-ink-soft">Todos os álbuns, com pacotes por raridade, ou {PACOTES.album5.quantas} figurinhas de um anime só.</p>
          <label className="relative mt-3 block">
            <span className="sr-only">Buscar álbum</span>
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar álbum…" className="h-10 w-full rounded-md border border-line bg-paper/60 pr-3 pl-9 text-sm" />
          </label>
        </div>
        <Estante rotulo="Pacotes por álbum" escolhido={ativo ?? "todos"} className="mt-2">
          {!q.trim() && (
            <ItemEstante ativo={ativo === null} largura={LARGURA_ALBUM} nome="Todos os álbuns" detalhe={`${PACOTES.geral5_comum.quantas} figurinhas`} onClick={() => onEscolher(null)}>
              <MiniPacote largura={LARGURA_ALBUM} />
            </ItemEstante>
          )}
          {lista.map((a) => (
            <ItemEstante
              key={a.id}
              ativo={ativo === a.id}
              largura={LARGURA_ALBUM}
              nome={a.name}
              detalhe={col.logado && a.total ? `${Math.round(((col.albuns[a.id] ?? 0) / a.total) * 100)}% completo` : `${a.total} figurinhas`}
              selo={
                a.id === destaqueId && (
                  <span className="inline-flex items-center gap-0.5 rounded bg-gradient-brand px-1.5 py-0.5 text-[11px] font-bold tracking-wider uppercase shadow-card">
                    <Sparkles className="size-2.5" aria-hidden /> Promoção
                  </span>
                )
              }
              onClick={() => onEscolher(a.id)}
            >
              <MiniPacote album={paraPacote(a, 320)} largura={LARGURA_ALBUM} />
            </ItemEstante>
          ))}
          {lista.length === 0 && <p className="w-full py-16 text-center text-sm text-ink-soft">Nenhum álbum encontrado.</p>}
        </Estante>
      </div>
    </div>
  );
}

/** Cartão de sorteio. Geral: prateleira com os tipos de pacote. Álbum (pelo "Por anime"): o pacote dele, só de 6. Embaixo, as chances do escolhido. */
export function LojaPacotes({ chances: chancesPagina = null, albums = [], albumId: albumControlado, onAlbum }: { chances?: ChancesPagina; albums?: AlbumCard[]; albumId?: string | null; onAlbum?: (id: string | null) => void }) {
  const [albumLocal, setAlbumLocal] = useState<string | null>(null);
  // A página pode controlar o álbum do sorteio (o "Sortear deste álbum" do destaque da semana); sem isso, o cartão cuida sozinho.
  const albumId = albumControlado !== undefined ? albumControlado : albumLocal;
  const setAlbumId = onAlbum ?? setAlbumLocal;
  const { oferta, fase, carregar, setOferta } = usePacotes(albumId ?? undefined);
  const a = useAbrir(carregar, setOferta);
  const [chances, setChances] = useState(false);
  const [trocar, setTrocar] = useState(false);
  const [geral, setGeral] = useState<TipoPacote | null>(null);
  const album = albumId ? (albums.find((x) => x.id === albumId) ?? null) : null;
  // Sem escolha ainda: o presente, o do dia ou, com os dois já abertos, o Comum+.
  const tipo: TipoPacote = albumId ? "album5" : geral && (geral !== "gratis" || oferta?.gratis) ? geral : oferta?.gratis ? "gratis" : oferta?.diario ? "diario" : "geral5_comum";
  const info = PACOTES[tipo];
  const moldura = "relative isolate w-full min-w-0 scroll-mt-20 overflow-hidden rounded-3xl border-2 border-brand/40 bg-surface p-6 shadow-glow";
  const pesos = oferta?.chances ?? chancesPagina;
  const dourado = oferta?.chances.douradoPct ?? chancesPagina?.dourado;
  const doTipo = pesos && chancesDoPacote(pesos, info.minima);
  const rodape = doTipo && (
    <>
      <div className="mt-4 grid grid-cols-4 gap-1 text-center text-[11px]">
        {RARITIES.map((r) => (
          <div key={r} className={`rounded-md py-1 ${doTipo[r] ? RARITY_TEXTO[r] : "text-ink-soft"}`}>
            <p className="font-bold">{doTipo[r] ? pct(doTipo[r]) : "–"}</p>
            <p className="text-[11px] tracking-wider uppercase">{RARITY_LABEL[r]}</p>
          </div>
        ))}
      </div>
      {info.dourado && dourado ? (
        <div className="mt-2 rounded-md border border-coin/40 bg-coin-soft px-2 py-1.5 text-center">
          <p className="text-[11px] font-bold tracking-widest text-coin uppercase">Pacote dourado · {pct(dourado)}</p>
          <p className="text-[11px] leading-tight text-ink-soft">Chance de todas as figurinhas virem lendárias</p>
        </div>
      ) : null}
    </>
  );
  if (fase === "carregando" && !oferta) return <Esqueleto className="h-[34rem]" />;
  if (fase !== "pronto" || !oferta)
    return (
      <section id="sortear" aria-labelledby="loja-pacotes" className={moldura}>
        <div className="flex items-center justify-center">
          <MiniPacote tipo="geral5_raro" largura={92} className="-mr-7 -rotate-12" />
          <MiniPacote largura={122} className="z-10" />
          <MiniPacote tipo="geral5_lendario" largura={92} className="-ml-7 rotate-12" />
        </div>
        <h2 id="loja-pacotes" className="mt-4 text-center font-display text-lg font-bold">
          Sortear figurinhas
        </h2>
        <p className="text-center text-xs text-ink-soft">{fase === "erro" ? "Não deu para carregar os pacotes agora. Recarregue a página." : `Entre na sua conta para sortear. O primeiro pacote traz ${PACOTES.gratis.quantas} figurinhas de graça, e todo dia tem mais ${PACOTES.diario.quantas}.`}</p>
        {fase !== "erro" && (
          <Link to="/login" className={`${BOTAO_MARCA} mt-4 w-full`}>
            <Sparkles className="size-4" aria-hidden /> Entrar e sortear grátis
          </Link>
        )}
        {rodape}
      </section>
    );
  const sorteavel = !albumId || oferta.albumSorteavel !== false;
  const d = albumId ? oferta.desconto : 0;
  const preco = oferta.ap[tipo];
  const gerais: TipoPacote[] = [oferta.gratis ? "gratis" : "diario", ...TIPOS_GERAIS];
  return (
    <section id="sortear" aria-labelledby="loja-pacotes" className={moldura}>
      {album && (
        <>
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-30 h-4/5" style={{ maskImage: "linear-gradient(to bottom, black 35%, transparent 95%)", WebkitMaskImage: "linear-gradient(to bottom, black 35%, transparent 95%)" }}>
            <Img src={album.coverUrl} name={album.name} className="size-full object-cover object-top opacity-80" />
          </div>
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-20 bg-gradient-to-b from-brand/35 via-brand/10 to-transparent" />
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-transparent via-surface/60 to-surface" />
        </>
      )}
      <div className="flex items-center justify-between gap-3">
        <h2 id="loja-pacotes" className={albumId ? "sr-only" : "font-display text-lg font-bold"}>
          {albumId ? (album?.name ?? "Álbum") : "Pacotes"}
        </h2>
        {albums.length > 0 && (
          <button type="button" onClick={() => setTrocar(true)} className="ml-auto inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full border border-line bg-paper/80 px-3 text-xs font-bold backdrop-blur transition hover:border-brand/40 hover:text-brand">
            <Repeat className="size-3.5" aria-hidden /> {albumId ? "Trocar" : "Por anime"}
          </button>
        )}
      </div>
      {albumId ? (
        <>
          {album && <MiniPacote album={paraPacote(album)} largura={158} className="mx-auto -rotate-3" />}
          <p aria-hidden className="mt-4 truncate text-center font-display text-lg font-bold">
            {album?.name ?? "Álbum"}
          </p>
        </>
      ) : (
        <Estante rotulo="Tipos de pacote" escolhido={tipo} className="-mx-6 mt-1">
          {gerais.map((t) => (
            <ItemEstante key={t} ativo={t === tipo} largura={LARGURA_TIPO} nome={PACOTES[t].nome} detalhe={t === "gratis" || (t === "diario" && oferta.diario) ? "Grátis" : t === "diario" ? "Já aberto" : `${nf.format(oferta.ap[t])} AP`} onClick={() => setGeral(t)}>
              <MiniPacote tipo={t} largura={LARGURA_TIPO} />
            </ItemEstante>
          ))}
        </Estante>
      )}
      <p className="mt-1 mb-4 text-center text-sm text-ink-soft" aria-live="polite">
        <b className="text-ink">{info.quantas} figurinhas</b> · {info.resumo}
      </p>
      {!sorteavel && <p className="mx-auto mb-3 max-w-xs rounded-lg border border-warn/40 bg-warn-soft px-3 py-1.5 text-center text-xs text-warn">Este álbum não tem figurinhas no sorteio agora. Escolha outro em “Trocar”.</p>}
      {d > 0 && (
        <p className="mb-2 flex items-center justify-center gap-1 text-center text-[11px] font-bold tracking-wider text-coin uppercase">
          <Sparkles className="size-3" aria-hidden /> Destaque da semana · -{d}%
        </p>
      )}
      {a.erro && (
        <p role="alert" className="mb-3 rounded-xl border border-brand/40 bg-brand/10 px-3 py-2 text-[0.9rem]">
          {a.erro}
        </p>
      )}
      <BotaoAbrir tipo={tipo} preco={preco} riscado={d > 0 ? oferta.baseAlbum : undefined} saldo={oferta.saldo.ap} livre={sorteavel && (tipo !== "diario" || oferta.diario)} volta={tipo === "diario" && !oferta.diario ? oferta.proximoDiario : undefined} ocupado={a.ocupado} onClick={() => void a.abrir({ tipo, albumId, precoVisto: { ap: preco } })} />
      {rodape}
      <button type="button" onClick={() => setChances(true)} className="mt-2 w-full py-1.5 text-center text-[0.8rem] font-semibold text-link hover:underline">
        Como funcionam as chances
      </button>
      {chances && noBody(<ChancesDialog oferta={oferta} onClose={() => setChances(false)} />)}
      {trocar &&
        noBody(
          <EscolherAlbum
            albums={albums}
            ativo={albumId}
            destaqueId={oferta.destaque?.id ?? null}
            onFechar={() => setTrocar(false)}
            onEscolher={(id) => {
              setAlbumId(id);
              setTrocar(false);
            }}
          />,
        )}
      {a.resultado && <RevelacaoPacote venda={oferta.venda} onVendeu={carregar} r={a.resultado} album={albumDoPacote(a.resultado, album)} onFechar={a.fechar} onOutro={a.outro} />}
    </section>
  );
}

const RARITY_TEXTO: Record<Rarity, string> = { comum: "text-ink-soft", raro: "text-[#0b7a58] dark:text-[#63e6be]", epico: "text-[#6d4fd6] dark:text-[#b197fc]", lendario: "text-coin" };

/** Na página do álbum: o pacote dele, de 6, com o desconto do destaque riscado. */
export function BarraAlbum({ album }: { album: AlbumDaLoja }) {
  const { oferta, fase, carregar, setOferta } = usePacotes(album.id);
  const a = useAbrir(carregar, setOferta);
  if (fase !== "pronto" || !oferta) return null;
  const preco = oferta.ap.album5;
  return (
    <section aria-label="Sortear deste álbum" className="flex items-center gap-4 rounded-xl border border-line bg-surface p-4">
      <MiniPacote album={paraPacote(album)} largura={84} className="-rotate-3" />
      <div className="min-w-0 flex-1 sm:max-w-sm">
        <h2 className="mb-3 font-bold">Sortear deste álbum</h2>
        {oferta.albumSorteavel === false ? (
          <p className="text-[0.9rem] text-ink-soft">Este álbum não tem figurinhas no sorteio agora.</p>
        ) : (
          <BotaoAbrir tipo="album5" preco={preco} riscado={oferta.desconto > 0 ? oferta.baseAlbum : undefined} saldo={oferta.saldo.ap} livre ocupado={a.ocupado} onClick={() => void a.abrir({ tipo: "album5", albumId: album.id, precoVisto: { ap: preco } })} />
        )}
        {a.erro && (
          <p role="alert" className="mt-2 text-[0.9rem] text-brand dark:text-glow">
            {a.erro}
          </p>
        )}
      </div>
      {a.resultado && <RevelacaoPacote venda={oferta.venda} onVendeu={carregar} r={a.resultado} album={albumDoPacote(a.resultado, album)} onFechar={a.fechar} onOutro={a.outro} />}
    </section>
  );
}
