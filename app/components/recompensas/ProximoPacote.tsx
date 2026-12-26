// "Próximo pacote": o pacotinho ganha cor conforme os AP juntam. Liga o check-in e as missões às figurinhas.
import type { CSSProperties } from "react";
import { Link } from "react-router";
import { ChevronRight } from "lucide-react";
import { CARTAO } from "~/components/base";
import { useSistemas } from "~/components/layout/UserMenu";
import { MiniPacote } from "~/components/pacotes/PelePacote";
import { PACOTES, proximoTipo } from "~/lib/economia/pacotes";

const nf = new Intl.NumberFormat("pt-BR");

export type MetaPacote = { ap: number; alvo: number; gratis: boolean; /** Pacote do dia ainda fechado. */ diario?: boolean };

/** `lateral`: em pé e maior no computador (coluna ao lado das missões). */
export function ProximoPacote({ ap, alvo, gratis, diario = false, lateral = false }: MetaPacote & { lateral?: boolean }) {
  if (!useSistemas()("figurinhas").visivel) return null;
  const livre = gratis || diario;
  const pronto = livre || ap >= alvo;
  const pct = pronto ? 100 : Math.max(0, Math.min(100, (ap / alvo) * 100));
  const tipo = proximoTipo({ gratis, diario });
  return (
    <section aria-label="Próximo pacote de figurinhas" className={`${CARTAO} flex items-center gap-4 rounded-3xl p-4 sm:gap-5 sm:p-5 ${lateral ? "lg:flex-col lg:text-center" : ""}`} style={{ "--c": `${pct}%` } as CSSProperties}>
      <span className={`relative block shrink-0 -rotate-5 ${lateral ? "lg:[zoom:1.6]" : ""}`} aria-hidden>
        {!pronto && <MiniPacote tipo={tipo} largura={84} className="brightness-40 grayscale" />}
        <span className={pronto ? "block" : "pacote-enche absolute inset-0"}>
          <MiniPacote tipo={tipo} largura={84} className={pronto ? "" : "filter-none!"} />
        </span>
      </span>
      <div className={`min-w-0 flex-1 ${lateral ? "lg:w-full" : ""}`}>
        <p className="text-[13px] font-semibold text-ink-soft">{gratis ? `${PACOTES.gratis.quantas} figurinhas para começar` : diario ? `${PACOTES.diario.quantas} figurinhas, todo dia` : `Próximo: pacote ${PACOTES[tipo].nome}`}</p>
        <h2 className="font-display text-xl leading-tight font-bold">{gratis ? "Seu primeiro pacote é grátis" : diario ? "O pacote de hoje é grátis" : pronto ? "Já dá para abrir!" : `Faltam ${nf.format(alvo - ap)} AP`}</h2>
        {!livre && (
          <>
            <div role="progressbar" aria-label="AP Coins para o próximo pacote" aria-valuemin={0} aria-valuemax={alvo} aria-valuenow={Math.min(ap, alvo)} className="mt-2.5 mb-2 h-3 overflow-hidden rounded-full bg-sunken">
              <div className="h-full w-(--c) rounded-full bg-linear-to-r from-[#ff8f2e] to-[#ffcf5c] transition-[width] duration-1000 motion-reduce:transition-none" />
            </div>
            <p className="text-sm text-ink-soft tabular-nums">
              {nf.format(ap)} de {nf.format(alvo)} AP
            </p>
          </>
        )}
        <Link to="/figurinhas" className="mt-1 inline-flex min-h-8 items-center gap-1 text-sm font-semibold text-link hover:underline">
          {pronto ? "Abrir pacote" : "Ver pacotes"} <ChevronRight className="size-4" aria-hidden />
        </Link>
      </div>
    </section>
  );
}
