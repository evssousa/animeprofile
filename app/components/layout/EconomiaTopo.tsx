// Chips da economia no topo de quem está logado: sequência de check-in (todas as telas; é a porta do check-in, com a bolinha quando há resgate
// pendente), AP Coins e Rubis (só no computador, como no site antigo). Os números vêm de /api/eu.
import { Link } from "react-router";
import { Coins, Flame, Gem } from "lucide-react";
import { apVisivel, destinoAp } from "~/lib/economia/visibilidade";
import { useSistemas, useViewer } from "./UserMenu";

const nf = new Intl.NumberFormat("pt-BR");
const chip = "h-8 items-center gap-1.5 rounded-full border border-line bg-sunken px-2.5 text-[0.8rem] font-bold whitespace-nowrap tabular-nums hover:bg-surface";

export function EconomiaTopo() {
  const v = useViewer();
  const sistema = useSistemas();
  const e = v.fase === "pronto" ? v.economia : undefined;
  if (!e) return null;
  // AP Coins aparecem com Check-in, Figurinhas ou Loja (onde se ganha e se gasta); Rubis com o Premium; a sequência com o Check-in.
  const visivel = (id: Parameters<typeof sistema>[0]) => sistema(id).visivel;
  const [vCheckin, vCoins, vRubis] = [visivel("checkin"), apVisivel(visivel), visivel("premium")];
  if (!vCheckin && !vCoins && !vRubis) return null;
  const fogo = nf.format(e.sequencia);
  const pendente = e.checkinDisponivel;
  return (
    <>
      {vCheckin && (
        <Link
          to="/check-in"
          className={`${chip} relative hidden logado:inline-flex! text-ink-soft`}
          title={pendente ? "Check-in do dia disponível" : `Sequência de check-in: ${fogo} ${e.sequencia === 1 ? "dia" : "dias"}`}
          aria-label={`Check-in: sequência de ${fogo} ${e.sequencia === 1 ? "dia" : "dias"}${pendente ? ", resgate do dia disponível" : ""}`}
        >
          <Flame className="size-4 text-orange-400" aria-hidden />
          {fogo}
          {pendente && <span aria-hidden className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-brand ring-2 ring-paper" />}
        </Link>
      )}
      {(vCoins || vRubis) && (
        <div className="hidden items-center gap-1.5 xl:logado:flex!" aria-label="Seus saldos">
          {vCoins && <Link to={destinoAp(visivel)} className={`${chip} inline-flex text-coin dark:text-amber-300`} title={`${nf.format(e.apCoins)} AP Coins`} aria-label={`${nf.format(e.apCoins)} AP Coins`}>
            <Coins className="size-4" aria-hidden />
            {nf.format(e.apCoins)}
          </Link>}
          {vRubis && <Link to="/premium" className={`${chip} inline-flex text-glow`} title={`${nf.format(e.rubis)} Rubis`} aria-label={`${nf.format(e.rubis)} Rubis`}>
            <Gem className="size-4" aria-hidden />
            {nf.format(e.rubis)}
          </Link>}
        </div>
      )}
    </>
  );
}
