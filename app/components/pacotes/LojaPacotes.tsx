// Loja de pacotes em /figurinhas (só no navegador de quem está logado) e a barra de pacotes na página do álbum.
import { useState } from "react";
import { Link } from "react-router";
import { Coins, Gem, Gift, Loader2 } from "lucide-react";
import { abrirPacoteApi, usePacotes, type Oferta } from "~/lib/use-pacotes";
import type { ResultadoPacote, TipoPacote } from "~/server/stickers/pacotes.server";
import { ChancesDialog } from "./ChancesDialog";
import { RevelacaoPacote } from "./RevelacaoPacote";

const nf = new Intl.NumberFormat("pt-BR");

type Escolha = { tipo: TipoPacote; albumId?: string | null; precoVisto: { ap?: number; rubis?: number } };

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
    if (r.ok) {
      setResultado(r);
      setOferta(r.oferta);
    } else {
      setErro(r.erro);
      if (r.codigo === "preco_mudou") recarregar();
    }
  }
  const fechar = () => setResultado(null);
  return { ocupado, erro, resultado, fechar, abrir, outro: ultima ? () => { setResultado(null); void abrir(ultima); } : undefined };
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

export function LojaPacotes() {
  const { oferta, fase, carregar, setOferta } = usePacotes();
  const a = useAbrir(carregar, setOferta);
  const [chances, setChances] = useState(false);
  if (fase === "carregando")
    return (
      <div className="grid grid-cols-2 gap-3" aria-hidden>
        <div className="h-24 animate-pulse rounded-2xl bg-sunken" />
        <div className="h-24 animate-pulse rounded-2xl bg-sunken" />
      </div>
    );
  if (fase !== "pronto" || !oferta) return null;
  const { saldo } = oferta;
  return (
    <section aria-labelledby="loja-pacotes" className="rounded-[20px] border border-line bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="loja-pacotes" className="text-[1.15rem] font-bold">
          Abrir pacotes
        </h2>
        <p className="flex gap-2 text-[0.85rem] font-bold tabular-nums">
          <span className="inline-flex items-center gap-1 rounded-full bg-warn-soft px-2.5 py-1 text-warn">
            <Coins className="size-4" aria-hidden /> {nf.format(saldo.ap)}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-sunken px-2.5 py-1">
            <Gem className="size-4" aria-hidden /> {nf.format(saldo.rubis)}
          </span>
        </p>
      </div>
      {a.erro && (
        <p role="alert" className="mt-3 rounded-xl border border-brand/40 bg-brand/10 px-3 py-2 text-[0.9rem]">
          {a.erro}
        </p>
      )}
      {oferta.gratis ? (
        <div className="mt-3 flex flex-wrap items-center gap-3 rounded-2xl bg-brand-soft p-4">
          <Gift className="size-6 text-brand dark:text-glow" aria-hidden />
          <p className="min-w-0 flex-1 font-semibold">Seu primeiro pacote é por nossa conta: 10 figurinhas.</p>
          <button type="button" disabled={a.ocupado} onClick={() => a.abrir({ tipo: "gratis", precoVisto: {} })} className="inline-flex h-11 items-center gap-2 rounded-full bg-brand px-5 font-bold text-brand-ink disabled:opacity-70">
            {a.ocupado && <Loader2 className="size-4 animate-spin" aria-hidden />} Abrir grátis
          </button>
        </div>
      ) : (
        <div className="mt-3 grid grid-cols-2 gap-3">
          <CartaoPreco titulo="1 figurinha" preco={oferta.ap.ap1} moeda="ap" saldo={saldo.ap} ocupado={a.ocupado} onClick={() => a.abrir({ tipo: "ap1", precoVisto: { ap: oferta.ap.ap1 } })} />
          <CartaoPreco titulo="Pacote de 10" preco={oferta.ap.ap10} moeda="ap" saldo={saldo.ap} etiqueta={oferta.ap.ap1 * 10 > oferta.ap.ap10 ? `economize ${nf.format(oferta.ap.ap1 * 10 - oferta.ap.ap10)}` : undefined} ocupado={a.ocupado} onClick={() => a.abrir({ tipo: "ap10", precoVisto: { ap: oferta.ap.ap10 } })} />
        </div>
      )}
      {oferta.destaque && (
        <Link to={`/figurinhas/${oferta.destaque.slug}`} className="mt-3 flex items-center gap-3 rounded-xl bg-sunken p-2.5 hover:bg-line">
          {oferta.destaque.capa && <img src={oferta.destaque.capa} alt="" className="h-[53px] w-10 rounded-md object-cover" />}
          <span className="min-w-0 flex-1 text-[0.9rem]">
            Destaque da semana: <b>{oferta.destaque.nome}</b>
          </span>
          <span className="rounded-full bg-brand px-2.5 py-1 text-[0.8rem] font-bold text-brand-ink">−{oferta.destaque.desconto}%</span>
        </Link>
      )}
      <details className="mt-3">
        <summary className="cursor-pointer text-[0.9rem] font-semibold">Com Rubis</summary>
        <div className="mt-2 grid grid-cols-2 gap-3">
          <CartaoPreco titulo="5 figurinhas" sub="1 rara garantida" preco={oferta.rubis.rubi5_raro} moeda="rubis" saldo={saldo.rubis} ocupado={a.ocupado} onClick={() => a.abrir({ tipo: "rubi5_raro", precoVisto: { rubis: oferta.rubis.rubi5_raro } })} />
          <CartaoPreco titulo="5 figurinhas" sub="1 épica garantida" preco={oferta.rubis.rubi5_epico} moeda="rubis" saldo={saldo.rubis} ocupado={a.ocupado} onClick={() => a.abrir({ tipo: "rubi5_epico", precoVisto: { rubis: oferta.rubis.rubi5_epico } })} />
        </div>
      </details>
      <button type="button" onClick={() => setChances(true)} className="mt-3 text-[0.85rem] font-semibold text-link hover:underline">
        Chances
      </button>
      {chances && <ChancesDialog oferta={oferta} onClose={() => setChances(false)} />}
      {a.resultado && <RevelacaoPacote r={a.resultado} onFechar={a.fechar} onOutro={a.outro} />}
    </section>
  );
}

