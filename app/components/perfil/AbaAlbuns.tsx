// Aba "Álbuns" do perfil: o resumo da coleção (total, álbuns completos e quantas de cada raridade) e um cartão por álbum, na cor do pacote
// dele, com as três figurinhas mais raras que a pessoa tem ali, em leque.
import { Link } from "react-router";
import { Album, Crown, Sparkles } from "lucide-react";
import { Carta } from "~/components/Carta";
import { temaDoAlbum } from "~/components/pacotes/temas";
import { RARITIES, albumPath, type Rarity } from "~/lib/stickers";
import type { PerfilPublico } from "~/server/perfil/perfil.server";
import { Cartao } from "./SecoesPerfil";

type Figurinhas = PerfilPublico["figurinhas"];
const fmt = new Intl.NumberFormat("pt-BR");
const pct = (tem: number, total: number) => (total ? Math.min(100, Math.floor((tem / total) * 100)) : 0);
const NOMES: Record<Rarity, string> = { comum: "Comuns", raro: "Raras", epico: "Épicas", lendario: "Lendárias" };
const PONTO: Record<Rarity, string> = { comum: "bg-[#9aa3ad]", raro: "bg-[#2fb68f] dark:bg-[#63e6be]", epico: "bg-[#8e6cf0] dark:bg-[#b197fc]", lendario: "bg-[#f2c14e]" };

function Resumo({ f, dono }: { f: Figurinhas; dono: boolean }) {
  const completos = f.albuns.filter((a) => a.total > 0 && a.tem >= a.total).length;
  const p = pct(f.total, f.catalogo);
  return (
    <Cartao
      id="colecao"
      titulo="Coleção"
      icone={Album}
      extra={dono ? <Link to="/figurinhas" className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-gradient-brand px-4 text-[0.85rem] font-bold whitespace-nowrap shadow-glow"><Sparkles className="size-4" aria-hidden /> Abrir pacotes</Link> : null}
    >
      <div className="flex items-end justify-between gap-3">
        <p>
          <b className="font-display text-3xl tabular-nums">{fmt.format(f.total)}</b> <span className="text-[0.9rem] text-ink-soft">de {fmt.format(f.catalogo)} figurinhas</span>
        </p>
        <span className="pb-1 font-bold text-brand tabular-nums dark:text-glow">{p}%</span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-sunken" role="progressbar" aria-label="Coleção completa" aria-valuemin={0} aria-valuemax={100} aria-valuenow={p}>
        <div className="h-full rounded-full bg-gradient-brand" style={{ width: `${p}%` }} />
      </div>
      {completos > 0 && (
        <p className="mt-3 inline-flex items-center gap-1.5 text-[0.9rem] font-semibold">
          <Crown className="size-4 text-coin" aria-hidden /> {completos} {completos === 1 ? "álbum completo" : "álbuns completos"}
        </p>
      )}
      <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[...RARITIES].reverse().map((r) => (
          <li key={r} className="rounded-xl border border-line bg-paper/60 px-3 py-2.5">
            <span className="flex items-center gap-1.5 text-[0.8rem] text-ink-soft">
              <span className={`size-2 rounded-full ${PONTO[r]}`} aria-hidden /> {NOMES[r]}
            </span>
            <span className="mt-0.5 block font-bold tabular-nums">
              {f.raridades[r].tem} <span className="text-[0.8rem] font-normal text-ink-soft">de {f.raridades[r].total}</span>
            </span>
          </li>
        ))}
      </ul>
    </Cartao>
  );
}

/** Do fundo para a frente: esquerda, direita e, no meio, a mais rara. */
const LEQUE = ["left-[9%] -rotate-12 translate-y-[9%] group-hover:-translate-x-2", "right-[9%] rotate-12 translate-y-[9%] group-hover:translate-x-2", "left-[29%] group-hover:-translate-y-1.5"];

function CartaoAlbum({ a }: { a: Figurinhas["albuns"][number] }) {
  const tema = temaDoAlbum(a.slug);
  const completo = a.total > 0 && a.tem >= a.total;
  const [frente, ...lados] = a.raras;
  const leque = [lados[0], lados[1], frente];
  return (
    <Link to={albumPath(a.slug)} className="group relative block overflow-hidden rounded-2xl text-white shadow-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand" style={{ background: `radial-gradient(120% 80% at 50% 20%, ${tema.cores[0]}, ${tema.cores[1]} 55%, ${tema.cores[2]})` }}>
      <span className="relative block aspect-[4/3.4] overflow-hidden" aria-hidden>
        <svg viewBox="-12 -12 24 24" className="absolute -top-[12%] -right-[12%] w-[70%] opacity-15" style={{ color: tema.tinta }}>
          {tema.simbolo}
        </svg>
        {leque.map((c, i) => c && (
          <span key={i} className={`absolute top-[12%] block w-[42%] transition-transform duration-300 motion-reduce:transition-none ${LEQUE[i]}`}>
            <Carta raridade={c.raridade} nome={c.nome} src={c.thumb} />
          </span>
        ))}
      </span>
      <span className="relative block bg-black/45 px-3 pt-2.5 pb-3">
        <span className="flex items-center justify-between gap-2">
          <span className="truncate font-display text-[0.95rem] font-bold">{a.nome}</span>
          {completo && <Crown className="size-4 shrink-0 text-[#ffd45e]" role="img" aria-label="Álbum completo" />}
        </span>
        <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-white/20">
          <span className={`block h-full rounded-full ${completo ? "bg-[#ffd45e]" : "bg-white"}`} style={{ width: `${pct(a.tem, a.total)}%` }} />
        </span>
        <span className="mt-1.5 flex justify-between gap-2 text-[0.75rem] whitespace-nowrap text-white/85 tabular-nums">
          <span>{Math.min(a.tem, a.total)}/{a.total}</span>
          <span>{completo ? "Completo" : `Falta${a.total - a.tem === 1 ? "" : "m"} ${a.total - a.tem}`}</span>
        </span>
      </span>
    </Link>
  );
}

export function AbaAlbuns({ figurinhas: f, dono = false }: { figurinhas: Figurinhas; dono?: boolean }) {
  if (f.total === 0)
    return (
      <Cartao id="colecao" titulo="Álbuns" icone={Album}>
        <p className="text-ink-soft">Ainda sem figurinhas por aqui.</p>
        {dono && <Link to="/figurinhas" className="mt-3 inline-flex h-11 items-center rounded-full bg-gradient-brand px-5 text-[0.9rem] font-bold shadow-glow">Abrir meu primeiro pacote</Link>}
      </Cartao>
    );
  return (
    <>
      <Resumo f={f} dono={dono} />
      <section aria-labelledby="albuns-t">
        <h3 id="albuns-t" className="mb-3 text-[1.1rem] font-bold">
          Álbuns <span className="text-[0.85rem] font-normal text-ink-soft tabular-nums">{f.albuns.length}</span>
        </h3>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
          {f.albuns.map((a) => (
            <li key={a.slug}>
              <CartaoAlbum a={a} />
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
