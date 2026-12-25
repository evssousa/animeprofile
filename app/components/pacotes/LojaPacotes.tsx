// Loja de pacotes em /figurinhas (só no navegador de quem está logado) e a barra de pacotes na página do álbum.
import { useMemo, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router";
import { CheckCircle2, Coins, Gem, Gift, Repeat, Search, Sparkles, Wand2, X } from "lucide-react";
import { BOTAO_MARCA, BotaoMarca, Esqueleto } from "~/components/base";
import { RARITIES, RARITY_LABEL, type AlbumCard, type Rarity } from "~/lib/stickers";
import { Img } from "~/components/stickers";
import { useColecao } from "~/lib/use-colecao";
import { abrirPacoteApi, usePacotes, type Oferta } from "~/lib/use-pacotes";
import type { ResultadoPacote, TipoPacote } from "~/server/stickers/pacotes.server";
import { ChancesDialog } from "./ChancesDialog";
import { MiniPacote, paraPacote } from "./PelePacote";
import { RevelacaoPacote } from "./RevelacaoPacote";

const nf = new Intl.NumberFormat("pt-BR");

/** Janelas vão direto para o <body>: dentro do cartão de sorteio (que tem `isolate`) elas ficavam atrás do quadro da direita. */
const noBody = (n: ReactNode) => (typeof document === "undefined" ? null : createPortal(n, document.body));

type Escolha = { tipo: TipoPacote; albumId?: string | null; precoVisto: { ap?: number; rubis?: number } };

/** Pacote de um álbum sai com o tema dele no pacotinho; o geral, com a marca do site. */
const albumDoPacote = (r: ResultadoPacote, a: AlbumDaLoja | null) => (a && r.tipo.includes("album") ? paraPacote(a) : null);
type AlbumDaLoja = Pick<AlbumCard, "id" | "slug" | "name" | "coverUrl">;

/** Cuida de abrir (com `pedido` novo a cada tentativa), do erro e da revelação. `abrirVarios` faz vários pacotes em fila e junta tudo numa revelação só. */
function useAbrir(recarregar: () => void, setOferta: (o: Oferta) => void) {
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [resultado, setResultado] = useState<ResultadoPacote | null>(null);
  const [ultima, setUltima] = useState<Escolha[] | null>(null);
  async function abrirVarios(lotes: Escolha[]) {
    if (ocupado || !lotes.length) return;
    setOcupado(true);
    setErro(null);
    setUltima(lotes);
    let junto = null as ResultadoPacote | null;
    for (const e of lotes) {
      const r = await abrirPacoteApi({ ...e, pedido: crypto.randomUUID() });
      if (!r.ok) {
        setErro(junto ? `${r.erro} (os pacotes anteriores já foram abertos)` : r.erro);
        if (r.codigo === "preco_mudou") recarregar();
        break;
      }
      setOferta(r.oferta);
      junto = junto
        ? { ...junto, figurinhas: [...junto.figurinhas, ...r.figurinhas], dourado: junto.dourado || r.dourado, xp: junto.xp + r.xp, novas: junto.novas + r.novas, fragmentos: junto.fragmentos + r.fragmentos, custo: { ap: junto.custo.ap + r.custo.ap, rubis: junto.custo.rubis + r.custo.rubis, desconto: r.custo.desconto }, albumCompleto: junto.albumCompleto ?? r.albumCompleto }
        : r;
    }
    setOcupado(false);
    if (junto) setResultado(junto);
  }
  const abrir = (e: Escolha) => abrirVarios([e]);
  const fechar = () => setResultado(null);
  return { ocupado, erro, resultado, fechar, abrir, abrirVarios, outro: ultima ? () => { setResultado(null); void abrirVarios(ultima); } : undefined };
}

function CartaoPreco({ titulo, sub, preco, moeda, saldo, riscado, etiqueta, onClick, ocupado }: { titulo: string; sub?: string; preco: number; moeda: "ap" | "rubis"; saldo: number; riscado?: number; etiqueta?: string; onClick: () => void; ocupado: boolean }) {
  const falta = preco - saldo;
  const sem = falta > 0;
  return (
    <button type="button" onClick={onClick} disabled={sem || ocupado} className={`relative rounded-2xl border border-line p-4 text-left hover:border-brand/50 disabled:cursor-not-allowed ${sem ? "opacity-60" : ""}`}>
      {etiqueta && <span className="absolute top-2 right-2 rounded-full bg-ok-soft px-2 py-0.5 text-[0.7rem] font-bold text-ok">{etiqueta}</span>}
      <span className="block font-bold">{titulo}</span>
      {sub && <span className="block text-[0.8rem] text-ink-soft">{sub}</span>}
      <span className="mt-2 flex items-center gap-1.5 font-extrabold tabular-nums">
        {moeda === "ap" ? <Coins className="size-4 text-warn" aria-hidden /> : <Gem className="size-4" aria-hidden />}
        {riscado && <span className="text-[0.85rem] font-semibold text-ink-soft line-through">{nf.format(riscado)}</span>}
        <span className={riscado ? "text-brand dark:text-glow" : ""}>{nf.format(preco)}</span> {moeda === "ap" ? "AP" : preco === 1 ? "Rubi" : "Rubis"}
      </span>
      {sem && (
        <span className="mt-1 block text-[0.8rem] text-warn">
          Faltam {nf.format(falta)} {moeda === "ap" ? "AP" : "Rubis"}{" "}
          {moeda === "ap" && (
            <Link to="/check-in" className="font-semibold underline" onClick={(e) => e.stopPropagation()}>
              Ganhe no check-in
            </Link>
          )}
        </span>
      )}
    </button>
  );
}

type ChancesPagina = { comum: number; raro: number; epico: number; lendario: number; dourado: number } | null;
type Pacote = { tipo: TipoPacote; tam: number; custo: number };

/** Maior quantidade que o saldo paga com estes pacotes (o maior primeiro), até o teto. */
function planejar(n: number, pacotes: Pacote[]) {
  const lotes: Pacote[] = [];
  let custo = 0;
  let resta = n;
  for (const p of [...pacotes].sort((x, y) => y.tam - x.tam)) {
    while (resta >= p.tam) {
      lotes.push(p);
      custo += p.custo;
      resta -= p.tam;
    }
  }
  return { lotes, custo };
}
function maximo(saldo: number, pacotes: Pacote[], teto = 200) {
  let melhor = 0;
  for (let n = 1; n <= teto; n++) if (planejar(n, pacotes).custo <= saldo) melhor = n;
  return melhor;
}

/** "Quantas figurinhas sortear?": barra, número, atalhos, custo e o que sobra. */
function EscolherQuantidade({ saldo, pacotes, albumId, onFechar, onConfirmar }: { saldo: number; pacotes: Pacote[]; albumId?: string; onFechar: () => void; onConfirmar: (l: Escolha[]) => void }) {
  const max = useMemo(() => maximo(saldo, pacotes), [saldo, pacotes]);
  const [n, setN] = useState(Math.min(10, max) || 1);
  const plano = useMemo(() => planejar(n, pacotes), [n, pacotes]);
  const atalhos = [10, 50, 100].filter((c) => c < max);
  return (
    <div role="dialog" aria-modal="true" aria-label="Quantas figurinhas sortear?" className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" onClick={onFechar}>
      <div className="w-full max-w-md rounded-2xl bg-surface p-5 text-ink" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Quantas figurinhas sortear?</h2>
          <button type="button" onClick={onFechar} aria-label="Fechar" className="grid size-10 place-items-center rounded-full hover:bg-sunken">
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <p className="mt-1 text-sm text-ink-soft">{max ? `Seu saldo paga até ${nf.format(max)} figurinhas de uma vez.` : "Saldo insuficiente para sortear agora."}</p>
        {max > 0 && (
          <div className="mt-4 space-y-4">
            <div className="flex items-center gap-3">
              <input type="range" min={1} max={max} value={n} onChange={(e) => setN(Number(e.target.value))} className="flex-1 accent-[var(--brand)]" aria-label="Quantidade de figurinhas" />
              <input type="number" min={1} max={max} value={n} onChange={(e) => setN(Math.max(1, Math.min(max, Math.floor(Number(e.target.value) || 1))))} className="h-9 w-20 rounded-md border border-line bg-paper px-2 text-center text-sm font-bold" aria-label="Quantidade" />
            </div>
            <div className="flex flex-wrap gap-2">
              {atalhos.map((c) => (
                <button key={c} type="button" onClick={() => setN(c)} className="min-h-9 rounded-full border border-line px-3 py-1 text-xs font-semibold hover:border-brand/40">
                  {nf.format(c)}
                </button>
              ))}
              <button type="button" onClick={() => setN(max)} className="min-h-9 rounded-full border border-coin/50 bg-coin-soft px-3 py-1 text-xs font-semibold text-coin">
                Máximo ({nf.format(max)})
              </button>
            </div>
            <div className="rounded-xl border border-line bg-sunken/50 p-3 text-sm">
              <p className="flex items-center justify-between">
                <span className="text-ink-soft">Custo</span>
                <span className="inline-flex items-center gap-1 font-bold text-coin">
                  <Coins className="size-3.5" aria-hidden /> {nf.format(plano.custo)} AP
                </span>
              </p>
              <p className="mt-1 flex items-center justify-between">
                <span className="text-ink-soft">Sobra no saldo</span>
                <span className="font-semibold">{nf.format(saldo - plano.custo)} AP</span>
              </p>
            </div>
            <BotaoMarca quadrado className="w-full" onClick={() => onConfirmar(plano.lotes.map((p) => ({ tipo: p.tipo, albumId, precoVisto: { ap: p.custo } })))}>
              <Wand2 className="size-4" aria-hidden /> Sortear {nf.format(n)} figurinhas
            </BotaoMarca>
          </div>
        )}
      </div>
    </div>
  );
}

/** "De onde sortear?": todos os álbuns ou um anime específico. */
function EscolherAlbum({ albums, ativo, destaqueId, onEscolher, onFechar }: { albums: AlbumCard[]; ativo: string | null; destaqueId: string | null; onEscolher: (id: string | null) => void; onFechar: () => void }) {
  const col = useColecao();
  const [q, setQ] = useState("");
  const lista = albums.filter((a) => a.total > 0 && a.name.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div role="dialog" aria-modal="true" aria-label="De onde sortear?" className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" onClick={onFechar}>
      <div className="max-h-[80vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-surface p-5 text-ink" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">De onde sortear?</h2>
          <button type="button" onClick={onFechar} aria-label="Fechar" className="grid size-10 place-items-center rounded-full hover:bg-sunken">
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <p className="mt-1 text-sm text-ink-soft">Sorteie de todos os álbuns ou escolha um anime específico (mais caro, sem risco de sair de outro anime).</p>
        <label className="relative mt-3 block">
          <span className="sr-only">Buscar álbum</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar álbum…" className="h-10 w-full rounded-md border border-line bg-paper/60 pr-3 pl-9 text-sm" />
        </label>
        <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4">
          <button type="button" onClick={() => onEscolher(null)} className={`relative aspect-square overflow-hidden rounded-2xl border-2 transition ${ativo === null ? "border-brand shadow-glow" : "border-line hover:border-brand/40"}`}>
            <span className="absolute inset-0 grid place-items-center bg-gradient-brand">
              <Wand2 className="size-8" aria-hidden />
            </span>
            <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-1.5 text-left text-[11px] leading-tight font-bold text-white">Todos os álbuns</span>
            {ativo === null && <CheckCircle2 className="absolute top-1.5 right-1.5 size-4 text-white drop-shadow" aria-hidden />}
          </button>
          {lista.map((a) => {
            const pct = col.logado && a.total ? Math.round(((col.albuns[a.id] ?? 0) / a.total) * 100) : null;
            return (
              <button key={a.id} type="button" onClick={() => onEscolher(a.id)} className={`group relative aspect-square overflow-hidden rounded-2xl border-2 bg-sunken transition ${ativo === a.id ? "border-brand shadow-glow" : "border-line hover:border-brand/40"}`}>
                <Img src={a.coverUrl} name={a.name} className="absolute inset-0 size-full transition group-hover:scale-105 motion-reduce:transition-none" />
                <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
                {a.id === destaqueId && (
                  <span className="absolute top-1.5 left-1.5 inline-flex items-center gap-0.5 rounded bg-gradient-brand px-1.5 py-0.5 text-[11px] font-bold tracking-wider uppercase">
                    <Sparkles className="size-2.5" aria-hidden /> Promoção
                  </span>
                )}
                <span className="absolute inset-x-0 bottom-0 p-1.5 text-left">
                  <span className="line-clamp-1 block text-[11px] leading-tight font-bold text-white">{a.name}</span>
                  {pct !== null && <span className="block text-[11px] text-white/70">{pct}%</span>}
                </span>
                {ativo === a.id && <CheckCircle2 className="absolute top-1.5 right-1.5 size-4 text-white drop-shadow" aria-hidden />}
              </button>
            );
          })}
          {lista.length === 0 && <p className="col-span-full py-8 text-center text-sm text-ink-soft">Nenhum álbum encontrado.</p>}
        </div>
      </div>
    </div>
  );
}

/** Cartão de sorteio no formato do antigo: ícone (ou a capa do álbum), "Trocar", abas AP/Rubis (Especiais em AP sem o Premium)/Grátis, Pull x1 / x10 / Escolher, chances e Gold Pull. */
export function LojaPacotes({ chances: chancesPagina = null, albums = [], albumId: albumControlado, onAlbum }: { chances?: ChancesPagina; albums?: AlbumCard[]; albumId?: string | null; onAlbum?: (id: string | null) => void }) {
  const [albumLocal, setAlbumLocal] = useState<string | null>(null);
  // A página pode controlar o álbum do sorteio (o "Sortear deste álbum" do destaque da semana); sem isso, o cartão cuida sozinho.
  const albumId = albumControlado !== undefined ? albumControlado : albumLocal;
  const setAlbumId = onAlbum ?? setAlbumLocal;
  const { oferta, fase, carregar, setOferta } = usePacotes(albumId ?? undefined);
  const a = useAbrir(carregar, setOferta);
  const [chances, setChances] = useState(false);
  const [trocar, setTrocar] = useState(false);
  const [quantidade, setQuantidade] = useState(false);
  const [aba, setAba] = useState<"ap" | "rubis" | "gratis">("ap");
  const album = albumId ? albums.find((x) => x.id === albumId) ?? null : null;
  const moldura = "relative isolate w-full overflow-hidden rounded-3xl border-2 border-brand/40 bg-surface p-6 shadow-glow";
  const icone = album ? (
    <>
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-30 h-4/5" style={{ maskImage: "linear-gradient(to bottom, black 35%, transparent 95%)", WebkitMaskImage: "linear-gradient(to bottom, black 35%, transparent 95%)" }}>
        <Img src={album.coverUrl} name={album.name} className="size-full object-cover object-top opacity-80" />
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-20 bg-gradient-to-b from-brand/35 via-brand/10 to-transparent" />
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-transparent via-surface/60 to-surface" />
      <MiniPacote album={paraPacote(album)} largura={118} className="mx-auto mb-3 -rotate-3" />
    </>
  ) : (
    <div className={`mx-auto grid size-32 place-items-center rounded-3xl bg-gradient-brand shadow-glow ${a.ocupado ? "animate-spin motion-reduce:animate-none" : ""}`}>
      <Wand2 className="size-16" aria-hidden />
    </div>
  );
  const botaoTrocar = albums.length > 0 && fase === "pronto" && (
    <button type="button" onClick={() => setTrocar(true)} className="absolute top-4 right-4 inline-flex min-h-8 items-center gap-1 rounded-full border border-line bg-paper/70 px-2.5 py-1.5 text-[11px] font-bold tracking-wider uppercase backdrop-blur transition hover:border-brand/40 hover:text-brand">
      <Repeat className="size-3" aria-hidden /> Trocar
    </button>
  );
  const c = oferta?.chances ?? (chancesPagina ? { comum: chancesPagina.comum, raro: chancesPagina.raro, epico: chancesPagina.epico, lendario: chancesPagina.lendario, douradoPct: chancesPagina.dourado } : null);
  const rodape = c && (
    <>
      <div className="mt-4 grid grid-cols-4 gap-1 text-center text-[11px]">
        {RARITIES.map((r) => (
          <div key={r} className={`rounded-md py-1 ${RARITY_TEXTO[r]}`}>
            <p className="font-bold">{c[r]}%</p>
            <p className="text-[11px] tracking-wider uppercase">{RARITY_LABEL[r]}</p>
          </div>
        ))}
      </div>
      <div className="mt-2 rounded-md border border-coin/40 bg-coin-soft px-2 py-1.5 text-center">
        <p className="text-[11px] font-bold tracking-widest text-coin uppercase">Gold Pull · {String(c.douradoPct).replace(".", ",")}%</p>
        <p className="text-[11px] leading-tight text-ink-soft">Chance de todas as figurinhas do pull virem Lendárias</p>
      </div>
    </>
  );
  if (fase === "carregando" && !oferta) return <Esqueleto className="h-[34rem]" />;
  if (fase !== "pronto" || !oferta)
    return (
      <section id="sortear" aria-labelledby="loja-pacotes" className={`${moldura} scroll-mt-20`}>
        {icone}
        <h2 id="loja-pacotes" className="mt-4 text-center font-display text-lg font-bold">
          Sortear Figurinha
        </h2>
        <p className="text-center text-xs text-ink-soft">{fase === "erro" ? "Não deu para carregar os pacotes agora. Recarregue a página." : "Entre na sua conta para sortear. O primeiro pacote de 10 figurinhas é por nossa conta."}</p>
        {fase !== "erro" && (
          <Link to="/login" className={`${BOTAO_MARCA} mt-4 w-full`}>
            <Sparkles className="size-4" aria-hidden /> Entrar e sortear grátis
          </Link>
        )}
        {rodape}
      </section>
    );
  const { saldo } = oferta;
  const doAlbum = !!albumId;
  const sorteavel = !doAlbum || oferta.albumSorteavel !== false;
  const d = oferta.desconto;
  const pc = (t: TipoPacote) => oferta.ap[t as "ap1"];
  const [p1, p3] = doAlbum ? ([pc("album1"), pc("album3")] as const) : ([pc("ap1"), pc("ap10")] as const);
  const [t1, t3] = doAlbum ? (["album1", "album3"] as const) : (["ap1", "ap10"] as const);
  const [n1, n3] = doAlbum ? [1, 3] : [1, 10];
  const pacotes: Pacote[] = [{ tipo: t1, tam: n1, custo: p1 }, { tipo: t3, tam: n3, custo: p3 }];
  const max = maximo(saldo.ap, pacotes);
  const economia = Math.round((1 - p3 / (p1 * n3)) * 100);
  const pull = (t: "ap1" | "ap10" | "album1" | "album3") => a.abrir({ tipo: t, albumId, precoVisto: { ap: oferta.ap[t] } });
  const tab = (id: "ap" | "rubis" | "gratis", rotulo: string, Icone: typeof Coins, ponto = false) => (
    <button type="button" role="tab" aria-selected={aba === id} onClick={() => setAba(id)} className={`relative inline-flex min-h-8 items-center justify-center gap-1 rounded-md text-xs font-semibold ${aba === id ? "bg-paper text-ink shadow-card" : "text-ink-soft hover:text-ink"}`}>
      <Icone className="size-3" aria-hidden /> {rotulo}
      {ponto && <span className="absolute top-1 right-2 size-1.5 rounded-full bg-brand" aria-label="disponível" />}
    </button>
  );
  const livre = !a.ocupado && sorteavel;
  // Pacotes especiais: em Rubis com o Premium ligado; em AP com ele desligado (docs/plano-rubis-em-ap.md).
  const emAp = oferta.especiaisEmAp;
  type Especial = "rubi5_raro" | "rubi5_epico" | "rubi_album1";
  const precoEsp = (t: Especial) => (emAp ? (oferta.ap[t] ?? 0) : oferta.rubis[t]);
  const saldoEsp = emAp ? saldo.ap : saldo.rubis;
  const unidadeEsp = (n: number) => (emAp ? "AP" : n === 1 ? "Rubi" : "Rubis");
  const abrirEsp = (t: Especial) => a.abrir({ tipo: t, albumId: t === "rubi_album1" ? albumId : undefined, precoVisto: emAp ? { ap: precoEsp(t) } : { rubis: precoEsp(t) } });
  const casca = (ok: boolean) => (ok ? "border-brand/40 bg-surface hover:bg-brand/10" : "border-line bg-sunken text-ink-soft");
  return (
    <section id="sortear" aria-labelledby="loja-pacotes" className={`${moldura} scroll-mt-20`}>
      {icone}
      {botaoTrocar}
      {doAlbum ? (
        <>
          <h2 id="loja-pacotes" className="truncate px-6 text-center font-display text-lg font-bold drop-shadow">
            {album?.name ?? "Álbum"}
          </h2>
          <p className="text-center text-xs text-ink-soft">{album && col_texto(album)}</p>
          {!sorteavel && <p className="mx-auto mt-2 max-w-xs rounded-lg border border-warn/40 bg-warn-soft px-3 py-1.5 text-center text-[11px] text-warn">Este álbum não tem figurinhas no sorteio agora. Escolha outro em “Trocar”.</p>}
        </>
      ) : (
        <>
          <h2 id="loja-pacotes" className="mt-4 text-center font-display text-lg font-bold">
            Sortear Figurinha
          </h2>
          <p className="text-center text-xs text-ink-soft">Escolha sua moeda e sorteie</p>
        </>
      )}
      {a.erro && (
        <p role="alert" className="mt-3 rounded-xl border border-brand/40 bg-brand/10 px-3 py-2 text-[0.9rem]">
          {a.erro}
        </p>
      )}
      <div role="tablist" aria-label="Moeda" className="mt-5 grid h-10 w-full grid-cols-3 gap-1 rounded-lg bg-sunken p-1">
        {tab("ap", "AP", Coins)}
        {tab("rubis", emAp ? "Especiais" : "Rubis", emAp ? Sparkles : Gem)}
        {tab("gratis", "Grátis", Gift, oferta.gratis)}
      </div>
      {aba === "ap" && (
        <div className="mt-3 space-y-2">
          {d > 0 && (
            <p className="flex items-center justify-center gap-1 text-center text-[11px] font-bold tracking-wider text-coin uppercase">
              <Sparkles className="size-3" aria-hidden /> Destaque da semana · -{d}% no AP
            </p>
          )}
          <div className="grid grid-cols-3 gap-2">
            <button type="button" disabled={!livre || saldo.ap < p1} onClick={() => pull(t1)} className={`flex flex-col items-center gap-1 rounded-xl border-2 py-3 text-sm font-bold transition disabled:cursor-not-allowed ${casca(livre && saldo.ap >= p1)}`}>
              <span>{doAlbum ? "1x" : "Pull x1"}</span>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-coin">
                <Coins className="size-3" aria-hidden /> {doAlbum && d > 0 && <span className="mr-0.5 line-through opacity-50">{nf.format(oferta.base.album1)}</span>}
                {nf.format(p1)}
              </span>
            </button>
            <button type="button" disabled={!livre || saldo.ap < p3} onClick={() => pull(t3)} className={`relative flex flex-col items-center gap-1 rounded-xl py-3 text-sm font-bold transition disabled:cursor-not-allowed ${livre && saldo.ap >= p3 ? "bg-gradient-brand shadow-glow hover:opacity-90" : "bg-sunken text-ink-soft"}`}>
              {economia > 0 && <span className="absolute -top-2 -right-2 rounded bg-coin px-1.5 py-0.5 text-[11px] font-bold text-white uppercase dark:text-black">-{economia}%</span>}
              <span>{doAlbum ? "3x" : "Pull x10"}</span>
              <span className="inline-flex items-center gap-1 text-xs font-bold">
                <Coins className="size-3" aria-hidden /> {doAlbum && d > 0 && <span className="mr-0.5 line-through opacity-50">{nf.format(oferta.base.album3)}</span>}
                {nf.format(p3)}
              </span>
            </button>
            <button type="button" disabled={!livre || max === 0} onClick={() => setQuantidade(true)} className={`flex flex-col items-center gap-1 rounded-xl border-2 py-3 text-sm font-bold transition disabled:cursor-not-allowed ${livre && max > 0 ? "border-coin/60 bg-coin-soft text-coin hover:bg-coin/20" : "border-line bg-sunken text-ink-soft"}`}>
              <span>Escolher</span>
              <span className="text-[11px] font-semibold">{max > 0 ? `até ${nf.format(max)}` : "—"}</span>
            </button>
          </div>
          <p className="pt-1 text-center text-[11px] text-ink-soft">
            Saldo: <span className="font-bold text-coin">{nf.format(saldo.ap)} AP</span>
          </p>
          {saldo.ap < p3 && (
            <p className="text-center text-[11px] text-warn">
              Faltam {nf.format(p3 - saldo.ap)} AP para o pacote de {n3}.{" "}
              <Link to="/check-in" className="font-semibold underline">
                Ganhe no check-in
              </Link>
            </p>
          )}
        </div>
      )}
      {aba === "rubis" && (
        <div className="mt-3 space-y-2">
          {doAlbum ? (
            <button type="button" disabled={!livre || saldoEsp < precoEsp("rubi_album1")} onClick={() => abrirEsp("rubi_album1")} className={`flex w-full flex-col items-center gap-1 rounded-xl border-2 py-3 text-sm font-bold transition disabled:cursor-not-allowed ${livre && saldoEsp >= precoEsp("rubi_album1") ? (emAp ? "border-coin/60 bg-coin-soft text-coin hover:bg-coin/20" : "border-ruby/50 bg-ruby-soft text-ruby hover:bg-ruby/20") : "border-line bg-sunken text-ink-soft"}`}>
              <span>1x deste álbum</span>
              <span className="text-[11px] font-semibold opacity-80">Garantia: Raro ou melhor</span>
              <span className="inline-flex items-center gap-1 text-xs font-bold">
                {emAp ? <Coins className="size-3" aria-hidden /> : <Gem className="size-3" aria-hidden />} {nf.format(precoEsp("rubi_album1"))} {unidadeEsp(precoEsp("rubi_album1"))}
              </span>
            </button>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <CartaoPreco titulo="5 figurinhas" sub="1 rara garantida" preco={precoEsp("rubi5_raro")} moeda={emAp ? "ap" : "rubis"} saldo={saldoEsp} ocupado={a.ocupado} onClick={() => abrirEsp("rubi5_raro")} />
              <CartaoPreco titulo="5 figurinhas" sub="1 épica garantida" preco={precoEsp("rubi5_epico")} moeda={emAp ? "ap" : "rubis"} saldo={saldoEsp} ocupado={a.ocupado} onClick={() => abrirEsp("rubi5_epico")} />
            </div>
          )}
          <p className="pt-1 text-center text-[11px] text-ink-soft">
            Saldo: <span className={`font-bold ${emAp ? "text-coin" : "text-ruby"}`}>{nf.format(saldoEsp)} {emAp ? "AP" : "Rubis"}</span>
          </p>
        </div>
      )}
      {aba === "gratis" && (
        <div className="mt-3">
          {oferta.gratis ? (
            <div className="flex flex-col items-center gap-2 rounded-2xl bg-brand-soft p-4 text-center">
              <Gift className="size-6 text-brand dark:text-glow" aria-hidden />
              <p className="font-semibold">Seu primeiro pacote é por nossa conta: 10 figurinhas.</p>
              <BotaoMarca carregando={a.ocupado} onClick={() => a.abrir({ tipo: "gratis", precoVisto: {} })} className="w-full">
                Abrir grátis
              </BotaoMarca>
            </div>
          ) : (
            <div className="space-y-2 rounded-xl border border-dashed border-line bg-sunken/40 p-4 text-center">
              <Gift className="mx-auto size-6 text-ink-soft" aria-hidden />
              <p className="text-xs font-semibold">Pacote grátis já aberto</p>
              <p className="text-[11px] leading-relaxed text-ink-soft">O primeiro pacote de 10 é por nossa conta. Para sortear mais, ganhe AP no check-in e nas missões.</p>
            </div>
          )}
        </div>
      )}
      {rodape}
      <button type="button" onClick={() => setChances(true)} className="mt-2 w-full py-1.5 text-center text-[0.8rem] font-semibold text-link hover:underline">
        Como funcionam as chances
      </button>
      {a.ocupado && n3 > 0 && <p className="mt-2 animate-pulse text-center text-xs font-semibold text-brand motion-reduce:animate-none dark:text-glow">Sorteando…</p>}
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
            setAba("ap");
            setTrocar(false);
          }}
        />,
        )}
      {quantidade &&
        noBody(
        <EscolherQuantidade
          saldo={saldo.ap}
          pacotes={pacotes}
          albumId={albumId ?? undefined}
          onFechar={() => setQuantidade(false)}
          onConfirmar={(lotes) => {
            setQuantidade(false);
            void a.abrirVarios(lotes);
          }}
        />,
        )}
      {a.resultado && <RevelacaoPacote r={a.resultado} album={albumDoPacote(a.resultado, album)} onFechar={a.fechar} onOutro={a.outro} />}
    </section>
  );
}