/** Na página do álbum: "Sortear deste álbum" (1 ou 3 com AP, 1 rara+ com Rubi), com o desconto do destaque riscado. */
export function BarraAlbum({ albumId }: { albumId: string }) {
  const { oferta, fase, carregar, setOferta } = usePacotes(albumId);
  const a = useAbrir(carregar, setOferta);
  if (fase !== "pronto" || !oferta) return null;
  const base = oferta.base;
  const d = oferta.desconto;
  const sorteavel = oferta.albumSorteavel !== false;
  const pill = "inline-flex h-11 items-center gap-1.5 rounded-full border border-line bg-surface px-4 font-semibold hover:border-brand/50 disabled:cursor-not-allowed disabled:opacity-50";
  return (
    <section aria-label="Sortear deste álbum" className="rounded-xl border border-line bg-surface p-4">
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
          <button type="button" disabled={a.ocupado || oferta.saldo.rubis < oferta.rubis.rubi_album1} onClick={() => a.abrir({ tipo: "rubi_album1", albumId, precoVisto: { rubis: oferta.rubis.rubi_album1 } })} className={pill}>
            1 rara+ · {oferta.rubis.rubi_album1} {oferta.rubis.rubi_album1 === 1 ? "Rubi" : "Rubis"}
          </button>
        </div>
      )}
      {a.erro && (
        <p role="alert" className="mt-2 text-[0.9rem] text-brand">
          {a.erro}
        </p>
      )}
      {a.resultado && <RevelacaoPacote r={a.resultado} onFechar={a.fechar} onOutro={a.outro} />}
    </section>
  );
}
