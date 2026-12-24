// Cartão de um quarto (vitrine, hub, perfil): a foto sobre o fundo do palco, o rosto do dono, nome e curtidas.
// docs/plano-quarto-otaku-social.md.
import { Link } from "react-router";
import { Crown, Heart, Sofa } from "lucide-react";
import { CEU } from "~/components/mundo/Palco";
import type { CartaoQuarto as Cartao } from "~/server/mundo/social.server";
import { Rosto } from "./apoio";

export function CartaoQuarto({ q, posicao }: { q: Cartao; posicao?: number }) {
  return (
    <li>
      <Link
        to={`/u/${q.username}/quarto`}
        className="group block overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-glow motion-reduce:hover:translate-y-0"
      >
        <div className="relative aspect-[4/3] overflow-hidden" style={{ background: CEU }}>
          {q.fotoUrl ? (
            <img src={q.fotoUrl} alt={`Quarto de ${q.nome}`} loading="lazy" className="size-full object-contain transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none" />
          ) : (
            <div className="grid size-full place-items-center text-white/40">
              <Sofa className="size-10" aria-hidden />
            </div>
          )}
          <div className="absolute top-2 left-2 flex gap-1.5">
            {posicao !== undefined && posicao < 3 && (
              <span className="inline-flex items-center gap-1 rounded-md bg-coin px-2 py-0.5 text-[11px] font-bold text-white dark:text-black">
                <Crown className="size-3" aria-hidden /> #{posicao + 1}
              </span>
            )}
            {q.destaque && <span className="rounded-md bg-gradient-brand px-2 py-0.5 text-[11px] font-bold tracking-wider text-white uppercase">Escolha da equipe</span>}
          </div>
          <span className="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[0.72rem] font-bold text-white backdrop-blur">
            <Heart className="size-3.5 fill-current text-[#ff5c8a]" aria-hidden /> {q.curtidas}
          </span>
        </div>
        <div className="flex items-center gap-2.5 px-3 py-2.5">
          <Rosto url={q.retrato} nome={q.nome} tamanho="size-9" className="-mt-7" />
          <div className="min-w-0">
            <p className="truncate text-[0.9rem] font-bold">{q.nome}</p>
            <p className="truncate text-[0.72rem] text-ink-soft">
              @{q.username} · {q.pecas} peças
            </p>
          </div>
        </div>
      </Link>
    </li>
  );
}
