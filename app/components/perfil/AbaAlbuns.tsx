// Aba "Álbuns" do perfil: o resumo da coleção (total e quantas de cada raridade) e um cartão por álbum, na cor do pacote dele, com as três
// figurinhas mais raras que a pessoa tem ali, em leque.
import { Link } from "react-router";
import { Crown, PackageOpen } from "lucide-react";
import { CARTAO } from "~/components/base";
import { Carta, SIMBOLO } from "~/components/Carta";
import { temaDoAlbum } from "~/components/pacotes/temas";
import { RARITIES, albumPath, type Rarity } from "~/lib/stickers";
import type { PerfilPublico } from "~/server/perfil/perfil.server";
import { PrimeiroPacote } from "./SecoesPerfil";

type Figurinhas = PerfilPublico["figurinhas"];
const fmt = new Intl.NumberFormat("pt-BR");
const pct = (tem: number, total: number) => (total ? Math.min(100, Math.floor((tem / total) * 100)) : 0);
const NOMES: Record<Rarity, [string, string]> = { comum: ["Comum", "Comuns"], raro: ["Rara", "Raras"], epico: ["Épica", "Épicas"], lendario: ["Lendária", "Lendárias"] };
const COR: Record<Rarity, string> = { comum: "text-[#8b949e]", raro: "text-[#2fb68f]", epico: "text-[#8e6cf0]", lendario: "text-[#e0a01a]" };

function Resumo({ f, dono }: { f: Figurinhas; dono: boolean }) {
  const p = pct(f.total, f.catalogo);
  return (
    <section id="colecao" aria-label="Coleção" className={`${CARTAO} grid grid-cols-1 gap-4 !rounded-3xl p-5 lg:items-center lg:gap-11 lg:px-7 lg:py-6 ${dono ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)_auto]" : "lg:grid-cols-2"}`}>
      <div>
        <p className="text-ink-soft"><b className="font-display text-[2.4rem] leading-none font-bold text-ink tabular-nums lg:text-5xl">{fmt.format(f.total)}</b> de {fmt.format(f.catalogo)} figurinhas</p>
        <div className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-sunken" role="progressbar" aria-label="Coleção completa" aria-valuemin={0} aria-valuemax={100} aria-valuenow={p}>
          <div className="h-full rounded-full bg-linear-to-r from-[#ff8f2e] to-[#ffcf5c]" style={{ width: `${Math.max(p, 2)}%` }} />
        </div>
      </div>
      <ul className="grid grid-cols-4 gap-2 text-center">
        {[...RARITIES].reverse().map((r) => (
          <li key={r} title={`${f.raridades[r].tem} de ${f.raridades[r].total}`}>
            <svg viewBox="0 0 24 24" className={`mx-auto mb-1 size-5 ${COR[r]}`} fill="currentColor" fillRule="evenodd" aria-hidden><path d={SIMBOLO[r]} /></svg>
            <b className="block font-display text-[1.2rem] leading-tight font-bold tabular-nums">{fmt.format(f.raridades[r].tem)}</b>
            <span className="block text-xs text-ink-soft">{NOMES[r][f.raridades[r].tem === 1 ? 0 : 1]}</span>
          </li>
        ))}
      </ul>
      {dono && <Link to="/figurinhas" className="inline-flex h-[46px] items-center justify-center gap-2 rounded-full bg-gradient-brand px-5 font-semibold whitespace-nowrap hover:opacity-90"><PackageOpen className="size-[18px]" aria-hidden /> Abrir pacotes</Link>}
    </section>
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
    <Link to={albumPath(a.slug)} className="group relative block overflow-hidden rounded-[22px] text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand" style={{ background: `radial-gradient(120% 80% at 50% 20%, ${tema.cores[0]}, ${tema.cores[1]} 55%, ${tema.cores[2]})` }}>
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
  if (f.total === 0) return dono ? <PrimeiroPacote /> : <p className="py-6 text-ink-soft">Ainda sem figurinhas por aqui.</p>;
  return (
    <div className="flex flex-col gap-6 lg:gap-7.5">
      <Resumo f={f} dono={dono} />
      <ul aria-label="Álbuns" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-4.5">
        {f.albuns.map((a) => (
          <li key={a.slug}>
            <CartaoAlbum a={a} />
          </li>
        ))}
      </ul>
    </div>
  );
}