const RARITY_TEXTO: Record<Rarity, string> = { comum: "text-ink-soft", raro: "text-[#0b7a58] dark:text-[#63e6be]", epico: "text-[#6d4fd6] dark:text-[#b197fc]", lendario: "text-coin" };

/** "12/50 coletadas · 24%" do álbum escolhido (só no navegador de quem está logado). */
function col_texto(album: AlbumCard) {
  return `${album.total} figurinhas`;
}

/** Na página do álbum: "Sortear deste álbum" (1 ou 3 com AP, 1 rara+ com Rubi, ou com AP sem o Premium), com o desconto do destaque riscado. */
export function BarraAlbum({ album }: { album: AlbumDaLoja }) {
  const albumId = album.id;
  const { oferta, fase, carregar, setOferta } = usePacotes(albumId);
  const a = useAbrir(carregar, setOferta);
  if (fase !== "pronto" || !oferta) return null;
  const base = oferta.base;
  const d = oferta.desconto;
  const sorteavel = oferta.albumSorteavel !== false;
  const pill = "inline-flex h-11 items-center gap-1.5 rounded-full border border-line bg-surface px-4 font-semibold hover:border-brand/50 disabled:cursor-not-allowed disabled:opacity-50";
  return (
    <section aria-label="Sortear deste álbum" className="flex items-center gap-4 rounded-xl border border-line bg-surface p-4">
      <MiniPacote album={paraPacote(album)} largura={84} className="-rotate-3" />
      <div className="min-w-0 flex-1">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-bold">Sortear deste álbum</h2>
        <p className="text-[0.85rem] font-bold tabular-nums text-warn">
          <Coins className="mr-1 inline size-4" aria-hidden />
          {nf.format(oferta.saldo.ap)}
        </p>
      </div>
      {!sorteavel ? (
        <p className="mt-2 text-[0.9rem] text-ink-soft">Este álbum não tem figurinhas no sorteio agora.</p>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          {(["album1", "album3"] as const).map((t) => (
            <button key={t} type="button" disabled={a.ocupado || oferta.saldo.ap < oferta.ap[t]} onClick={() => a.abrir({ tipo: t, albumId, precoVisto: { ap: oferta.ap[t] } })} className={pill}>
              {t === "album1" ? "1" : "3"} ·{" "}
              {d > 0 && <span className="text-[0.8rem] text-ink-soft line-through">{nf.format(base[t])}</span>}
              <span className={d > 0 ? "text-brand dark:text-glow" : ""}>{nf.format(oferta.ap[t])} AP</span>
            </button>
          ))}
          {oferta.especiaisEmAp ? (
            <button type="button" disabled={a.ocupado || oferta.saldo.ap < (oferta.ap.rubi_album1 ?? 0)} onClick={() => a.abrir({ tipo: "rubi_album1", albumId, precoVisto: { ap: oferta.ap.rubi_album1 } })} className={pill}>
              1 rara+ · {nf.format(oferta.ap.rubi_album1 ?? 0)} AP
            </button>
          ) : (
            <button type="button" disabled={a.ocupado || oferta.saldo.rubis < oferta.rubis.rubi_album1} onClick={() => a.abrir({ tipo: "rubi_album1", albumId, precoVisto: { rubis: oferta.rubis.rubi_album1 } })} className={pill}>
              1 rara+ · {oferta.rubis.rubi_album1} {oferta.rubis.rubi_album1 === 1 ? "Rubi" : "Rubis"}
            </button>
          )}
        </div>
      )}
      {a.erro && (
        <p role="alert" className="mt-2 text-[0.9rem] text-brand dark:text-glow">
          {a.erro}
        </p>
      )}
      </div>
      {a.resultado && <RevelacaoPacote r={a.resultado} album={albumDoPacote(a.resultado, album)} onFechar={a.fechar} onOutro={a.outro} />}
    </section>
  );
}
