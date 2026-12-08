// Chips da economia no topo de quem está logado (só no computador, como no site antigo): sequência de check-in, AP Coins e Rubis.
// No celular o topo fica só com Check-in, Mensagens e Notificações. Os números vêm de /api/eu.
import { Link } from "react-router";
import { Coins, Flame, Gem } from "lucide-react";
import { apVisivel, destinoAp } from "~/lib/economia/visibilidade";
import { useSistemas, useViewer } from "./UserMenu";

const nf = new Intl.NumberFormat("pt-BR");
const chip = "inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-sunken px-2.5 text-[0.8rem] font-bold whitespace-nowrap tabular-nums hover:bg-surface";

export function EconomiaTopo() {
  const v = useViewer();
  const sistema = useSistemas();
  const e = v.fase === "pronto" ? v.economia : undefined;
  if (!e) return null;
  // AP Coins aparecem com Check-in, Figurinhas ou Loja (onde se ganha e se gasta); Rubis com o Premium; a sequência com o Check-in.
  const visivel = (id: Parameters<typeof sistema>[0]) => sistema(id).visivel;
  const [vCheckin, vCoins, vRubis] = [visivel("checkin"), apVisivel(visivel), visivel("premium")];
  if (!vCheckin && !vCoins && !vRubis) return null;
  return (
    <div className="hidden items-center gap-1.5 xl:logado:flex!" aria-label="Seus números">
      {vCheckin && <Link to="/check-in" className={`${chip} text-ink-soft`} title={`Sequência de check-in: ${nf.format(e.sequencia)} ${e.sequencia === 1 ? "dia" : "dias"}`} aria-label={`Sequência de check-in: ${nf.format(e.sequencia)} dias`}>
        <Flame className="size-4 text-orange-400" aria-hidden />
        {nf.format(e.sequencia)}
      </Link>}
      {vCoins && <Link to={destinoAp(visivel)} className={`${chip} text-amber-300`} title={`${nf.format(e.apCoins)} AP Coins`} aria-label={`${nf.format(e.apCoins)} AP Coins`}>
        <Coins className="size-4" aria-hidden />
        {nf.format(e.apCoins)}
      </Link>}
      {vRubis && <Link to="/premium" className={`${chip} text-glow`} title={`${nf.format(e.rubis)} Rubis`} aria-label={`${nf.format(e.rubis)} Rubis`}>
        <Gem className="size-4" aria-hidden />
        {nf.format(e.rubis)}
      </Link>}
    </div>
  );
}
